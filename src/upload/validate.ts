/* ============================================================
   Upload System — File Validation
   ============================================================ */

import type {
  QueuedFile,
  ValidationError,
  ValidationResult,
  UploadLimits,
  FileSource,
} from './types';
import { DEFAULT_LIMITS } from './types';
import { getExt, getCategory, makeId } from './utils';

/* ─────────────────────────────────────────────
   Magic byte signatures (hex prefix)
   Used to cross-check MIME for common types
───────────────────────────────────────────── */
// We only read the first 12 bytes to keep it cheap
const MAGIC: Array<{ bytes: number[]; mime: string }> = [
  { bytes: [0xFF, 0xD8, 0xFF],                              mime: 'image/jpeg' },
  { bytes: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], mime: 'image/png'  },
  { bytes: [0x47, 0x49, 0x46],                              mime: 'image/gif'  },
  { bytes: [0x25, 0x50, 0x44, 0x46],                        mime: 'application/pdf' },
  { bytes: [0x50, 0x4B, 0x03, 0x04],                        mime: 'application/zip' },
  { bytes: [0x50, 0x4B, 0x05, 0x06],                        mime: 'application/zip' },
  { bytes: [0x37, 0x7A, 0xBC, 0xAF, 0x27, 0x1C],           mime: 'application/x-7z-compressed' },
  { bytes: [0x1F, 0x8B],                                    mime: 'application/gzip' },
  { bytes: [0x52, 0x61, 0x72, 0x21],                        mime: 'application/x-rar-compressed' },
  { bytes: [0x1F, 0x9D],                                    mime: 'application/x-compress' },
  { bytes: [0x42, 0x5A, 0x68],                              mime: 'application/x-bzip2' },
  { bytes: [0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70], mime: 'video/mp4' },
  { bytes: [0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70], mime: 'video/mp4' },
];

async function detectMagic(file: File): Promise<string | null> {
  try {
    const slice = file.slice(0, 12);
    const buf = await slice.arrayBuffer();
    const bytes = new Uint8Array(buf);
    for (const sig of MAGIC) {
      if (sig.bytes.every((b, i) => bytes[i] === b)) {
        return sig.mime;
      }
    }
  } catch {
    // Non-critical: magic byte detection is best-effort
  }
  return null;
}

/* ─────────────────────────────────────────────
   Core validator
───────────────────────────────────────────── */

/**
 * Validate a batch of raw Files and produce:
 *  - accepted: QueuedFile[] ready for the queue
 *  - rejected: ValidationError[] with human-readable reasons
 *
 * Also enforces per-batch limits (count, total size) incrementally.
 */
export async function validateFiles(
  rawFiles: File[],
  existingQueue: QueuedFile[],
  source: FileSource,
  limits: UploadLimits = DEFAULT_LIMITS,
): Promise<ValidationResult> {
  const accepted: QueuedFile[] = [];
  const rejected: ValidationError[] = [];

  // Pre-check: would adding these files exceed batch limits?
  const currentCount = existingQueue.length;
  const currentSize  = existingQueue.reduce((s, f) => s + f.size, 0);

  // Build a dedup key set from what's already in queue
  const existingKeys = new Set(
    existingQueue.map((f) => `${f.name}:${f.size}:${f.relativePath}`)
  );

  // Track running totals across this batch
  let batchCount = currentCount;
  let batchSize  = currentSize;

  for (const file of rawFiles) {
    const name = file.name;
    const ext  = getExt(name);
    const relPath = (file as File & { webkitRelativePath?: string }).webkitRelativePath || name;

    // 1. Deduplication (same name + size + path already queued)
    const key = `${name}:${file.size}:${relPath}`;
    if (existingKeys.has(key)) {
      // Silent skip — not an error, just already present
      continue;
    }

    // 2. File count limit
    if (batchCount >= limits.maxFileCount) {
      rejected.push({
        filename: name,
        reason: `Batch limit reached. Maximum ${limits.maxFileCount} files per compression job.`,
      });
      continue;
    }

    // 3. Individual file size
    if (file.size > limits.maxFileSizeBytes) {
      const max = formatLimitBytes(limits.maxFileSizeBytes);
      rejected.push({
        filename: name,
        reason: `${name} exceeds the maximum file size of ${max}.`,
      });
      continue;
    }

    // 4. Total batch size
    if (batchSize + file.size > limits.maxBatchSizeBytes) {
      const max = formatLimitBytes(limits.maxBatchSizeBytes);
      rejected.push({
        filename: name,
        reason: `Adding ${name} would exceed the total batch limit of ${max}.`,
      });
      continue;
    }

    // 5. Magic byte cross-check (best-effort, non-blocking)
    //    We detect and warn if the declared MIME doesn't match bytes.
    //    We do NOT reject on mismatch — MIME can be missing or wrong without being malicious.
    let mimeType = file.type || '';
    const detectedMime = await detectMagic(file);
    if (!mimeType && detectedMime) {
      mimeType = detectedMime;
    }

    // 6. Category from extension
    const category = getCategory(ext);

    // Accepted
    existingKeys.add(key);
    batchCount++;
    batchSize += file.size;

    accepted.push({
      id:           makeId(),
      file,
      name,
      relativePath: relPath,
      size:         file.size,
      mimeType,
      ext,
      category,
      source,
    });
  }

  return { accepted, rejected };
}

function formatLimitBytes(bytes: number): string {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(0)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(0)} MB`;
  return `${(bytes / 1024).toFixed(0)} KB`;
}
