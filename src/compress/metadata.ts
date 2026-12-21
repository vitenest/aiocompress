/** Reading, removing and carrying over the metadata of JPEG, PNG and WebP files without touching their pixels. */
import { ascii, concat, viewOf } from './bytes';

export interface Metadata {
  exif?: Uint8Array; // TIFF data, without the "Exif\0\0" that JPEG puts in front
  xmp?: Uint8Array;
  other: Uint8Array[]; // pieces only their own format understands
}

interface Split {
  /** The file without metadata. */
  rest: Uint8Array;
  meta: Metadata;
}

const EXIF = new Uint8Array([0x45, 0x78, 0x69, 0x66, 0, 0]);
const XMP = new TextEncoder().encode('http://ns.adobe.com/xap/1.0/\0');
const startsWith = (data: Uint8Array, head: Uint8Array) => head.every((b, i) => data[i] === b);

function splitJpeg(data: Uint8Array): Split | null {
  const meta: Metadata = { other: [] };
  const rest = [data.subarray(0, 2)];
  const view = viewOf(data);
  for (let i = 2; i + 4 <= data.length;) {
    if (data[i] !== 0xff) return null;
    const marker = data[i + 1];
    if (marker === 0xff) { i++; continue; }
    if (marker === 0xda) return { rest: concat([...rest, data.subarray(i)]), meta };
    const end = i + 2 + view.getUint16(i + 2);
    if (end < i + 4 || end > data.length) return null;
    const body = data.subarray(i + 4, end);
    if (marker === 0xe1 && startsWith(body, EXIF)) meta.exif = body.subarray(6);
    else if (marker === 0xe1 && startsWith(body, XMP)) meta.xmp = body.subarray(XMP.length);
    else if (marker === 0xe1 || marker === 0xed || marker === 0xfe) meta.other.push(data.subarray(i, end));
    else rest.push(data.subarray(i, end));
    i = end;
  }
  return null;
}

function splitPng(data: Uint8Array): Split | null {
  const meta: Metadata = { other: [] };
  const rest = [data.subarray(0, 8)];
  const view = viewOf(data);
  for (let i = 8; i + 12 <= data.length;) {
    const end = i + 12 + view.getUint32(i);
    if (end > data.length) return null;
    const type = ascii(data, i + 4, 4);
    if (type === 'eXIf') meta.exif = data.subarray(i + 8, end - 4);
    if (['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME'].includes(type)) meta.other.push(data.subarray(i, end));
    else rest.push(data.subarray(i, end));
    i = end;
  }
  return { rest: concat(rest), meta };
}

interface Chunk { type: string; body: Uint8Array }

function webpChunks(data: Uint8Array): Chunk[] | null {
  if (ascii(data, 0, 4) !== 'RIFF' || ascii(data, 8, 4) !== 'WEBP') return null;
  const view = viewOf(data);
  const chunks: Chunk[] = [];
  for (let i = 12; i + 8 <= data.length;) {
    const size = view.getUint32(i + 4, true);
    if (i + 8 + size > data.length) return null;
    chunks.push({ type: ascii(data, i, 4), body: data.subarray(i + 8, i + 8 + size) });
    i += 8 + size + (size & 1);
  }
  return chunks;
}

function buildWebp(chunks: Chunk[]): Uint8Array {
  const parts = chunks.flatMap(({ type, body }) => {
    const head = new Uint8Array(8);
    head.set(new TextEncoder().encode(type));
    viewOf(head).setUint32(4, body.length, true);
    return [head, body, new Uint8Array(body.length & 1)];
  });
  const head = new TextEncoder().encode('RIFF....WEBP');
  viewOf(head).setUint32(4, 4 + parts.reduce((sum, p) => sum + p.length, 0), true);
  return concat([head, ...parts]);
}

function splitWebp(data: Uint8Array): Split | null {
  const chunks = webpChunks(data);
  if (!chunks) return null;
  const meta: Metadata = { other: [] };
  const rest: Chunk[] = [];
  for (const chunk of chunks) {
    if (chunk.type === 'EXIF') meta.exif = startsWith(chunk.body, EXIF) ? chunk.body.subarray(6) : chunk.body;
    else if (chunk.type === 'XMP ') meta.xmp = chunk.body;
    else if (chunk.type === 'VP8X') {
      const body = chunk.body.slice();
      body[0] &= ~0x0c;
      rest.push({ type: 'VP8X', body });
    } else rest.push(chunk);
  }
  return { rest: buildWebp(rest), meta };
}

export function splitMetadata(data: Uint8Array, ext: string): Split | null {
  try {
    if (data[0] === 0xff && data[1] === 0xd8) return splitJpeg(data);
    if (data[0] === 0x89 && data[1] === 0x50) return splitPng(data);
    if (ext === 'webp') return splitWebp(data);
  } catch { /* damaged: treated as a file without readable metadata */ }
  return null;
}

export const hasMetadata = (meta: Metadata) => !!meta.exif || !!meta.xmp || meta.other.length > 0;

/** Where the EXIF orientation is stored, and its value. */
function findOrientation(exif: Uint8Array): { at: number; little: boolean; value: number } | null {
  if (exif.length < 14) return null;
  const view = viewOf(exif);
  const little = exif[0] === 0x49;
  const ifd = view.getUint32(4, little);
  if (ifd + 2 > exif.length) return null;
  const count = view.getUint16(ifd, little);
  for (let i = 0; i < count; i++) {
    const at = ifd + 2 + i * 12;
    if (at + 12 > exif.length) return null;
    if (view.getUint16(at, little) === 0x0112) return { at: at + 8, little, value: view.getUint16(at + 8, little) };
  }
  return null;
}

export const orientationOf = (meta?: Metadata) => (meta?.exif && findOrientation(meta.exif)?.value) || 1;

/** The pixels were turned upright, so the flag must not turn them again. */
function upright(exif: Uint8Array): Uint8Array {
  const found = findOrientation(exif);
  if (!found) return exif;
  const copy = exif.slice();
  viewOf(copy).setUint16(found.at, 1, found.little);
  return copy;
}

function jpegSegment(head: Uint8Array, body: Uint8Array): Uint8Array {
  const length = 2 + head.length + body.length;
  if (length > 0xffff) return new Uint8Array();
  return concat([new Uint8Array([0xff, 0xe1, length >> 8, length & 255]), head, body]);
}

/** Puts only an orientation flag into a JPEG. */
export function withOrientation(jpeg: Uint8Array, orientation: number): Uint8Array {
  if (orientation <= 1) return jpeg;
  const exif = new Uint8Array([
    0x4d, 0x4d, 0x00, 0x2a, 0, 0, 0, 8, 0, 1,
    0x01, 0x12, 0x00, 0x03, 0, 0, 0, 1, 0, orientation, 0, 0, 0, 0, 0, 0,
  ]);
  return concat([jpeg.subarray(0, 2), jpegSegment(EXIF, exif), jpeg.subarray(2)]);
}

/** Adds the metadata of the original to a newly encoded file of the same format. Null when that isn't possible. */
export function withMetadata(data: Uint8Array, meta: Metadata, format: string, width: number, height: number): Uint8Array | null {
  const exif = meta.exif && upright(meta.exif);
  if (format === 'jpeg') {
    return concat([
      data.subarray(0, 2),
      ...(exif ? [jpegSegment(EXIF, exif)] : []),
      ...(meta.xmp ? [jpegSegment(XMP, meta.xmp)] : []),
      ...meta.other,
      data.subarray(2),
    ]);
  }
  if (format === 'png') {
    const headerEnd = 8 + 25;
    return concat([data.subarray(0, headerEnd), ...meta.other, data.subarray(headerEnd)]);
  }
  if (format === 'webp') {
    const chunks = webpChunks(data);
    if (!chunks) return null;
    const extended = chunks.find((c) => c.type === 'VP8X');
    const body = extended ? extended.body.slice() : new Uint8Array(10);
    // Lossless data carries its alpha flag in its own header
    const lossless = chunks.find((c) => c.type === 'VP8L');
    if (!extended && lossless && lossless.body[4] & 0x10) body[0] |= 0x10;
    body[0] |= (exif ? 0x08 : 0) | (meta.xmp ? 0x04 : 0);
    const size = (value: number, at: number) => { for (let i = 0; i < 3; i++) body[at + i] = ((value - 1) >> (8 * i)) & 255; };
    size(width, 4);
    size(height, 7);
    return buildWebp([
      { type: 'VP8X', body },
      ...chunks.filter((c) => c.type !== 'VP8X'),
      ...(exif ? [{ type: 'EXIF', body: exif }] : []),
      ...(meta.xmp ? [{ type: 'XMP ', body: meta.xmp }] : []),
    ]);
  }
  return null;
}
