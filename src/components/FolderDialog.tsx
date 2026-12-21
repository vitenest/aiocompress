import { useEffect, useRef, useState } from 'react';
import { filesFromDrop } from '../upload/compressJob';
import { formatBytes } from '../upload/utils';

interface FolderDialogProps {
  onClose: () => void;
  /** Opens the browser's own folder window, which always shows the browser's own question too. */
  onBrowse: () => void;
  /** Returns true when the page takes over, so nothing more is asked here. */
  onDropped: (files: File[]) => boolean;
  onAdd: (files: File[]) => void;
}

/** Adds a folder and asks for confirmation inside the website. */
export function FolderDialog({ onClose, onBrowse, onDropped, onAdd }: FolderDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [dropped, setDropped] = useState<{ name: string; files: File[] } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    const name = e.dataTransfer.files[0]?.name ?? '';
    const several = e.dataTransfer.files.length > 1;
    const files = await filesFromDrop(e.dataTransfer);
    if (!files.length) {
      setProblem('There are no files in this folder.');
      return;
    }
    setProblem('');
    if (!onDropped(files)) setDropped({ name: several ? '' : name, files });
  };

  const count = dropped?.files.length ?? 0;
  return (
    <dialog
      ref={dialogRef}
      className="folder-dialog"
      aria-labelledby="folder-dialog-title"
      data-clarity-mask="true"
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      onDragEnter={() => setDragging(true)}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false); }}
      onDrop={(e) => void onDrop(e)}
    >
      <div className="folder-dialog__body">
        {dropped ? (
          <>
            <h3 id="folder-dialog-title">Add {count} {count === 1 ? 'file' : 'files'}?</h3>
            <p>
              {dropped.name && <>From <strong>{dropped.name}</strong>, </>}
              {formatBytes(dropped.files.reduce((sum, f) => sum + f.size, 0))} in total. They stay on your device.
            </p>
            <div className="folder-dialog__actions">
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button type="button" className="btn btn-primary" onClick={() => onAdd(dropped.files)}>Add files</button>
            </div>
          </>
        ) : (
          <>
            <h3 id="folder-dialog-title">Add a folder</h3>
            <div className={`folder-dialog__drop${dragging ? ' folder-dialog__drop--active' : ''}`}>
              <strong>Drag your folder here</strong>
              <span>{problem || 'Nothing is uploaded.'}</span>
            </div>
            <p>
              Or browse for it. Your browser will then ask to “upload” the folder. That is its standard question; your files still stay on your device.
            </p>
            <div className="folder-dialog__actions">
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button type="button" className="btn btn-primary" onClick={onBrowse}>Browse</button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
