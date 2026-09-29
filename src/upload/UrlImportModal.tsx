/* ============================================================
   Upload System — URL Import Modal
   ============================================================ */

import { useState, useRef } from 'react';
import type React from 'react';
import { Modal } from '../components/ui';
import { validateImportUrl } from './utils';
import type { FileSource } from './types';

interface UrlImportModalProps {
  open: boolean;
  onClose: () => void;
  onAddFiles: (files: File[], source: FileSource) => Promise<void>;
}

type ImportStatus = 'idle' | 'fetching' | 'success' | 'error';

const MAX_DOWNLOAD_BYTES = 500 * 1024 * 1024; // 500 MB
const FETCH_TIMEOUT_MS   = 30_000;            // 30 s

export function UrlImportModal({ open, onClose, onAddFiles }: UrlImportModalProps) {
  const [urlValue, setUrlValue]       = useState('');
  const [status, setStatus]           = useState<ImportStatus>('idle');
  const [errorMsg, setErrorMsg]       = useState('');
  const [fetchedName, setFetchedName] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  function reset() {
    setUrlValue('');
    setStatus('idle');
    setErrorMsg('');
    setFetchedName('');
  }

  function handleClose() {
    abortRef.current?.abort();
    reset();
    onClose();
  }

  async function handleFetch() {
    const trimmed = urlValue.trim();
    if (!trimmed) return;

    // Security check
    const security = validateImportUrl(trimmed);
    if (!security.ok) {
      setStatus('error');
      setErrorMsg(security.reason ?? 'This URL is not allowed.');
      return;
    }

    setStatus('fetching');
    setErrorMsg('');

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const response = await fetch(trimmed, {
        signal:   controller.signal,
        redirect: 'follow',
      });

      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`Server responded with ${response.status} ${response.statusText}.`);
      }

      // Final URL security check after redirects
      const finalUrl = response.url;
      if (finalUrl !== trimmed) {
        const reSecurity = validateImportUrl(finalUrl);
        if (!reSecurity.ok) {
          throw new Error(`Redirect destination is not allowed: ${reSecurity.reason}`);
        }
      }

      // Content-Length guard
      const contentLength = response.headers.get('Content-Length');
      if (contentLength) {
        const bytes = parseInt(contentLength, 10);
        if (!isNaN(bytes) && bytes > MAX_DOWNLOAD_BYTES) {
          throw new Error(`File is too large. Maximum allowed size via URL is 500 MB.`);
        }
      }

      // Content-Type check
      const contentType = response.headers.get('Content-Type') ?? '';
      if (contentType.startsWith('text/html')) {
        throw new Error(
          'This URL returned an HTML page, not a file. Only direct file URLs are supported.'
        );
      }

      // Read response with size guard
      const reader  = response.body?.getReader();
      if (!reader) throw new Error('Could not read response body.');

      const chunks: Uint8Array[] = [];
      let received = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          received += value.byteLength;
          if (received > MAX_DOWNLOAD_BYTES) {
            reader.cancel();
            throw new Error(`File exceeds the 500 MB URL import limit.`);
          }
          chunks.push(value);
        }
      }

      // Build File object — convert chunks via ArrayBuffer to satisfy strict BlobPart typing
      const blob  = new Blob(
        chunks.map((c) => c.buffer as ArrayBuffer),
        { type: contentType || 'application/octet-stream' }
      );
      const fname = extractFilename(trimmed, response.headers.get('Content-Disposition'));
      const file  = new File([blob], fname, { type: blob.type });

      // Attach source URL as custom property
      Object.defineProperty(file, '_sourceUrl', { value: trimmed, writable: false });

      setFetchedName(fname);
      setStatus('success');

      await onAddFiles([file], 'url');

      // Auto-close after short delay
      setTimeout(() => {
        reset();
        onClose();
      }, 1200);

    } catch (err: unknown) {
      clearTimeout(timeout);
      if (err instanceof Error && err.name === 'AbortError') {
        setStatus('error');
        setErrorMsg('Request timed out. Please check the URL and try again.');
      } else {
        setStatus('error');
        setErrorMsg(err instanceof Error ? err.message : 'Failed to fetch the file.');
      }
    }
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') void handleFetch();
  };

  return (
    <Modal open={open} onClose={handleClose} title="Import from URL" id="url-import-modal">
      <div className="url-modal">
        <p className="url-modal__hint">
          Paste a direct link to a file. Only HTTP and HTTPS URLs to public files are supported.
        </p>

        <div className="url-modal__field">
          <label htmlFor="url-import-input" className="url-modal__label">
            File URL
          </label>
          <div className="url-modal__input-row">
            <input
              id="url-import-input"
              type="url"
              className={`input url-modal__input ${status === 'error' ? 'input--error' : ''}`}
              placeholder="https://example.com/file.zip"
              value={urlValue}
              onChange={(e) => {
                setUrlValue(e.target.value);
                if (status === 'error') setStatus('idle');
              }}
              onKeyDown={onKeyDown}
              disabled={status === 'fetching'}
              autoFocus
              aria-describedby={status === 'error' ? 'url-modal-error' : 'url-modal-note'}
              aria-invalid={status === 'error'}
            />
          </div>
        </div>

        {/* Security note */}
        <p id="url-modal-note" className="url-modal__note">
          Only direct file URLs are supported. Localhost and private IP addresses are blocked.
        </p>

        {/* Error */}
        {status === 'error' && (
          <div id="url-modal-error" className="url-modal__error" role="alert">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.25"/>
              <path d="M7 4.5v3" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
              <circle cx="7" cy="9.5" r="0.75" fill="currentColor"/>
            </svg>
            {errorMsg}
          </div>
        )}

        {/* Success */}
        {status === 'success' && (
          <div className="url-modal__success" role="status">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M2.5 7.5l3 3 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            {fetchedName} added to queue.
          </div>
        )}

        {/* Actions */}
        <div className="url-modal__actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleClose}
            disabled={status === 'fetching'}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void handleFetch()}
            disabled={!urlValue.trim() || status === 'fetching' || status === 'success'}
            id="url-modal-fetch-btn"
          >
            {status === 'fetching' ? (
              <>
                <span className="spinner" aria-hidden="true" style={{ width: 13, height: 13 }} />
                Fetching…
              </>
            ) : (
              'Fetch File'
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* ─────────────────────────────────────────────
   Helper: extract filename from URL / Content-Disposition
───────────────────────────────────────────── */
function extractFilename(url: string, contentDisposition: string | null): string {
  // 1. Try Content-Disposition header
  if (contentDisposition) {
    const filenameMatch = /filename\*?=(?:UTF-8'')?([^;"\r\n]+)/i.exec(contentDisposition);
    if (filenameMatch?.[1]) {
      const decoded = filenameMatch[1].replace(/['"]/g, '').trim();
      if (decoded) return decodeURIComponent(decoded);
    }
  }

  // 2. Extract from URL path
  try {
    const pathname = new URL(url).pathname;
    const parts    = pathname.split('/').filter(Boolean);
    const last     = parts[parts.length - 1];
    if (last && last.includes('.')) return decodeURIComponent(last);
  } catch {
    // ignore
  }

  return 'downloaded-file';
}
