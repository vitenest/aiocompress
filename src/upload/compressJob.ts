/* ============================================================
   Compression — runs in this browser, files are never uploaded
   ============================================================ */

import type { FolderMode, QueuedFile } from './types';
import { AUDIO, CONVERSIONS, GOALS, IMAGE_FORMATS, UserError, VIDEO } from '../compress/types';
import { removeOldStored, removeStored } from '../compress/storage';
import type { ArchiveEntry, Output, Request, Response, Settings } from '../compress/types';

export interface CompressOptions {
  level: string;
  method: string;
  targetPercentage: number;
  targetSize: string;
  targetUnit: 'KB' | 'MB';
  /** The size is for every file, not for all of them together. */
  targetEach: boolean;
  targetQuality: number;
  targetResolution: string;
  targetBitrateKbps?: number;
  outputFormat: string;
  compat: boolean;
  metadata: string;
  timestamps: string;
  duplicates: string;
  subtitles: { action: string; format: string; mode: string };
  subtitleFile: File | null;
}

export interface Progress {
  phase: string;
  percentage: number;
  index: number;
  name: string;
}

export interface CompressResult {
  blob: Blob;
  name: string;
  originalBytes: number;
  totalFiles: number;
  seconds: number;
  warnings: string[];
}

export const DEFAULT_OPTIONS: CompressOptions = {
  level: 'Balanced',
  method: 'Smart Compression',
  targetPercentage: 60,
  targetSize: '25',
  targetUnit: 'MB',
  targetEach: false,
  targetQuality: 80,
  targetResolution: 'Original',
  outputFormat: 'Keep original format',
  compat: false,
  metadata: 'Remove metadata',
  timestamps: 'Keep timestamps',
  duplicates: 'Rename duplicates',
  subtitles: { action: 'None', format: 'SRT', mode: 'Soft' },
  subtitleFile: null,
};

/** A limit on a website can mean 1000 or 1024 bytes per KB. With 1000 the file fits either way. */
const targetBytes = (o: CompressOptions) => (positive(o.targetSize) ?? 25) * (o.targetUnit === 'KB' ? 1000 : 1_000_000);

/** Compression level -> quality on a 1-100 scale (used by images and PDFs). */
const LEVEL_QUALITY: Record<string, number> = {
  'Fastest': 90,
  'Fast': 82,
  'Balanced': 75,
  'High Compression': 60,
  'Maximum Compression': 40,
};

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const positive = (v: unknown) => (Number(v) > 0 && Number.isFinite(Number(v)) ? Number(v) : undefined);

function toSettings(o: CompressOptions, folderMode: FolderMode, totalBytes: number): Settings {
  const level = o.method === 'Maximum Compression' ? 'Maximum Compression' : o.level;
  const s: Settings = {
    level,
    quality: LEVEL_QUALITY[level],
    lossless: o.method === 'Lossless where supported',
    format: o.outputFormat,
    compat: o.compat,
    keepMetadata: o.metadata === 'Preserve metadata',
    keepTimestamps: o.timestamps !== 'Remove timestamps',
    overwriteDuplicates: o.duplicates === 'Overwrite duplicate names',
    flatten: folderMode === 'flatten',
    subtitles: { action: o.subtitles.action, format: o.subtitles.format, hard: o.subtitles.mode === 'Hard' },
    subtitleFile: o.subtitleFile,
  };
  if (o.method === 'Target file size (%)') {
    s.targetRatio = clamp(positive(o.targetPercentage) ?? 60, 1, 100) / 100;
  } else if (o.method === 'Target file size (MB)') {
    // The target is for the whole batch; every file gets a proportional share.
    s.targetRatio = Math.min(1, targetBytes(o) / Math.max(1, totalBytes));
  } else if (o.method === 'Target quality' || o.method === 'Target video quality') {
    s.customQuality = clamp(Math.round(positive(o.targetQuality) ?? 80), 1, 100);
    s.quality = s.customQuality;
  } else if (o.method === 'Target resolution') {
    s.maxHeight = positive(parseInt(o.targetResolution, 10));
  } else if (o.method === 'Target maximum bitrate') {
    s.maxBitrate = positive(o.targetBitrateKbps);
  } else if (!s.lossless) {
    s.goal = GOALS[level];
  }
  // Already at or below the requested size: keep as much quality as possible.
  if (s.targetRatio === 1) {
    s.targetRatio = undefined;
    s.quality = LEVEL_QUALITY.Fastest;
  }
  return s;
}

const baseName = (path: string) => path.split('/').pop()!;
const extOf = (path: string) => /[^/]\.([^./]+)$/.exec(path)?.[1].toLowerCase() ?? '';

/** Strip anything that would be an invalid or unsafe path inside an archive. */
function safePath(path: string): string {
  const parts = path
    .split(/[\\/]+/)
    // oxlint-disable-next-line no-control-regex
    .map((p) => p.replace(/[\x00-\x1f<>:"|?*]/g, '_').replace(/[. ]+$/, '').trim().slice(0, 200))
    .filter(Boolean);
  return parts.join('/') || 'file';
}

/** "a/b.jpg" -> "a/b (1).jpg" until the name is unused. Case-insensitive, as on Windows and macOS. */
function uniqueName(name: string, used: Set<string>): string {
  const ext = extOf(name) && name.slice(-(extOf(name).length + 1));
  const base = name.slice(0, name.length - ext.length);
  let candidate = name;
  for (let i = 1; used.has(candidate.toLowerCase()); i++) candidate = `${base} (${i})${ext}`;
  used.add(candidate.toLowerCase());
  return candidate;
}

/** Sends one request to a worker and waits for its answer. */
function ask(worker: Worker, request: Request, onProgress: (fraction: number) => void) {
  return new Promise<{ output: Output; warnings: string[] }>((resolve, reject) => {
    worker.onmessage = ({ data }: MessageEvent<Response>) => {
      if (data.type === 'progress') onProgress(data.fraction);
      else if (data.type === 'done') resolve(data);
      else reject(data.forUser ? new UserError(data.message) : new Error(data.message));
    };
    worker.onerror = (e) => reject(new Error(e.message || 'The compressor could not be loaded.'));
    worker.postMessage(request);
  });
}

/** Browsers only turn SVG and ICO files into pixels on the page itself, not in a worker. */
async function rasterize(file: Blob, ext: string): Promise<Blob> {
  const url = URL.createObjectURL(ext === 'svg' ? new Blob([file], { type: 'image/svg+xml' }) : file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || 1024;
    canvas.height = img.naturalHeight || 1024;
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('empty picture'))), 'image/png');
    });
  } catch {
    throw new UserError('This image could not be read. It may be damaged or in an unsupported format.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Compress the files on this device. They are handed to background workers of this page and never leave the browser.
 * Throws an AbortError when `signal` stops it.
 */
export async function compressFiles(
  files: QueuedFile[],
  options: CompressOptions,
  folderMode: FolderMode,
  signal: AbortSignal,
  onProgress: (progress: Progress) => void,
): Promise<CompressResult> {
  const started = performance.now();
  const originalBytes = files.reduce((sum, f) => sum + f.size, 0);
  const limit = options.method === 'Target file size (MB)' && options.targetEach ? targetBytes(options) : undefined;
  const batchSettings = toSettings(options, folderMode, originalBytes);
  const single = files.length === 1;
  const warnings: string[] = [];
  const results: ArchiveEntry[] = new Array(files.length);

  // Video and audio use the whole computer, so they share one worker. Everything else is spread out.
  const isMedia = (i: number) => VIDEO.has(extOf(files[i].name)) || AUDIO.has(extOf(files[i].name));
  const media = files.map((_, i) => i).filter(isMedia);
  const others = files.map((_, i) => i).filter((i) => !isMedia(i));
  const memory = (navigator as { deviceMemory?: number }).deviceMemory ?? 8;
  const spare = clamp((navigator.hardwareConcurrency || 2) - 1, 1, memory <= 4 ? 2 : 4);
  const count = media.length ? 1 + Math.min(spare - 1, others.length) : Math.min(spare, others.length);

  const fractions = new Map<number, number>();
  let finished = 0;
  const report = (index: number, fraction: number) => {
    fractions.set(index, fraction);
    const done = finished + [...fractions.values()].reduce((sum, f) => sum + f, 0);
    onProgress({
      phase: 'Compressing',
      percentage: Math.min(99, Math.round((done / files.length) * 100)),
      index: Math.min(files.length, finished + 1),
      name: files[index].name,
    });
  };

  const compressOne = async (worker: Worker, i: number) => {
    const { file, name, size } = files[i];
    const settings = limit ? toSettings(options, folderMode, size) : batchSettings;
    const path = safePath(files[i].relativePath);
    const ext = extOf(path);
    report(i, 0);
    let output: Output = null;
    try {
      const needsPixels = (ext === 'svg' || ext === 'ico') && IMAGE_FORMATS[settings.format];
      const answer = await ask(worker, {
        type: 'compress', file: needsPixels ? await rasterize(file, ext) : file, name, ext, settings,
      }, (fraction) => report(i, fraction));
      output = answer.output;
      warnings.push(...answer.warnings);
    } catch (err) {
      signal.throwIfAborted();
      if (single) {
        throw err instanceof UserError ? err : new Error('Something went wrong while compressing. This file may be too large for this device, or try different settings.');
      }
      warnings.push(`${name} could not be compressed, so the original was included.`);
    }
    if (single && !output && CONVERSIONS[settings.format] && !CONVERSIONS[settings.format].includes(ext)) {
      throw new UserError(`This file could not be converted to ${settings.format}.`);
    }
    results[i] = {
      name: output && output.ext !== ext ? `${path.slice(0, -(ext.length + 1))}.${output.ext}` : path,
      blob: output?.blob ?? file,
      mtime: settings.keepTimestamps ? file.lastModified : Date.UTC(1980, 0, 2),
    };
    if (limit && results[i].blob.size > limit) {
      warnings.push(`${name} could not get below ${options.targetSize} ${options.targetUnit}. This is the smallest version we could make.`);
    }
    fractions.delete(i);
    finished++;
  };

  const workers = Array.from({ length: count }, () => new Worker(new URL('../compress/worker.ts', import.meta.url), { type: 'module' }));
  const stopped = new Promise<never>((_, reject) => {
    signal.addEventListener('abort', () => reject(new DOMException('Cancelled', 'AbortError')));
  });
  stopped.catch(() => {});
  try {
    signal.throwIfAborted();
    removeOldStored().catch(() => {});
    const run = async (worker: Worker, first: boolean) => {
      for (let i = first ? media.shift() : undefined; i !== undefined; i = media.shift()) await compressOne(worker, i);
      for (let i = others.shift(); i !== undefined; i = others.shift()) await compressOne(worker, i);
    };
    await Promise.race([stopped, Promise.all(workers.map((w, i) => run(w, i === 0)))]);

    let blob = results[0].blob;
    let name = `compressed-${baseName(results[0].name)}`;
    if (single && blob.size >= originalBytes * 0.95 && originalBytes > 0 && !CONVERSIONS[batchSettings.format]) {
      // Text, old Office files, BMP and the like have no smaller version of themselves, but pack very well
      const entry = { ...results[0], name: baseName(results[0].name) };
      const { output } = await Promise.race([stopped, ask(workers[0], { type: 'archive', entries: [entry], kind: 'zip' }, () => {})]);
      if (output!.blob.size < originalBytes * 0.9) {
        blob = output!.blob;
        name = `compressed-${entry.name}.zip`;
        warnings.push('This type of file gets smallest inside a ZIP. Open the ZIP to get your file back unchanged.');
      }
    }
    if (!single) {
      const kind = ({ '7Z': '7z', 'TAR': 'tar', 'TAR.GZ': 'tar.gz' } as Record<string, string>)[batchSettings.format] ?? 'zip';
      onProgress({ phase: 'Packaging', percentage: 99, index: files.length, name: '' });
      let entries = results.map((r) => (batchSettings.flatten ? { ...r, name: baseName(r.name) } : r));
      if (batchSettings.overwriteDuplicates) {
        entries = [...new Map(entries.map((r) => [r.name.toLowerCase(), r])).values()];
      } else {
        const used = new Set<string>();
        entries = entries.map((r) => ({ ...r, name: uniqueName(r.name, used) }));
      }
      const { output } = await Promise.race([stopped, ask(workers[0], { type: 'archive', entries, kind }, () => {})]);
      blob = output!.blob;
      name = `compressed-files.${kind}`;
      await Promise.all(results.map((r) => removeStored(r.blob)));
    }
    countFiles(files.length);
    return { blob, name, originalBytes, totalFiles: files.length, seconds: (performance.now() - started) / 1000, warnings: [...new Set(warnings)] };
  } finally {
    workers.forEach((w) => w.terminate());
  }
}

/** Adds to the public counter on the home page. Only the number of files is sent. */
function countFiles(files: number) {
  fetch('/api/stats', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ files }),
  }).catch(() => {});
}

/* ─────────────────────────────────────────────
   Dropped folders
───────────────────────────────────────────── */

async function readEntry(entry: FileSystemEntry): Promise<File[]> {
  if (entry.isFile) {
    const file = await new Promise<File>((resolve, reject) => (entry as FileSystemFileEntry).file(resolve, reject));
    const path = entry.fullPath.replace(/^\//, '');
    if (path.includes('/')) Object.defineProperty(file, 'webkitRelativePath', { value: path });
    return [file];
  }
  const reader = (entry as FileSystemDirectoryEntry).createReader();
  const files: File[] = [];
  while (true) {
    // Browsers return folder contents in batches of 100
    const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject));
    if (!batch.length) return files;
    for (const child of batch) files.push(...(await readEntry(child)));
  }
}

/** All files of a drop, including those inside dropped folders. Call synchronously in the drop event. */
export async function filesFromDrop(data: DataTransfer): Promise<File[]> {
  const plain = Array.from(data.files);
  const entries = Array.from(data.items)
    .filter((item) => item.kind === 'file')
    .map((item) => item.webkitGetAsEntry?.() ?? null);
  if (!entries.some((e) => e?.isDirectory)) return plain;
  const nested = await Promise.all(entries.map((e) => (e ? readEntry(e).catch(() => []) : [])));
  return nested.flat();
}
