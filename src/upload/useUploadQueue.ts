/* ============================================================
   Upload System — useUploadQueue Hook
   Central state manager for all upload operations.
   ============================================================ */

import { useState, useCallback, useRef, useEffect } from 'react';
import type { QueuedFile, FolderMode, ValidationError, UploadLimits } from './types';
import { DEFAULT_LIMITS } from './types';
import type { FileSource } from './types';
import { validateFiles } from './validate';

export interface UploadQueueState {
  files: QueuedFile[];
  folderMode: FolderMode;
  errors: ValidationError[];
  isProcessing: boolean;
  /** true if at least one queued file came from a folder selection */
  hasFolderFiles: boolean;
}

export interface UploadQueueActions {
  addFiles: (rawFiles: File[], source: FileSource) => Promise<void>;
  removeFile: (id: string) => void;
  clearAll: () => void;
  clearErrors: () => void;
  setFolderMode: (mode: FolderMode) => void;
  /** Dismiss a single error by index */
  dismissError: (index: number) => void;
}

export function useUploadQueue(limits: UploadLimits = DEFAULT_LIMITS): [
  UploadQueueState,
  UploadQueueActions,
] {
  const [files, setFiles]               = useState<QueuedFile[]>([]);
  const [folderMode, setFolderMode]     = useState<FolderMode>('preserve');
  const [errors, setErrors]             = useState<ValidationError[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  // Keep a ref to the current files for async callbacks without triggering lint
  const filesRef = useRef<QueuedFile[]>(files);
  useEffect(() => { filesRef.current = files; }, [files]);

  const addFiles = useCallback(async (rawFiles: File[], source: FileSource) => {
    if (!rawFiles.length) return;
    setIsProcessing(true);
    try {
      const result = await validateFiles(rawFiles, filesRef.current, source, limits);

      if (result.accepted.length > 0) {
        setFiles((prev) => [...prev, ...result.accepted]);
      }

      if (result.rejected.length > 0) {
        setErrors((prev) => [...prev, ...result.rejected]);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [limits]);

  const removeFile = useCallback((id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setFiles([]);
    setErrors([]);
  }, []);

  const clearErrors = useCallback(() => setErrors([]), []);

  const dismissError = useCallback((index: number) => {
    setErrors((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const uniqueDirs = new Set(
    files.map((f) => {
      const lastSlash = f.relativePath.lastIndexOf('/');
      return lastSlash === -1 ? '' : f.relativePath.substring(0, lastSlash);
    })
  );
  const hasFolderFiles = uniqueDirs.size > 1;

  return [
    { files, folderMode, errors, isProcessing, hasFolderFiles },
    { addFiles, removeFile, clearAll, clearErrors, setFolderMode, dismissError },
  ];
}
