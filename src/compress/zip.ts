import { deflateSync, Gzip, inflateSync } from 'fflate';
import { bytesOf, concat, crc32, includes, toBlob, viewOf } from './bytes';
import { shrinkPicture } from './images';
import { NO_PICTURES, OFFICE } from './types';
import type { Output, Settings, Task } from './types';

const MAX_ENTRY = 512 * 1024 * 1024;
const text = new TextDecoder();

type Transform = (name: string, data: Uint8Array) => Promise<Uint8Array | null>;

/**
 * Recompress a ZIP container in place: names, permissions and dates of the entries are
 * preserved, and encrypted or unusual entries are copied byte for byte.
 * `transform(name, data)` may return smaller contents for an entry.
 * Returns null when the file isn't a ZIP we can safely rewrite.
 */
async function recompressZip(buf: Uint8Array, transform: Transform | undefined, onProgress: (f: number) => void): Promise<Uint8Array | null> {
  const view = viewOf(buf);
  let eocd = buf.length - 22;
  const stop = Math.max(0, eocd - 65535);
  while (eocd >= stop && view.getUint32(eocd, true) !== 0x06054b50) eocd--;
  if (eocd < stop || eocd < 0) return null;
  const count = view.getUint16(eocd + 10, true);
  let pos = view.getUint32(eocd + 16, true);
  if (count === 0xffff || pos === 0xffffffff) return null; // ZIP64

  const body: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (let i = 0; i < count; i++) {
    if (pos + 46 > buf.length || view.getUint32(pos, true) !== 0x02014b50) return null;
    const flags = view.getUint16(pos + 8, true);
    const method = view.getUint16(pos + 10, true);
    const packedSize = view.getUint32(pos + 20, true);
    const plainSize = view.getUint32(pos + 24, true);
    const nameLength = view.getUint16(pos + 28, true);
    const headLength = 46 + nameLength + view.getUint16(pos + 30, true) + view.getUint16(pos + 32, true);
    const localPos = view.getUint32(pos + 42, true);
    if (localPos === 0xffffffff || packedSize === 0xffffffff || plainSize === 0xffffffff) return null;
    if (localPos + 30 > buf.length || view.getUint32(localPos, true) !== 0x04034b50) return null;

    const name = text.decode(buf.subarray(pos + 46, pos + 46 + nameLength));
    const localLength = 30 + view.getUint16(localPos + 26, true) + view.getUint16(localPos + 28, true);
    const head = buf.slice(pos, pos + headLength);
    const local = buf.slice(localPos, localPos + localLength);
    const raw = buf.subarray(localPos + localLength, localPos + localLength + packedSize);
    if (raw.length !== packedSize) return null;

    let data = raw;
    let outMethod = method;
    let outSize = plainSize;
    let crc = view.getUint32(pos + 16, true);
    const encrypted = flags & 1;
    // ODF and EPUB require "mimetype" to stay uncompressed.
    if (!encrypted && (method === 0 || method === 8) && plainSize > 0 && plainSize <= MAX_ENTRY && name !== 'mimetype') {
      let plain: Uint8Array = method === 8 ? inflateSync(raw, { out: new Uint8Array(plainSize) }) : raw;
      if (plain.length !== plainSize || crc32(plain) !== crc) return null;
      const changed = await transform?.(name, plain);
      if (changed) {
        plain = changed;
        crc = crc32(plain);
        outSize = plain.length;
      }
      const packed = deflateSync(plain, { level: 9 });
      if (changed || packed.length < data.length) {
        const smaller = packed.length < plain.length;
        data = smaller ? packed : plain;
        outMethod = smaller ? 8 : 0;
      }
    }
    // Traditional encryption may check its password against the time when bit 3 was set.
    if (encrypted && flags & 8) return null;

    const outFlags = flags & ~8; // sizes are written up front, so no data descriptor
    const l = viewOf(local);
    l.setUint16(6, outFlags, true);
    l.setUint16(8, outMethod, true);
    l.setUint32(14, crc, true);
    l.setUint32(18, data.length, true);
    l.setUint32(22, outSize, true);
    const h = viewOf(head);
    h.setUint16(8, outFlags, true);
    h.setUint16(10, outMethod, true);
    h.setUint32(16, crc, true);
    h.setUint32(20, data.length, true);
    h.setUint32(24, outSize, true);
    h.setUint32(42, offset, true);
    body.push(local, data);
    central.push(head);
    offset += local.length + data.length;
    pos += headLength;
    onProgress((i + 1) / count);
  }
  const directory = concat(central);
  const end = buf.slice(eocd);
  viewOf(end).setUint32(12, directory.length, true);
  viewOf(end).setUint32(16, offset, true);
  return concat([...body, directory, end]);
}

const EMPTY_CORE = new TextEncoder().encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"/>');

/** Word stores a number for every editing session and spelling mark. They are never shown. */
function cleanWordXml(data: Uint8Array): Uint8Array | null {
  const xml = text.decode(data);
  const clean = xml
    .replace(/ w:rsid\w*="[0-9A-Fa-f]+"/g, '')
    .replace(/<w:rsids>.*?<\/w:rsids>/gs, '')
    .replace(/<w:(?:proofErr|lastRenderedPageBreak|noProof)(?: [^>]*)?\/>/g, '');
  return clean.length < xml.length ? new TextEncoder().encode(clean) : null;
}

/** For Word/Excel/PowerPoint/OpenDocument: shrink pictures, drop author data. */
function officeTransform(s: Settings, quality = s.quality, maxSide = Infinity): Transform {
  return async (name, data) => {
    if (!s.keepMetadata && name === 'docProps/core.xml') return EMPTY_CORE;
    if (s.goal && /^word\/[^/]+\.xml$/.test(name)) return cleanWordXml(data);
    const ext = /\.(jpe?g|png)$/i.exec(name)?.[1].toLowerCase();
    if (s.lossless || !ext || data.length < 4096) return null;
    return shrinkPicture(data, ext, quality, maxSide).catch(() => null); // unreadable picture: leave it alone
  };
}

export async function compressZip(task: Task): Promise<Output> {
  const { settings: s, ext, name, warnings } = task;
  const office = OFFICE.has(ext);
  const buf = await bytesOf(task.file);
  // Changing anything inside a signed document would break its signature.
  if (office && (includes(buf, '_xmlsignatures/') || includes(buf, 'META-INF/documentsignatures.xml'))) return null;

  let steps: (Transform | undefined)[] = [undefined];
  if (office) {
    steps = s.targetRatio
      ? [[75, 2400], [55, 1600], [35, 1100], [20, 700]].map(([q, side]) => officeTransform(s, q, side))
      : [officeTransform(s)];
    if (s.goal) steps.push(officeTransform(s, s.goal.minQuality, s.quality >= 75 ? 1800 : s.quality >= 60 ? 1400 : 1000));
  } else if (s.goal && s.goal.ratio <= 0.6) {
    // A ZIP is already packed, so the stronger levels can only save space on the pictures inside
    let pictures = 0;
    const shrink = officeTransform({ ...s, keepMetadata: true }, s.quality, s.quality >= 60 ? 2400 : 1600);
    const done = await recompressZip(buf, async (entry, data) => {
      const smaller = await shrink(entry, data);
      if (smaller) pictures++;
      return smaller;
    }, task.onProgress);
    if (!done || done.length >= buf.length) return null;
    if (pictures) warnings.push(`${pictures} ${pictures === 1 ? 'picture' : 'pictures'} inside ${name} ${pictures === 1 ? 'was' : 'were'} compressed too.`);
    return { blob: toBlob([done], task.file.type), ext };
  }
  const wanted = s.targetRatio ?? s.goal?.ratio;
  if (!s.lossless && office && !includes(buf, '/media/') && !includes(buf, 'Pictures/')) warnings.push(NO_PICTURES);

  let best: Uint8Array | null = null;
  for (const transform of steps) {
    const result = await recompressZip(buf, transform, task.onProgress);
    if (result && (!best || result.length < best.length)) best = result;
    if (!result || (wanted && best && best.length <= buf.length * wanted)) break;
  }
  if (!best || (best.length >= buf.length && !(office && !s.keepMetadata))) return null;
  return { blob: toBlob([best], task.file.type), ext };
}

export async function compressGz(task: Task): Promise<Output> {
  const parts: Uint8Array[] = [];
  const gzip = new Gzip({ level: 9 }, (chunk) => { parts.push(chunk); });
  const reader = task.file.stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  for (;;) {
    const { done, value } = await reader.read();
    gzip.push(value ?? new Uint8Array(), done);
    if (done) break;
  }
  const blob = toBlob(parts, 'application/gzip');
  return blob.size < task.file.size ? { blob, ext: task.ext } : null;
}
