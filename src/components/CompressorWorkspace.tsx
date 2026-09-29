/* ============================================================
   CompressorWorkspace — Complete Upload System
   ============================================================ */

import { useRef, useState, useCallback, useEffect } from 'react';
import type React from 'react';
import { useUploadQueue } from '../upload/useUploadQueue';
import { UrlImportModal } from '../upload/UrlImportModal';
import { CloudSourceModal } from '../upload/CloudSourceModal';
import { FolderStructurePanel } from '../upload/FolderStructurePanel';
import { CATEGORY_COLORS, formatBytes } from '../upload/utils';
import type { QueuedFile } from '../upload/types';
import '../upload/upload.css';
import { CompressionSettings } from './CompressionSettings';
import { ProcessingScreen } from './ProcessingScreen';
import { ResultScreen } from './ResultScreen';

/* ─────────────────────────────────────────────
   Source options config
───────────────────────────────────────────── */
type SourceValue = 'device' | 'folder' | 'url' | 'dropbox' | 'gdrive' | 'onedrive';

interface SourceOption {
  value:    SourceValue;
  label:    string;
  icon:     React.ReactNode;
  note?:    string;
}

const SOURCE_OPTIONS: SourceOption[] = [

  {
    value: 'url',
    label: 'From URL',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M6.5 9.5a3.5 3.5 0 005 0l2-2a3.5 3.5 0 00-5-5L7.5 3.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
        <path d="M9.5 6.5a3.5 3.5 0 00-5 0l-2 2a3.5 3.5 0 005 5L8.5 12.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
      </svg>
    ),
  },

];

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
}: {
  accept?: string;
  filterType?: string;
} = {}) {
  const [state, actions] = useUploadQueue();
  const { files, folderMode, errors, isProcessing, hasFolderFiles } = state;
  const { addFiles, removeFile, clearAll, dismissError, setFolderMode } = actions;

  // Drag state
  const [isDragging, setIsDragging] = useState(false);
  const dropzoneRef = useRef<HTMLDivElement>(null);

  // Source dropdown
  const [sourceOpen, setSourceOpen] = useState(false);

  // Filter Modal
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [pendingFilterFiles, setPendingFilterFiles] = useState<File[] | null>(null);

  // Modals
  const [urlModalOpen,   setUrlModalOpen]   = useState(false);
  const [cloudProvider,  setCloudProvider]  = useState<'dropbox' | 'gdrive' | 'onedrive' | null>(null);

  // File inputs
  const fileInputRef   = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  // Compress state
  const [workflowState, setWorkflowState] = useState<'upload' | 'processing' | 'completed'>('upload');
  const [downloadToken, setDownloadToken] = useState<string | null>(null);
  
  const handleCompress = async () => {
    setWorkflowState('processing');
    
    // In a real flow, this would POST to /api/jobs and set the returned token
    // For now, we mock the backend response token
    const mockToken = 'b29a29...mocked...'; 
    
    // Mock processing step -> result step
    setTimeout(() => {
      setDownloadToken(mockToken);
      setWorkflowState('completed');
    }, 3000);
  };

  const handleRestart = () => {
    clearAll();
    setWorkflowState('upload');
    setTimeout(() => {
      document.getElementById('compressor-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  // Scroll to workspace on upload
  const prevFilesLength = useRef(files.length);
  useEffect(() => {
    if (files.length > 0 && prevFilesLength.current === 0) {
      document.getElementById('compressor-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    prevFilesLength.current = files.length;
  }, [files.length]);

  /* ── Source selection ── */
  const handleSourceSelect = useCallback((value: SourceValue) => {
    setSourceOpen(false);
    switch (value) {
      case 'device': fileInputRef.current?.click();   break;
      case 'folder': folderInputRef.current?.click(); break;
      case 'url':    setUrlModalOpen(true);            break;
      case 'dropbox':  setCloudProvider('dropbox');  break;
      case 'gdrive':   setCloudProvider('gdrive');   break;
      case 'onedrive': setCloudProvider('onedrive'); break;
    }
  }, []);

  /* ── File input change ── */
  const onFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.files;
    if (!raw?.length) return;
    
    const isFolder = e.target.id === 'folder-input';
    let filesArray = Array.from(raw);
    
    if (isFolder && filterType) {
      const matchedCount = filesArray.filter(f => isFileMatch(f, filterType)).length;
      const hasUnmatchedFiles = matchedCount < filesArray.length;

      if (hasUnmatchedFiles) {
        setPendingFilterFiles(filesArray);
        setFilterModalOpen(true);
        e.target.value = '';
        return;
      }
    }
    
    if (filesArray.length === 0) {
      e.target.value = '';
      return;
    }
    
    const source = isFolder ? 'device' : 'device';
    await addFiles(filesArray, source);
    e.target.value = '';
  }, [addFiles, filterType]);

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

  /* ── Drag handlers ── */
  const onDragEnter = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const onDragLeave = (e: React.DragEvent) => {
    if (!dropzoneRef.current?.contains(e.relatedTarget as Node)) setIsDragging(false);
  };
  const onDragOver  = (e: React.DragEvent) => e.preventDefault();
  const onDrop      = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const transferred = e.dataTransfer.files;
    if (transferred.length) {
      await addFiles(Array.from(transferred), 'drag');
    }
  }, [addFiles]);

  /* ── Close dropdown on outside click ── */
  const sourceWrapRef = useRef<HTMLDivElement>(null);
  const onSourceBlur  = (e: React.FocusEvent) => {
    if (!sourceWrapRef.current?.contains(e.relatedTarget as Node)) {
      setSourceOpen(false);
    }
  };

  const hasFiles = files.length > 0;
  const totalSize = files.reduce((s, f) => s + f.size, 0);

  return (
    <>
      <section
        id="compressor-workspace"
        className="workspace-section"
        aria-labelledby="workspace-title"
      >
        <div className="container">
          <div className="workspace-card">
            {/* ── Card Header ── */}
            <div className="workspace-card__header">
              <div className="workspace-card__header-left">
                <h2 id="workspace-title" className="workspace-card__title">
                  Compression Workspace
                </h2>
                <p className="workspace-card__subtitle">
                  Advanced multi-format compression with control over size, quality and output.
                </p>
              </div>

              {/* Privacy badge */}
              <div className="workspace-card__header-right hide-mobile" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.875rem', color: '#16A34A', fontWeight: 500 }}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path d="M7 1.5L2 4v4.5c0 2.5 2 4.5 5 5.5 3-1 5-3 5-5.5V4L7 1.5z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round"/>
                  <path d="M5 7.5l1.5 1.5 2.5-2.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Privacy-first processing
              </div>
            </div>

            {/* ── Workflow Views ── */}
            {workflowState === 'processing' && (
              <ProcessingScreen
                currentFileIndex={Math.max(1, Math.floor(files.length / 2))} // Mock
                totalFiles={files.length}
                currentFileName={files[0]?.file.name || 'document.pdf'}
                status="Compressing"
              />
            )}

            {workflowState === 'completed' && (
              <ResultScreen
                originalBytes={totalSize}
                compressedBytes={Math.floor(totalSize * 0.4)}
                filesProcessed={files.length}
                processingSeconds={3.14}
                onDownload={() => {
                  // Mock a file download since the backend isn't connected yet
                  const blob = new Blob(['This is a mock compressed file output generated for the demo frontend.'], { type: 'text/plain' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'compressed-files.zip';
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                }}
                onRestart={handleRestart}
                onDelete={async () => {
                  // Mock the delete call
                  await new Promise(resolve => setTimeout(resolve, 500));
                  alert('Files deleted securely from server.');
                  handleRestart();
                }}
              />
            )}

            {workflowState === 'upload' && (
              <>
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
                      onSelectFolder={() => folderInputRef.current?.click()}
                      sourceOpen={sourceOpen}
                      setSourceOpen={setSourceOpen}
                      onSourceSelect={handleSourceSelect}
                      sourceWrapRef={sourceWrapRef}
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
                    onCompress={handleCompress}
                    isCompressing={false}
                  />
                )}
              </>
            )}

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
              Files are processed temporarily and automatically removed according to the platform's cleanup policy.
            </div>
          </div>
        </div>
      </section>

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
   Source Dropdown Menu
───────────────────────────────────────────── */
function SourceDropdownMenu({
  options,
  onSelect,
}: {
  options: SourceOption[];
  onSelect: (v: SourceValue) => void;
}) {
  return (
    <div className="source-dropdown" role="listbox" aria-label="File source">
      {options.map((opt) => (
        <button
          key={opt.value}
          className={`source-dropdown__item ${opt.note ? 'source-dropdown__item--has-note' : ''}`}
          role="option"
          aria-selected={false}
          type="button"
          onClick={() => onSelect(opt.value)}
        >
          <span className="source-dropdown__icon">{opt.icon}</span>
          <span className="source-dropdown__label">{opt.label}</span>
          {opt.note && (
            <span className="source-dropdown__note">{opt.note}</span>
          )}
        </button>
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────
   Dropzone Empty State
───────────────────────────────────────────── */
function DropzoneEmpty({
  isDragging,
  onSelectFiles,
  onSelectFolder,
  sourceOpen,
  setSourceOpen,
  onSourceSelect,
  sourceWrapRef,
}: {
  isDragging:     boolean;
  onSelectFiles:  () => void;
  onSelectFolder: () => void;
  sourceOpen:     boolean;
  setSourceOpen:  (v: boolean | ((prev: boolean) => boolean)) => void;
  onSourceSelect: (v: SourceValue) => void;
  sourceWrapRef:  React.RefObject<HTMLDivElement>;
}) {
  return (
    <div className="dropzone-empty" onClick={onSelectFiles} style={{ cursor: 'default' }}>
      <div className={`dropzone-empty__icon-wrap ${isDragging ? 'dropzone-empty__icon-wrap--active' : ''}`}>
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="14" fill={isDragging ? '#EEF0FF' : '#F4F5F7'} />
          <path
            d="M16 21V11M11 16l5-5 5 5"
            stroke={isDragging ? '#6366F1' : '#9297A1'}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <h3 className="dropzone-empty__primary" style={{ fontSize: '1.5rem', fontWeight: 600, color: '#15171C', marginTop: '1.25rem', marginBottom: '0.5rem' }}>
        {isDragging ? 'Release to add files' : 'Drop files or folders here'}
      </h3>
      <p className="dropzone-empty__secondary" style={{ color: '#6F737C', fontSize: '1rem', marginBottom: '2rem' }}>
        Upload individual files, multiple files or an entire folder.
      </p>

      <div className="dropzone-empty__actions" onClick={(e) => e.stopPropagation()} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
        <button
          className="btn btn-primary btn-pill"
          onClick={onSelectFiles}
          id="dropzone-select-files"
          type="button"
        >
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
            <path d="M6.5 1v8M3.5 6l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Select Files
        </button>
        <button
          className="btn btn-secondary btn-pill"
          onClick={onSelectFolder}
          id="dropzone-select-folder"
          type="button"
        >
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
            <path d="M1 2.5C1 2.22 1.22 2 1.5 2H4.5L6 3.5H11.5C11.78 3.5 12 3.72 12 4V10.5C12 10.78 11.78 11 11.5 11H1.5C1.22 11 1 10.78 1 10.5V2.5Z" stroke="currentColor" strokeWidth="1.25"/>
          </svg>
          Select Folder
        </button>
        </div>


      </div>

      <p className="dropzone-empty__note" style={{ marginTop: '2rem', fontSize: '0.875rem', color: '#9297A1', letterSpacing: '0.01em' }}>
        Images &middot; Video &middot; Audio &middot; PDF &middot; Documents &middot; Archives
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
