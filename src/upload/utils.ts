/* ============================================================
   Upload System — Utility Helpers
   ============================================================ */

import type { FileCategory } from './types';

/* ─────────────────────────────────────────────
   Category / extension helpers
───────────────────────────────────────────── */
const IMAGE_EXTS    = new Set(['jpg','jpeg','png','webp','avif','gif','heic','heif','svg','bmp','ico','tiff','tif']);
const VIDEO_EXTS    = new Set(['mp4','mov','mkv','webm','avi','m4v','wmv','flv','3gp','ogv','ts','mts']);
const AUDIO_EXTS    = new Set(['mp3','wav','flac','aac','m4a','ogg','opus','wma','aiff','au','mid','midi']);
const PDF_EXTS      = new Set(['pdf']);
const DOCUMENT_EXTS = new Set(['doc','docx','xls','xlsx','ppt','pptx','odt','ods','odp','rtf','txt','csv','pages','numbers','key']);
const ARCHIVE_EXTS  = new Set(['zip','7z','tar','gz','bz2','rar','xz','zst','lz4','br','cab','iso']);

export function getExt(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx !== -1 ? name.slice(idx + 1).toUpperCase() : '';
}

export function getCategory(ext: string): FileCategory {
  const e = ext.toLowerCase();
  if (IMAGE_EXTS.has(e))    return 'IMAGE';
  if (VIDEO_EXTS.has(e))    return 'VIDEO';
  if (AUDIO_EXTS.has(e))    return 'AUDIO';
  if (PDF_EXTS.has(e))      return 'PDF';
  if (DOCUMENT_EXTS.has(e)) return 'DOCUMENT';
  if (ARCHIVE_EXTS.has(e))  return 'ARCHIVE';
  return 'FILE';
}

/** All known supported extensions across all categories */
export const ALL_SUPPORTED_EXTS = new Set([
  ...IMAGE_EXTS,
  ...VIDEO_EXTS,
  ...AUDIO_EXTS,
  ...PDF_EXTS,
  ...DOCUMENT_EXTS,
  ...ARCHIVE_EXTS,
]);

/* ─────────────────────────────────────────────
   Category colors (hex)
───────────────────────────────────────────── */
export const CATEGORY_COLORS: Record<FileCategory, string> = {
  IMAGE:    '#3B82F6',
  VIDEO:    '#EF4444',
  AUDIO:    '#8B5CF6',
  PDF:      '#DC2626',
  DOCUMENT: '#2563EB',
  ARCHIVE:  '#D97706',
  FILE:     '#6B7280',
};

/* ─────────────────────────────────────────────
   Formatters
───────────────────────────────────────────── */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  const val = bytes / Math.pow(k, i);
  return `${val % 1 === 0 ? val : val.toFixed(1)} ${sizes[i]}`;
}

/* ─────────────────────────────────────────────
   Duplicate filename resolver
───────────────────────────────────────────── */
/**
 * Given a list of filenames already used, resolve `name` to a non-colliding name.
 * "image.jpg" → "image (1).jpg" → "image (2).jpg"
 */
export function resolveFilename(name: string, usedNames: Set<string>): string {
  if (!usedNames.has(name)) return name;
  const dotIdx = name.lastIndexOf('.');
  const base = dotIdx !== -1 ? name.slice(0, dotIdx) : name;
  const ext  = dotIdx !== -1 ? name.slice(dotIdx)    : '';
  let counter = 1;
  while (true) {
    const candidate = `${base} (${counter})${ext}`;
    if (!usedNames.has(candidate)) return candidate;
    counter++;
  }
}

/* ─────────────────────────────────────────────
   Stable ID generator
───────────────────────────────────────────── */
export function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/* ─────────────────────────────────────────────
   URL security checks
───────────────────────────────────────────── */
const PRIVATE_IP_PATTERNS = [
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^::1$/,
  /^fd[0-9a-f]{2}:/i,
  /^fe80:/i,
  /^0\.0\.0\.0$/,
  /^169\.254\./,
];

const BLOCKED_HOSTNAMES = [
  'localhost',
  '169.254.169.254',  // AWS metadata
  '169.254.170.2',    // ECS metadata
  'metadata.google.internal',
  'metadata.google',
];

export interface UrlSecurityResult {
  ok: boolean;
  reason?: string;
}

export function validateImportUrl(raw: string): UrlSecurityResult {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, reason: 'Not a valid URL.' };
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { ok: false, reason: 'Only HTTP and HTTPS URLs are supported.' };
  }

  const hostname = url.hostname.toLowerCase();

  if (BLOCKED_HOSTNAMES.includes(hostname)) {
    return { ok: false, reason: 'This host is not allowed for security reasons.' };
  }

  for (const pattern of PRIVATE_IP_PATTERNS) {
    if (pattern.test(hostname)) {
      return { ok: false, reason: 'Private or internal IP addresses are not allowed.' };
    }
  }

  return { ok: true };
}
