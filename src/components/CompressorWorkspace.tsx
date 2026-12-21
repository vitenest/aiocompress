/* ============================================================
   CompressorWorkspace — Complete Upload System
   ============================================================ */

import { useRef, useState, useCallback, useEffect } from 'react';
import type React from 'react';
import { Link } from 'react-router-dom';
import { useUploadQueue } from '../upload/useUploadQueue';
import { UrlImportModal } from '../upload/UrlImportModal';
import { CloudSourceModal } from '../upload/CloudSourceModal';
import { FolderStructurePanel } from '../upload/FolderStructurePanel';
import { CATEGORY_COLORS, formatBytes } from '../upload/utils';
import type { QueuedFile } from '../upload/types';
import type { Preset } from '../data/toolPages';
import { registerTools } from '../webmcp';
import { RESTART } from '../upload/startCompressing';
import { NO_PICTURES } from '../compress/types';
import { FolderDialog } from './FolderDialog';
import { removeStored } from '../compress/storage';
import { DEFAULT_OPTIONS, compressFiles, filesFromDrop } from '../upload/compressJob';
import type { CompressOptions, CompressResult } from '../upload/compressJob';
import '../upload/upload.css';
import { CompressionSettings } from './CompressionSettings';
import { ProcessingScreen } from './ProcessingScreen';
import { ResultScreen } from './ResultScreen';
import { AdSlot } from './AdSlot';
import { AD_SHOWN } from './AdCopy';

/** Scrolls slowly, so that the ads on the way are seen. Stops when the visitor scrolls themselves. */
function glideTo(top: number, duration: number) {
  const from = scrollY;
  const distance = top - from;
  if (Math.abs(distance) < 4) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return scrollTo({ top, behavior: 'instant' });
  let stopped = false;
  const visitorScrolls = ['wheel', 'touchstart', 'keydown'];
  const stop = () => {
    stopped = true;
    visitorScrolls.forEach((type) => removeEventListener(type, stop));
  };
  visitorScrolls.forEach((type) => addEventListener(type, stop, { passive: true }));
  const begin = performance.now();
  const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
  const frame = (now: number) => {
    if (stopped) return;
    const progress = Math.min(1, (now - begin) / duration);
    scrollTo({ top: from + distance * ease(progress), behavior: 'instant' });
    if (progress < 1) requestAnimationFrame(frame);
    else stop();
  };
  requestAnimationFrame(frame);
}

/**
 * Brings the compressor into view with the new ad above it, once that ad has arrived:
 * the visitor sees the ad, and the compressor right below it.
 * For the result it goes on, past the ads above, to the result and the ad below its buttons.
 */
const showWorkspace = (toResult = false) => {
  let started = false;
  const go = () => {
    if (started) return;
    started = true;
    removeEventListener(AD_SHOWN, go);
    // The ads of a step all appear together: measure once they are drawn
    requestAnimationFrame(() => {
      const workspace = document.getElementById('compressor-workspace');
      if (!workspace) return;
      const header = document.querySelector('.site-header')?.getBoundingClientRect().height ?? 64;
      const pageTop = (el: Element) => el.getBoundingClientRect().top + scrollY;
      let top: number;
      const heading = toResult ? workspace.querySelector('.result-screen h2') : null;
      if (heading) {
        top = pageTop(heading) - header - 24;
        // The ad below the buttons in view too, above the bottom ad bar, but never past the Download button
        const adBelow = workspace.querySelector('.result-links')?.nextElementSibling;
        const download = workspace.querySelector('.result-screen .btn-primary, .result-screen button');
        const bar = Math.min(110, innerHeight * 0.12);
        if (adBelow && adBelow.getBoundingClientRect().height > 20 && download) {
          const needed = pageTop(adBelow) + adBelow.getBoundingClientRect().height - (innerHeight - bar);
          top = Math.max(top, Math.min(needed, pageTop(download) - header - 16));
        }
      } else {
        const above = workspace.previousElementSibling;
        const hasAd = above?.matches('.ad-group') && above.getBoundingClientRect().height > 20;
        top = pageTop(hasAd ? above! : workspace) - header - 16;
      }
      top = Math.max(0, top);
      glideTo(top, Math.min(1580, Math.max(1080, Math.abs(top - scrollY) * 2.16)));
    });
  };
  addEventListener(AD_SHOWN, go);
  setTimeout(go, 1000); // without ads, or when they are slow
};


/* ─────────────────────────────────────────────
   Helper for filtering files by type
───────────────────────────────────────────── */
const isFileMatch = (file: File, filterType: string) => {
  const ext = '.' + file.name.split('.').pop()?.toLowerCase();
  if (filterType === 'videos') return file.type.startsWith('video/');
  if (filterType === 'images') return file.type.startsWith('image/');
  if (filterType === 'audio') return file.type.startsWith('audio/');
  if (filterType === 'PDFs') return file.type === 'application/pdf';
  if (filterType === 'PNGs') return file.type === 'image/png';
  if (filterType === 'JPGs') return file.type === 'image/jpeg' || file.type === 'image/jpg';
  if (filterType === 'documents') return ['.doc','.docx','.xls','.xlsx','.ppt','.pptx','.txt'].includes(ext);
  if (filterType === 'archives') return ['.zip','.rar','.7z','.tar','.gz'].includes(ext);
  return true;
};

/* ─────────────────────────────────────────────
   CompressorWorkspace
───────────────────────────────────────────── */
export function CompressorWorkspace({
  accept,
  filterType,
  preset,
}: {
  accept?: string;
  filterType?: string;
  preset?: Preset;
} = {}) {
  const [state, actions] = useUploadQueue();
  const { files, folderMode, errors, isProcessing, hasFolderFiles } = state;
  const { addFiles, removeFile, clearAll, dismissError, setFolderMode } = actions;

  // Drag state
  const [isDragging, setIsDragging] = useState(false);
  const dropzoneRef = useRef<HTMLDivElement>(null);


  // Filter Modal
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [pendingFilterFiles, setPendingFilterFiles] = useState<File[] | null>(null);

  // Modals
  const [urlModalOpen,   setUrlModalOpen]   = useState(false);
  const [cloudProvider,  setCloudProvider]  = useState<'dropbox' | 'gdrive' | 'onedrive' | null>(null);

  const [folderDialogOpen, setFolderDialogOpen] = useState(false);

  // File inputs
  const fileInputRef   = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  // Compress state
  const [workflowState, setWorkflowState] = useState<'upload' | 'processing' | 'completed'>('upload');
  
  const [progress, setProgress] = useState({ phase: 'Compressing', percentage: 0, index: 0, name: '' });
  const [result, setResult] = useState<CompressResult | null>(null);
  const [compressError, setCompressError] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  // Stop the job when leaving the page
  useEffect(() => () => abortRef.current?.abort(), []);

  const handleCompress = async (options: CompressOptions) => {
    const controller = new AbortController();
    abortRef.current = controller;
    setCompressError('');
    setProgress({ phase: 'Compressing', percentage: 0, index: 1, name: files[0].name });
    setWorkflowState('processing');
    showWorkspace();
    try {
      const next = await compressFiles(files, options, folderMode, controller.signal, setProgress);
      if (result && result.originalBytes === next.originalBytes) {
        const same = Math.abs(result.blob.size - next.blob.size) < next.blob.size * 0.01;
        if (same && !next.warnings.includes(NO_PICTURES)) next.warnings.push('Same size as your last try. These settings make no difference for this file.');
        void removeStored(result.blob);
      }
      setResult(next);
      setWorkflowState('completed');
      showWorkspace(true);
    } catch (err) {
      if (controller.signal.aborted) return;
      setCompressError(err instanceof Error ? err.message : 'Compression failed. Please try again.');
      setWorkflowState('upload');
    }
  };

  const startOver = () => {
    abortRef.current?.abort();
    if (result) void removeStored(result.blob);
    clearAll();
    setResult(null);
    setCompressError('');
    setWorkflowState('upload');
  };

  const handleDownload = () => {
    if (!result) return;
    const url = URL.createObjectURL(result.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = result.name;
    a.click(); // not added to the page, where analytics would record the file name
    // Safari still needs the address for a moment after the click
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  // What the logo and AI assistants can do here, always with the current files
  const current = useRef({ startOver, files, workflowState, percentage: progress.percentage, result, compressError, handleCompress, handleDownload });
  useEffect(() => {
    current.current = { startOver, files, workflowState, percentage: progress.percentage, result, compressError, handleCompress, handleDownload };
  });
  useEffect(() => {
    const restart = () => current.current.startOver();
    window.addEventListener(RESTART, restart);
    const unregister = registerTools({
      status: () => {
        const { files: chosen, workflowState: state, percentage, result: done, compressError: error } = current.current;
        return {
          state: state === 'upload' ? (chosen.length ? 'ready_to_compress' : 'waiting_for_files') : state,
          files: chosen.length,
          totalBytes: chosen.reduce((sum, f) => sum + f.size, 0),
          ...(state === 'processing' && { percent: percentage }),
          ...(state === 'completed' && done && { originalBytes: done.originalBytes, compressedBytes: done.blob.size, notes: done.warnings }),
          ...(error && { error }),
        };
      },
      compress: (options) => void current.current.handleCompress({ ...DEFAULT_OPTIONS, ...options }),
      download: () => current.current.handleDownload(),
    });
    return () => {
      window.removeEventListener(RESTART, restart);
      unregister();
    };
  }, []);

  const handleRestart = () => {
    startOver();
    showWorkspace();
  };

  // Scroll to workspace on upload
  const prevFilesLength = useRef(files.length);
  useEffect(() => {
    if (files.length > 0 && prevFilesLength.current === 0) showWorkspace();
    prevFilesLength.current = files.length;
  }, [files.length]);


  /** On a page for one type of file, asks what to do with a folder that has others too */
  const askFilter = useCallback((folder: File[]) => {
    if (!filterType || folder.every((f) => isFileMatch(f, filterType))) return false;
    setPendingFilterFiles(folder);
    setFilterModalOpen(true);
    return true;
  }, [filterType]);

  /* ── File input change ── */
  const onFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.files;
    if (!raw?.length) return;
    
    const isFolder = e.target.id === 'folder-input';
    let filesArray = Array.from(raw);
    
    if (isFolder && askFilter(filesArray)) {
      e.target.value = '';
      return;
    }

    if (filesArray.length === 0) {
      e.target.value = '';
      return;
    }
    
    const source = isFolder ? 'device' : 'device';
    await addFiles(filesArray, source);
    e.target.value = '';
  }, [addFiles, askFilter]);

  const handleFilterModalChoice = async (onlyFiltered: boolean) => {
    if (!pendingFilterFiles || !filterType) {
      setFilterModalOpen(false);
      return;
    }

    let filesToProcess = pendingFilterFiles;
    
    if (onlyFiltered) {
      filesToProcess = pendingFilterFiles.filter(f => isFileMatch(f, filterType));
    }

    setFilterModalOpen(false);
    setPendingFilterFiles(null);
    
    if (filesToProcess.length > 0) {
      await addFiles(filesToProcess, 'device');
    }
  };

  // A file dropped just outside the drop area would otherwise open in place of the site
  useEffect(() => {
    const ignore = (e: DragEvent) => e.preventDefault();
    window.addEventListener('dragover', ignore);
    window.addEventListener('drop', ignore);
    return () => {
      window.removeEventListener('dragover', ignore);
      window.removeEventListener('drop', ignore);
    };
  }, []);

  /* ── Drag handlers ── */
  const onDragEnter = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const onDragLeave = (e: React.DragEvent) => {
    if (!dropzoneRef.current?.contains(e.relatedTarget as Node)) setIsDragging(false);
  };
  const onDragOver  = (e: React.DragEvent) => e.preventDefault();
  const onDrop      = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = await filesFromDrop(e.dataTransfer);
    if (dropped.length) {
      await addFiles(dropped, 'drag');
    }
  }, [addFiles]);


  const hasFiles = files.length > 0;
  const isEmpty = workflowState === 'upload' && !hasFiles;
  const totalSize = files.reduce((s, f) => s + f.size, 0);
  // Each step has new ads above and below the compressor: settings, compressing and the download
  const step = isEmpty ? '' : workflowState === 'upload' ? 'settings' : workflowState;
  // Each new step shows other ad units than the step before, so that the visitor sees new ads
  const stepCount = useRef({ step: '', n: 0 });
  if (stepCount.current.step !== step) stepCount.current = { step, n: stepCount.current.n + 1 };
  const odd = stepCount.current.n % 2 === 1;

  return (
    <>
      {step && <AdSlot key={`above-${step}`} placement="step-above" fallback={odd ? 'top' : 'after-content'} />}
      <section
        id="compressor-workspace"
        className="workspace-section"
        aria-labelledby="workspace-title"
        data-clarity-mask="true" // keeps file names out of the analytics recordings
      >
        <div>
          <div className={`workspace-card ${isEmpty ? 'workspace-card--empty' : ''}`}>
            <h2 id="workspace-title" className="sr-only">Compressor</h2>

            {/* ── Workflow Views ── */}
            {workflowState === 'processing' && (
              <ProcessingScreen
                currentFileIndex={progress.index}
                totalFiles={files.length}
                currentFileName={progress.name}
                status={progress.phase}
                percentage={progress.percentage}
              />
            )}

            {workflowState === 'completed' && result && (
              <ResultScreen
                originalBytes={result.originalBytes}
                compressedBytes={result.blob.size}
                filesProcessed={result.totalFiles}
                processingSeconds={result.seconds}
                warnings={result.warnings}
                onDownload={handleDownload}
                onAdjust={() => { setWorkflowState('upload'); showWorkspace(); }}
                onRestart={handleRestart}
              />
            )}

            {/* Only hidden while compressing, so the chosen settings are still there afterwards */}
            <div hidden={workflowState !== 'upload'}>
                {/* ── Compression Error ── */}
                {compressError && (
                  <div className="validation-errors" role="alert">
                    <div className="validation-errors__header">
                      <span>{compressError}</span>
                    </div>
                  </div>
                )}

                {/* ── Validation Errors ── */}
                {errors.length > 0 && (
                  <ValidationErrors errors={errors} onDismiss={dismissError} />
                )}



                {/* ── Dropzone ── */}
                <div
                  ref={dropzoneRef}
                  className={[
                    'dropzone',
                    isDragging   ? 'dropzone--active'  : '',
                    hasFiles     ? 'dropzone--compact'  : '',
                    isProcessing ? 'dropzone--loading'  : '',
                  ].filter(Boolean).join(' ')}
                  onDragEnter={onDragEnter}
                  onDragLeave={onDragLeave}
                  onDragOver={onDragOver}
                  onDrop={(e) => void onDrop(e)}
                  role="region"
                  aria-label="File drop zone"
                >
                  {isProcessing ? (
                    <div className="dropzone-empty">
                      <span className="spinner" style={{ width: 24, height: 24 }} aria-label="Validating files…" />
                      <p className="dropzone-empty__primary">Checking files…</p>
                    </div>
                  ) : !hasFiles ? (
                    <DropzoneEmpty
                      isDragging={isDragging}
                      onSelectFiles={() => fileInputRef.current?.click()}
                      onSelectFolder={() => {
                        // Folders can't be dragged on touch screens
                        if (matchMedia('(pointer: coarse)').matches) folderInputRef.current?.click();
                        else setFolderDialogOpen(true);
                      }}
                    />
                  ) : (
                    <FileQueue
                      files={files}
                      totalSize={totalSize}
                      onRemove={removeFile}
                      onClearAll={clearAll}
                      onAddMore={() => fileInputRef.current?.click()}
                    />
                  )}
                </div>

                {/* ── Folder Structure Panel ── */}
                {hasFiles && hasFolderFiles && (
                  <div className="workspace-folder-panel">
                    <FolderStructurePanel
                      files={files}
                      mode={folderMode}
                      onChange={setFolderMode}
                    />
                  </div>
                )}

                {/* ── Compression Settings ── */}
                {hasFiles && (
                  <CompressionSettings 
                    files={files} 
                    preset={preset}
                    onCompress={(options) => void handleCompress(options)}
                    isCompressing={false}
                  />
                )}
            </div>

            {/* ── Privacy Notice ── */}
            <div className="workspace-privacy">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path
                  d="M6 1L1.5 3.5v3.5C1.5 9.5 3.5 11.5 6 12.5c2.5-1 4.5-3 4.5-5.5V3.5L6 1z"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeLinejoin="round"
                />
                <path
                  d="M4 6.5l1.5 1.5 2.5-2.5"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Your files never leave your device. Everything is compressed in your browser.
            </div>
          </div>
        </div>
      </section>
      {step && <AdSlot key={`below-${step}`} placement="step-below" fallback={odd ? 'footer' : 'top'} />}

      {/* ── Hidden inputs ── */}
      <input
        ref={fileInputRef}
        id="file-input"
        type="file"
        multiple
        accept={accept}
        className="sr-only"
        onChange={(e) => void onFileChange(e)}
        aria-label="Select files"
        tabIndex={-1}
      />
      <input
        ref={folderInputRef}
        id="folder-input"
        type="file"
        // @ts-expect-error — non-standard but universally supported
        webkitdirectory=""
        directory=""
        multiple
        className="sr-only"
        onChange={(e) => void onFileChange(e)}
        aria-label="Select folder"
        tabIndex={-1}
      />

      {/* ── Modals ── */}
      {folderDialogOpen && (
        <FolderDialog
          onClose={() => setFolderDialogOpen(false)}
          onBrowse={() => { setFolderDialogOpen(false); folderInputRef.current?.click(); }}
          onDropped={(dropped) => {
            if (!askFilter(dropped)) return false;
            setFolderDialogOpen(false);
            return true;
          }}
          onAdd={(dropped) => { setFolderDialogOpen(false); void addFiles(dropped, 'drag'); }}
        />
      )}
      <UrlImportModal
        open={urlModalOpen}
        onClose={() => setUrlModalOpen(false)}
        onAddFiles={addFiles}
      />
      <CloudSourceModal
        open={cloudProvider !== null}
        provider={cloudProvider}
        onClose={() => setCloudProvider(null)}
      />

      {/* ── Folder Filter Alert Box ── */}
      {filterModalOpen && filterType && pendingFilterFiles && (() => {
        const matchedFiles = pendingFilterFiles.filter(f => isFileMatch(f, filterType));
        const matchedCount = matchedFiles.length;
        
        return (
          <div className="modal-overlay" onClick={() => { setFilterModalOpen(false); setPendingFilterFiles(null); }}>
            <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px', textAlign: 'center', padding: '2rem' }}>
              <h3 style={{ marginBottom: '1rem', fontSize: '1.25rem', fontWeight: 600, color: '#0F172A' }}>Filter Folder</h3>
              <p style={{ color: '#64748B', marginBottom: '2rem', fontSize: '0.9375rem', lineHeight: 1.5 }}>
                {matchedCount === 0 
                  ? `No ${filterType} found in this folder. Would you like to process all files anyway, or cancel?` 
                  : `This folder contains mixed file types. We found ${matchedCount} ${filterType}. Would you like to process only the ${filterType}, or all files?`}
              </p>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                <button className="btn btn-secondary" onClick={() => {
                  if (matchedCount === 0) {
                    setFilterModalOpen(false);
                    setPendingFilterFiles(null);
                  } else {
                    handleFilterModalChoice(false);
                  }
                }}>
                  {matchedCount === 0 ? 'Cancel' : 'Process All'}
                </button>
                <button className="btn btn-primary" onClick={() => {
                  if (matchedCount === 0) {
                    handleFilterModalChoice(false); // process all anyway
                  } else {
                    handleFilterModalChoice(true); // only matching
                  }
                }}>
                  {matchedCount === 0 ? 'Process All Anyway' : `Only ${filterType}`}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}

/* ─────────────────────────────────────────────
   Dropzone Empty State
───────────────────────────────────────────── */
function DropzoneEmpty({
  isDragging,
  onSelectFiles,
  onSelectFolder,
}: {
  isDragging:     boolean;
  onSelectFiles:  () => void;
  onSelectFolder: () => void;
}) {
  return (
    <div className="dropzone-empty">
      <div className="choose">
        <button className="choose__files" onClick={onSelectFiles} id="dropzone-select-files" type="button">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5zM14 3v5h5M12 11.5v6M9 14.5h6" />
          </svg>
          Choose Files
        </button>
        <button className="choose__folder" onClick={onSelectFolder} id="dropzone-select-folder" type="button" aria-label="Choose a folder">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 6a1 1 0 0 1 1-1h5l2.5 3H20a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6z" />
          </svg>
          Folder
        </button>
      </div>

      <p className="dropzone-empty__primary">
        {isDragging ? 'Release to add files' : 'or drop files and folders here'}
      </p>
      <p className="dropzone-empty__note">No file size limit</p>
      <p className="dropzone-empty__terms">
        By using this tool, you agree to our <Link to="/terms">Terms of Use</Link>.
      </p>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Validation Errors Banner
───────────────────────────────────────────── */
function ValidationErrors({
  errors,
  onDismiss,
}: {
  errors:    { filename: string; reason: string }[];
  onDismiss: (i: number) => void;
}) {
  return (
    <div className="validation-errors" role="alert" aria-label="File validation errors">
      <div className="validation-errors__header">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
          <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.25"/>
          <path d="M7 4.5v3" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
          <circle cx="7" cy="9.5" r="0.75" fill="currentColor"/>
        </svg>
        <span>{errors.length} file{errors.length !== 1 ? 's' : ''} could not be added</span>
        <button
          className="validation-errors__dismiss-all"
          onClick={() => { for (let i = errors.length - 1; i >= 0; i--) onDismiss(i); }}
          type="button"
        >
          Dismiss all
        </button>
      </div>
      <ul className="validation-errors__list">
        {errors.map((err, i) => (
          <li key={i} className="validation-errors__item">
            <span className="validation-errors__filename">{err.filename}</span>
            <span className="validation-errors__reason">{err.reason}</span>
            <button
              className="validation-errors__dismiss"
              onClick={() => onDismiss(i)}
              aria-label={`Dismiss error for ${err.filename}`}
              type="button"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
              </svg>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ─────────────────────────────────────────────
   File Queue
───────────────────────────────────────────── */
function FileQueue({
  files,
  totalSize,
  onRemove,
  onClearAll,
  onAddMore,
}: {
  files:      QueuedFile[];
  totalSize:  number;
  onRemove:   (id: string) => void;
  onClearAll: () => void;
  onAddMore:  () => void;
}) {
  return (
    <div className="file-queue">
      {/* Summary bar */}
      <div className="file-queue__bar">
        <div className="file-queue__summary">
          <span className="file-queue__count">
            Selected: <strong>{files.length}</strong> {files.length === 1 ? 'file' : 'files'}
          </span>
          <span className="file-queue__sep" aria-hidden="true">·</span>
          <span className="file-queue__total">
            Total: <strong>{formatBytes(totalSize)}</strong>
          </span>
        </div>
        <div className="file-queue__bar-actions">
          <button
            className="btn btn-ghost btn-sm"
            onClick={onAddMore}
            type="button"
            id="queue-add-more"
          >
            + Add more
          </button>
          <button
            className="btn btn-ghost btn-sm file-queue__clear-btn"
            onClick={onClearAll}
            type="button"
            id="queue-clear-all"
          >
            Clear all
          </button>
        </div>
      </div>

      {/* File list */}
      <ul className="file-queue__list" role="list" aria-label="Selected files">
        {files.map((f) => (
          <FileQueueItem key={f.id} file={f} onRemove={onRemove} />
        ))}
      </ul>
    </div>
  );
}

/* ─────────────────────────────────────────────
   File Queue Item
───────────────────────────────────────────── */
function FileQueueItem({
  file,
  onRemove,
}: {
  file:     QueuedFile;
  onRemove: (id: string) => void;
}) {
  const color    = CATEGORY_COLORS[file.category] ?? '#6B7280';
  const pathParts = file.relativePath.includes('/')
    ? file.relativePath.split('/').filter(Boolean).slice(0, -1)
    : [];

  return (
    <li className="file-item" role="listitem">
      {/* Type badge */}
      <span
        className="file-item__badge"
        style={{ background: `${color}18`, color }}
        aria-label={file.category}
      >
        {(file.ext || 'FILE').slice(0, 4)}
      </span>

      {/* Info */}
      <div className="file-item__info">
        <span className="file-item__name" title={file.name}>
          {file.name}
        </span>
        {pathParts.length > 0 && (
          <span className="file-item__path" title={file.relativePath}>
            {pathParts.join(' / ')} / {file.name}
          </span>
        )}
        {file.sourceUrl && (
          <span className="file-item__source-url" title={file.sourceUrl}>
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
              <path d="M4.5 5.5a2 2 0 003 0l1-1a2 2 0 00-3-3L4.5 2.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/>
              <path d="M5.5 4.5a2 2 0 00-3 0l-1 1a2 2 0 003 3L5.5 7.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/>
            </svg>
            {file.sourceUrl.slice(0, 60)}{file.sourceUrl.length > 60 ? '…' : ''}
          </span>
        )}
        <span className="file-item__meta">
          <span className="file-item__category">{file.category}</span>
          <span className="file-item__dot" aria-hidden="true">·</span>
          <span className="file-item__size">{formatBytes(file.size)}</span>
        </span>
      </div>

      {/* Remove */}
      <button
        className="file-item__remove"
        onClick={() => onRemove(file.id)}
        aria-label={`Remove ${file.name}`}
        type="button"
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path d="M1 1L11 11M11 1L1 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      </button>
    </li>
  );
}
