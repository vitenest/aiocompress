export interface Settings {
  level: string;
  quality: number;
  lossless: boolean;
  targetRatio?: number;
  /** The level aims for at most this share of the original size. It gives up rather than go below `minQuality` and `minScale`. */
  goal?: { ratio: number; minQuality: number; minScale: number };
  customQuality?: number;
  maxHeight?: number;
  maxBitrate?: number;
  format: string;
  compat: boolean;
  keepMetadata: boolean;
  keepTimestamps: boolean;
  overwriteDuplicates: boolean;
  flatten: boolean;
  subtitles: { action: string; format: string; hard: boolean };
  subtitleFile: File | null;
}

/** One file on its way through the compressor. */
export interface Task {
  file: Blob;
  name: string;
  ext: string;
  settings: Settings;
  warnings: string[];
  onProgress: (fraction: number) => void;
}

/** `null` means: keep the original file. */
export type Output = { blob: Blob; ext: string } | null;

export interface ArchiveEntry {
  name: string;
  blob: Blob;
  mtime: number;
}

export type Request =
  | { type: 'compress'; file: Blob; name: string; ext: string; settings: Settings }
  | { type: 'archive'; entries: ArchiveEntry[]; kind: string };

export type Response =
  | { type: 'progress'; fraction: number }
  | { type: 'done'; output: Output; warnings: string[] }
  | { type: 'error'; message: string; forUser: boolean };

/** An error whose message can be shown as it is. */
export class UserError extends Error {}

export const IMAGE = new Set(['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'heic', 'heif', 'svg', 'bmp', 'ico', 'tiff', 'tif']);
export const VIDEO = new Set(['mp4', 'mov', 'mkv', 'webm', 'avi', 'm4v', 'wmv', 'flv', '3gp', 'ogv', 'ts', 'mts']);
export const AUDIO = new Set(['mp3', 'wav', 'flac', 'aac', 'm4a', 'ogg', 'opus', 'wma', 'aiff', 'aif', 'au']);
export const OFFICE = new Set(['docx', 'xlsx', 'pptx', 'odt', 'ods', 'odp']);

/** Why the levels hardly differ for some documents. */
export const NO_PICTURES = 'This document has no pictures to compress, only text. Text is always kept exactly, so every setting gives nearly the same size.';

/** How far each level goes when its normal quality doesn't save enough, as with files that were compressed before. */
export const GOALS: Record<string, Settings['goal']> = {
  'Balanced': { ratio: 0.8, minQuality: 42, minScale: 0.8 },
  'High Compression': { ratio: 0.6, minQuality: 35, minScale: 0.7 },
  'Maximum Compression': { ratio: 0.4, minQuality: 22, minScale: 0.5 },
};

/** Formats a single file can be converted to, and the extensions that already are that format. */
export const CONVERSIONS: Record<string, string[]> = {
  JPG: ['jpg', 'jpeg'], PNG: ['png'], WebP: ['webp'], AVIF: ['avif'],
  MP4: ['mp4'], WebM: ['webm'], MOV: ['mov'],
};
export const IMAGE_FORMATS: Record<string, string> = { JPG: 'jpg', PNG: 'png', WebP: 'webp', AVIF: 'avif' };
