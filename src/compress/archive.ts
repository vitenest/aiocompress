import { BlobReader, BlobWriter, configure, ZipWriter } from '@zip.js/zip.js';
import { toBlob } from './bytes';
import type { ArchiveEntry } from './types';

configure({ useWebWorkers: false }); // this already runs in a worker

type Progress = (fraction: number) => void;

async function zip(entries: ArchiveEntry[], onProgress: Progress): Promise<Blob> {
  const writer = new ZipWriter(new BlobWriter('application/zip'), { level: 9 });
  for (const [i, e] of entries.entries()) {
    await writer.add(e.name, new BlobReader(e.blob), { lastModDate: new Date(e.mtime) });
    onProgress((i + 1) / entries.length);
  }
  return writer.close();
}

function tarHeader(name: string, size: number, mtime: number, type = '0'): Uint8Array {
  const out = new Uint8Array(512);
  const encoder = new TextEncoder();
  const put = (text: string, at: number, max: number) => out.set(encoder.encode(text).subarray(0, max), at);
  const octal = (value: number, length: number) => `${Math.max(0, Math.floor(value)).toString(8).padStart(length - 1, '0')}\0`;
  put(name, 0, 100);
  put('0000644\0', 100, 8);
  put('0000000\0', 108, 8);
  put('0000000\0', 116, 8);
  put(octal(size, 12), 124, 12);
  put(octal(mtime / 1000, 12), 136, 12);
  put('        ', 148, 8);
  put(type, 156, 1);
  put('ustar\x0000', 257, 8);
  put(`${out.reduce((sum, b) => sum + b, 0).toString(8).padStart(6, '0')}\0 `, 148, 8);
  return out;
}

function tar(entries: ArchiveEntry[]): Blob {
  const parts: (Uint8Array | Blob)[] = [];
  const add = (header: Uint8Array, content: Uint8Array | Blob, size: number) =>
    parts.push(header, content, new Uint8Array((512 - (size % 512)) % 512));
  for (const { name, blob, mtime } of entries) {
    const bytes = new TextEncoder().encode(name);
    // Long or accented names go in an extra header, as plain tar only has 100 characters
    if (bytes.length > 100 || bytes.length !== name.length) {
      let length = bytes.length + 7;
      while (String(length).length + 7 + bytes.length !== length) length = String(length).length + 7 + bytes.length;
      const record = new TextEncoder().encode(`${length} path=${name}\n`);
      add(tarHeader('PaxHeader', record.length, mtime, 'x'), record, record.length);
    }
    add(tarHeader(name, blob.size, mtime), blob, blob.size);
  }
  parts.push(new Uint8Array(1024));
  return toBlob(parts, 'application/x-tar');
}

async function sevenZip(entries: ArchiveEntry[]): Promise<Blob> {
  const [{ default: factory }, { default: wasm }] = await Promise.all([
    import('7z-wasm/7zz.es6.js'), import('7z-wasm/7zz.wasm?url'),
  ]);
  const errors: string[] = [];
  const seven = await factory({ locateFile: () => wasm, print: () => {}, printErr: (line) => { errors.push(line); } });
  const { FS } = seven;
  FS.mkdir('/in');
  // The files are read from the browser when needed instead of being copied into memory first
  FS.mount(seven.WORKERFS, { blobs: entries.map((e) => ({ name: e.name, data: e.blob })) }, '/in');
  for (const e of entries) FS.utime(`/in/${e.name}`, e.mtime, e.mtime);
  FS.chdir('/in');
  seven.callMain(['a', '-t7z', '-mx=5', '-mmt=1', '/out.7z', '.']);
  if (!FS.readdir('/').includes('out.7z')) throw new Error(`7-Zip failed: ${errors.join(' ').slice(0, 500)}`);
  return toBlob([FS.readFile('/out.7z') as Uint8Array], 'application/x-7z-compressed');
}

export async function makeArchive(kind: string, entries: ArchiveEntry[], onProgress: Progress): Promise<Blob> {
  if (kind === '7z') return sevenZip(entries);
  if (kind === 'tar') return tar(entries);
  if (kind === 'tar.gz') return new Response(tar(entries).stream().pipeThrough(new CompressionStream('gzip'))).blob();
  return zip(entries, onProgress);
}
