/* ============================================================
   Upload System — Folder Structure Panel
   Shows when at least one queued file came from a folder.
   Lets the user choose Preserve / Flatten with a live preview.
   ============================================================ */


import type { QueuedFile, FolderMode } from './types';

interface FolderStructurePanelProps {
  files: QueuedFile[];
  mode: FolderMode;
  onChange: (mode: FolderMode) => void;
}

export function FolderStructurePanel({ files, mode, onChange }: FolderStructurePanelProps) {
  return (
    <div className="folder-panel">
      <div className="folder-panel__header">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
          <path
            d="M1 3C1 2.44772 1.44772 2 2 2H5L6.5 3.5H12C12.5523 3.5 13 3.94772 13 4.5V11C13 11.5523 12.5523 12 12 12H2C1.44772 12 1 11.5523 1 11V3Z"
            stroke="currentColor"
            strokeWidth="1.25"
          />
        </svg>
        Folder Structure
      </div>

      <div className="folder-panel__options" role="radiogroup" aria-label="Folder structure output mode">
        <label
          className={`folder-option ${mode === 'preserve' ? 'folder-option--active' : ''}`}
        >
          <input
            type="radio"
            name="folder-mode"
            value="preserve"
            checked={mode === 'preserve'}
            onChange={() => onChange('preserve')}
            className="sr-only"
          />
          <span className="folder-option__dot" aria-hidden="true" />
          <div className="folder-option__body">
            <span className="folder-option__title">Preserve original structure</span>
            <span className="folder-option__desc">
              Maintain folder hierarchy in the output archive.
            </span>
          </div>
        </label>

        <label
          className={`folder-option ${mode === 'flatten' ? 'folder-option--active' : ''}`}
        >
          <input
            type="radio"
            name="folder-mode"
            value="flatten"
            checked={mode === 'flatten'}
            onChange={() => onChange('flatten')}
            className="sr-only"
          />
          <span className="folder-option__dot" aria-hidden="true" />
          <div className="folder-option__body">
            <span className="folder-option__title">Flatten into one folder</span>
            <span className="folder-option__desc">
              All files at the top level. Duplicate names resolved automatically.
            </span>
          </div>
        </label>
      </div>

      {/* Preview */}
      <FolderPreview files={files} mode={mode} />
    </div>
  );
}

/* ─────────────────────────────────────────────
   Tree preview
───────────────────────────────────────────── */

interface TreeNode {
  name:     string;
  isDir:    boolean;
  children: Map<string, TreeNode>;
}

function buildTree(paths: string[]): TreeNode {
  const root: TreeNode = { name: 'root', isDir: true, children: new Map() };

  for (const path of paths) {
    const parts = path.split('/').filter(Boolean);
    let node = root;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (!node.children.has(part)) {
        node.children.set(part, {
          name:     part,
          isDir:    i < parts.length - 1,
          children: new Map(),
        });
      }
      node = node.children.get(part)!;
    }
  }

  return root;
}

function flattenTree(paths: string[]): string[] {
  // Extract filenames, resolving duplicates
  const usedNames = new Set<string>();
  const result:    string[] = [];

  for (const path of paths) {
    const parts = path.split('/').filter(Boolean);
    const fname = parts[parts.length - 1] ?? path;

    if (!usedNames.has(fname)) {
      usedNames.add(fname);
      result.push(fname);
    } else {
      // resolve collision
      const dot   = fname.lastIndexOf('.');
      const base  = dot !== -1 ? fname.slice(0, dot) : fname;
      const ext   = dot !== -1 ? fname.slice(dot)    : '';
      let counter = 1;
      while (true) {
        const cand = `${base} (${counter})${ext}`;
        if (!usedNames.has(cand)) {
          usedNames.add(cand);
          result.push(cand);
          break;
        }
        counter++;
      }
    }
  }

  return result;
}

const MAX_PREVIEW_LINES = 12;

function FolderPreview({ files, mode }: { files: QueuedFile[]; mode: FolderMode }) {
  const paths = files.map((f) => f.relativePath);

  if (mode === 'flatten') {
    const flatNames = flattenTree(paths);
    const shown     = flatNames.slice(0, MAX_PREVIEW_LINES);
    const overflow  = flatNames.length - shown.length;

    return (
      <div className="folder-preview">
        <p className="folder-preview__label">Preview</p>
        <div className="folder-preview__tree" aria-label="Flattened folder structure preview">
          <div className="folder-preview__root">
            <TreeIcon isDir />
            <span>Compressed Files</span>
          </div>
          {shown.map((name) => (
            <div key={name} className="folder-preview__leaf">
              <span className="folder-preview__indent" aria-hidden="true">├──</span>
              <TreeIcon isDir={false} />
              <span>{name}</span>
            </div>
          ))}
          {overflow > 0 && (
            <div className="folder-preview__more">
              +{overflow} more file{overflow !== 1 ? 's' : ''}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Preserve mode — render tree
  const tree = buildTree(paths);
  return (
    <div className="folder-preview">
      <p className="folder-preview__label">Preview</p>
      <div className="folder-preview__tree" aria-label="Folder structure preview">
        {TreeNodeView({ node: tree, depth: 0, shownCount: 0 }).view}
      </div>
    </div>
  );
}

function TreeNodeView({
  node,
  depth,
  shownCount,
}: {
  node:  TreeNode;
  depth: number;
  shownCount: number;
}): { view: React.ReactNode; newCount: number } {
  if (shownCount >= MAX_PREVIEW_LINES) return { view: null, newCount: shownCount };

  let currentCount = shownCount;
  let selfView: React.ReactNode = null;

  if (depth > 0) {
    selfView = (
      <div
        key={`node-${node.name}-${depth}`}
        className={`folder-preview__node ${node.isDir ? 'folder-preview__node--dir' : 'folder-preview__node--file'}`}
        style={{ paddingLeft: `${(depth - 1) * 16 + 4}px` }}
      >
        <span className="folder-preview__connector" aria-hidden="true">
          {depth > 1 ? '├──' : ''}
        </span>
        <TreeIcon isDir={node.isDir} />
        <span>{node.name}</span>
      </div>
    );
    currentCount += 1;
  }

  const childViews: React.ReactNode[] = [];
  if (currentCount < MAX_PREVIEW_LINES) {
    const children = Array.from(node.children.values());
    for (const child of children) {
      if (currentCount >= MAX_PREVIEW_LINES) break;
      const result = TreeNodeView({ node: child, depth: depth + 1, shownCount: currentCount });
      if (result.view) childViews.push(result.view);
      currentCount = result.newCount;
    }
  }

  return {
    view: (
      <>
        {selfView}
        {childViews}
      </>
    ),
    newCount: currentCount,
  };
}

function TreeIcon({ isDir }: { isDir: boolean }) {
  if (isDir) {
    return (
      <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
        <path
          d="M1 2.5C1 2.22386 1.22386 2 1.5 2H4.5L5.5 3H11.5C11.7761 3 12 3.22386 12 3.5V10.5C12 10.7761 11.7761 11 11.5 11H1.5C1.22386 11 1 10.7761 1 10.5V2.5Z"
          fill="#D97706"
          fillOpacity="0.2"
          stroke="#D97706"
          strokeWidth="1"
        />
      </svg>
    );
  }
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path
        d="M2 1.5C2 1.22386 2.22386 1 2.5 1H7.5L10 3.5V10.5C10 10.7761 9.77614 11 9.5 11H2.5C2.22386 11 2 10.7761 2 10.5V1.5Z"
        fill="#6B7280"
        fillOpacity="0.15"
        stroke="#9297A1"
        strokeWidth="1"
      />
      <path d="M7.5 1V3.5H10" stroke="#9297A1" strokeWidth="1" strokeLinejoin="round"/>
    </svg>
  );
}
