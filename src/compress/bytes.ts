/** A Blob or File as bytes. */
export const bytesOf = async (blob: Blob) => new Uint8Array(await blob.arrayBuffer());

export const toBlob = (parts: (Uint8Array | Blob)[], type = '') => new Blob(parts as BlobPart[], { type });

export function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

export function includes(data: Uint8Array, text: string): boolean {
  const first = text.charCodeAt(0);
  outer: for (let i = data.indexOf(first); i !== -1; i = data.indexOf(first, i + 1)) {
    for (let k = 1; k < text.length; k++) if (data[i + k] !== text.charCodeAt(k)) continue outer;
    return true;
  }
  return false;
}

export const ascii = (data: Uint8Array, from: number, length: number) =>
  String.fromCharCode(...data.subarray(from, from + length));

export const viewOf = (data: Uint8Array) => new DataView(data.buffer, data.byteOffset, data.byteLength);

const CRC = new Uint32Array(256).map((_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});

export function crc32(data: Uint8Array): number {
  let c = ~0;
  for (let i = 0; i < data.length; i++) c = CRC[(c ^ data[i]) & 255] ^ (c >>> 8);
  return ~c >>> 0;
}
