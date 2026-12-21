import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream } from 'pdf-lib';
import type { PDFContext, PDFObject } from 'pdf-lib';
import { unzlibSync, zlibSync } from 'fflate';
import { bytesOf, includes, toBlob, viewOf } from './bytes';
import { shrinkForPdf } from './images';
import { NO_PICTURES, UserError } from './types';
import type { Output, Settings, Task } from './types';

const n = (k: string) => PDFName.of(k);

/** Number of colour channels, or 0 for colour spaces we must not touch (CMYK, indexed...). */
function channelsOf(context: PDFContext, value: PDFObject | undefined): number {
  const cs = context.lookup(value);
  if (cs === n('DeviceRGB')) return 3;
  if (cs === n('DeviceGray')) return 1;
  if (cs instanceof PDFArray && cs.lookup(0) === n('ICCBased')) {
    const profile = cs.lookup(1);
    const count = profile instanceof PDFRawStream ? profile.dict.lookup(n('N')) : undefined;
    const c = count instanceof PDFNumber ? count.asNumber() : 0;
    return c === 1 || c === 3 ? c : 0;
  }
  return 0;
}

/** Number of colour channels stored in a JPEG. */
function jpegChannels(data: Uint8Array): number {
  const view = viewOf(data);
  for (let i = 2; i + 10 < data.length;) {
    if (data[i] !== 0xff) return 0;
    const marker = data[i + 1];
    if (marker === 0xff) { i++; continue; }
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return data[i + 9];
    i += 2 + view.getUint16(i + 2);
  }
  return 0;
}

/** Many programs store PDF pictures with the row filters of PNG. */
function undoPngFilters(data: Uint8Array, stride: number, rows: number, step: number): Uint8Array {
  const out = new Uint8Array(stride * rows);
  for (let y = 0; y < rows; y++) {
    const filter = data[y * (stride + 1)];
    const from = y * (stride + 1) + 1;
    const to = y * stride;
    for (let x = 0; x < stride; x++) {
      const left = x >= step ? out[to + x - step] : 0;
      const up = y ? out[to + x - stride] : 0;
      let guess = 0;
      if (filter === 1) guess = left;
      else if (filter === 2) guess = up;
      else if (filter === 3) guess = (left + up) >> 1;
      else if (filter === 4) {
        const corner = y && x >= step ? out[to + x - stride - step] : 0;
        const p = left + up - corner;
        const [a, b, c] = [Math.abs(p - left), Math.abs(p - up), Math.abs(p - corner)];
        guess = a <= b && a <= c ? left : b <= c ? up : corner;
      }
      out[to + x] = data[from + x] + guess;
    }
  }
  return out;
}

async function shrinkImage(context: PDFContext, stream: PDFRawStream, quality: number, maxSide: number) {
  const { dict, contents } = stream;
  const number = (k: string) => { const v = dict.lookup(n(k)); return v instanceof PDFNumber ? v.asNumber() : 0; };
  const width = number('Width');
  const height = number('Height');
  const channels = channelsOf(context, dict.get(n('ColorSpace')));
  if (!channels || number('BitsPerComponent') !== 8 || width * height < 4096) return null;
  if (dict.lookup(n('Mask')) instanceof PDFArray || dict.has(n('Decode'))) return null;

  let filter = dict.lookup(n('Filter'));
  if (filter instanceof PDFArray) filter = filter.size() === 1 ? filter.lookup(0) : undefined;
  let source: Uint8Array | ImageData;
  if (filter === n('DCTDecode')) {
    if (jpegChannels(contents) !== channels) return null;
    source = contents;
  } else if (filter === n('FlateDecode')) {
    let parms = dict.lookup(n('DecodeParms'));
    if (parms instanceof PDFArray) parms = parms.lookup(0);
    const setting = (k: string, otherwise: number) => {
      const v = parms instanceof PDFDict ? parms.lookup(n(k)) : undefined;
      return v instanceof PDFNumber ? v.asNumber() : otherwise;
    };
    const predictor = setting('Predictor', 1);
    let raw: Uint8Array = unzlibSync(contents);
    if (predictor >= 10) {
      if (setting('Columns', 1) !== width || setting('Colors', 1) !== channels || setting('BitsPerComponent', 8) !== 8) return null;
      raw = undoPngFilters(raw, width * channels, height, channels);
    } else if (predictor !== 1) return null;
    if (raw.length < width * height * channels) return null;
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let i = 0, o = 0; o < rgba.length; i += channels, o += 4) {
      rgba[o] = raw[i];
      rgba[o + 1] = raw[channels === 3 ? i + 1 : i];
      rgba[o + 2] = raw[channels === 3 ? i + 2 : i];
      rgba[o + 3] = 255;
    }
    source = new ImageData(rgba, width, height);
  } else return null;

  const small = await shrinkForPdf(source, channels === 1, quality, maxSide);
  if (small.data.length >= contents.length || jpegChannels(small.data) !== channels) return null;
  const out = dict.clone(context);
  out.set(n('Filter'), n('DCTDecode'));
  out.delete(n('DecodeParms'));
  out.set(n('Width'), PDFNumber.of(small.width));
  out.set(n('Height'), PDFNumber.of(small.height));
  return PDFRawStream.of(out, small.data);
}

/** Packs a stream again with the strongest setting. Null when nothing is gained. */
function repack(context: PDFContext, stream: PDFRawStream): PDFRawStream | null {
  let filter = stream.dict.lookup(n('Filter'));
  if (filter instanceof PDFArray) filter = filter.size() === 1 ? filter.lookup(0) : undefined;
  if (filter !== n('FlateDecode')) return null;
  const packed = zlibSync(unzlibSync(stream.contents), { level: 9 });
  return packed.length < stream.contents.length ? PDFRawStream.of(stream.dict.clone(context), packed) : null;
}

/** The tags that describe the page structure to screen readers. They can be as large as the text itself. */
function removeTags(doc: PDFDocument) {
  const { context, catalog } = doc;
  if (!catalog.has(n('StructTreeRoot'))) return false;
  for (const [ref, obj] of context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFDict)) continue;
    const type = obj.get(n('Type'));
    if (type === n('StructElem') || type === n('StructTreeRoot') || type === n('ParentTree')) context.delete(ref);
    else for (const key of ['StructParents', 'StructParent']) obj.delete(n(key));
  }
  for (const key of ['StructTreeRoot', 'MarkInfo']) catalog.delete(n(key));
  return true;
}

async function build(task: Task, bytes: Uint8Array, s: Settings, quality: number, maxSide: number) {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false, ignoreEncryption: true });
  if (doc.isEncrypted) return null;
  const { context } = doc;
  const objects = context.enumerateIndirectObjects();
  let pictures = 0;

  for (const [i, [ref, obj]] of objects.entries()) {
    if (!(obj instanceof PDFRawStream)) continue;
    task.onProgress((i / objects.length) * 0.95);
    if (!s.lossless && obj.dict.lookup(n('Subtype')) === n('Image')) {
      pictures++;
      try {
        const smaller = await shrinkImage(context, obj, quality, maxSide);
        if (smaller) { context.assign(ref, smaller); continue; }
      } catch { /* unreadable picture: keep it as it is */ }
    }
    if (!obj.dict.has(n('Filter')) && obj.contents.length > 128) {
      const dict = obj.dict.clone(context);
      dict.set(n('Filter'), n('FlateDecode'));
      context.assign(ref, PDFRawStream.of(dict, zlibSync(obj.contents, { level: 9 })));
    } else if (s.goal || s.lossless) {
      try {
        const packed = repack(context, obj);
        if (packed) context.assign(ref, packed);
      } catch { /* damaged stream: keep it as it is */ }
    }
  }

  if (!s.keepMetadata) {
    const xmp = doc.catalog.get(n('Metadata'));
    doc.catalog.delete(n('Metadata'));
    if (xmp && 'objectNumber' in xmp) context.delete(xmp as Parameters<PDFContext['delete']>[0]);
    const info = context.lookup(context.trailerInfo.Info);
    if (info instanceof PDFDict) for (const key of info.keys()) info.delete(key);
  }
  const untagged = s.level === 'Maximum Compression' && !!s.goal && removeTags(doc);
  return { data: await doc.save({ useObjectStreams: !s.compat, updateFieldAppearances: false }), pictures, untagged };
}

export async function compressPdf(task: Task): Promise<Output> {
  const { settings: s, warnings, name } = task;
  const bytes = await bytesOf(task.file);
  if (includes(bytes, '/ByteRange')) {
    warnings.push(`${name} is digitally signed, so it was left unchanged.`);
    return null;
  }
  const side = s.quality >= 75 ? 2400 : s.quality >= 60 ? 1800 : 1200;
  const steps = s.targetRatio
    ? [[85, 3000], [70, 2000], [50, 1500], [35, 1100], [25, 800], [15, 600]]
    : [[s.quality, side]];
  const wanted = s.targetRatio ?? s.goal?.ratio;
  if (s.goal) steps.push([(s.quality + s.goal.minQuality) / 2, side * 0.8], [s.goal.minQuality, side * 0.6]);

  let best: Uint8Array | null = null;
  for (const [quality, maxSide] of steps) {
    let result: Awaited<ReturnType<typeof build>>;
    try {
      result = await build(task, bytes, s, quality, maxSide);
    } catch {
      throw new UserError('This PDF could not be read. It may be damaged.');
    }
    if (!result) {
      warnings.push(`${name} is password-protected, so it was left unchanged.`);
      return null;
    }
    if (!best) {
      if (result.untagged) warnings.push('The hidden tags for screen readers were removed to save more space.');
      else if (!s.lossless && !result.pictures) warnings.push(NO_PICTURES);
    }
    if (!best || result.data.length < best.length) best = result.data;
    if (!result.pictures) break; // weaker pictures won't help
    if (wanted && best.length <= bytes.length * wanted) break;
  }
  if (!best || (best.length >= bytes.length && s.keepMetadata)) return null;
  return { blob: toBlob([best], 'application/pdf'), ext: 'pdf' };
}
