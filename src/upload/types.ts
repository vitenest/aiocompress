/* ============================================================
   Upload System — Shared Types
   ============================================================ */

/** File category based on extension/MIME */
export type FileCategory =
  | 'IMAGE'
  | 'VIDEO'
  | 'AUDIO'
  | 'PDF'
  | 'DOCUMENT'
  | 'ARCHIVE'
  | 'FILE';

/** A file that has been validated and added to the queue */
export interface QueuedFile {
  /** Stable unique ID for React key / removal */
  id: string;
  /** The native File object */
  file: File;
  /** Original filename */
  name: string;
  /** Relative path (populated from webkitRelativePath or drag entry) */
  relativePath: string;
  /** File size in bytes */
  size: number;
  /** MIME type string */
  mimeType: string;
  /** Uppercased extension, e.g. "MP4" */
  ext: string;
  /** Logical category */
  category: FileCategory;
  /** Source the file came from */
  source: FileSource;
  /** For URL-imported files, the original URL */
  sourceUrl?: string;
}

/** Source the file came from */
export type FileSource = 'device' | 'url' | 'dropbox' | 'gdrive' | 'onedrive' | 'drag';

/** Folder structure output mode */
export type FolderMode = 'preserve' | 'flatten';

/** Validation error for a single file */
export interface ValidationError {
  filename: string;
  reason: string;
}

/** Result of a batch validation */
export interface ValidationResult {
  accepted: QueuedFile[];
  rejected: ValidationError[];
}

/** App-level upload constraints */
export interface UploadLimits {
  /** Maximum bytes per individual file */
  maxFileSizeBytes: number;
  /** Maximum total batch size in bytes */
  maxBatchSizeBytes: number;
  /** Maximum number of files in a single batch */
  maxFileCount: number;
}

export const DEFAULT_LIMITS: UploadLimits = {
  maxFileSizeBytes:  2 * 1024 * 1024 * 1024,   // 2 GB per file
  maxBatchSizeBytes: 10 * 1024 * 1024 * 1024,  // 10 GB total
  maxFileCount:      500,
};
