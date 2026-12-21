
import { formatBytes } from '../upload/utils';
import { AdSlot } from './AdSlot';

interface ResultScreenProps {
  originalBytes: number;
  compressedBytes: number;
  filesProcessed: number;
  processingSeconds: number;
  warnings?: string[];
  onDownload: () => void;
  /** Back to the settings with the same files. */
  onAdjust: () => void;
  onRestart: () => void;
}

export function ResultScreen({ originalBytes, compressedBytes, filesProcessed, processingSeconds, warnings = [], onDownload, onAdjust, onRestart }: ResultScreenProps) {
  const savedBytes = Math.max(0, originalBytes - compressedBytes);
  const percent = originalBytes > 0 ? Math.floor((savedBytes / originalBytes) * 100) : 0;
  const smaller = percent >= 1;
  const notes = smaller ? warnings : ['Your file is already about as small as it gets with this choice. Try “Smallest size”, or save it in another format.', ...warnings];

  return (
    <div className="result-screen" style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
      <h2 className="h2" style={{ marginBottom: '0.75rem' }}>{smaller ? `${percent}% smaller` : 'No space saved'}</h2>
      <p className="result-sizes">
        {formatBytes(originalBytes)} <span aria-label="to">→</span> <strong>{formatBytes(compressedBytes)}</strong>
      </p>

      {notes.length > 0 && (
        <ul role="status" style={{ listStyle: 'none', padding: 0, maxWidth: '700px', margin: '0 auto 2rem', fontSize: 'var(--text-sm)', color: 'var(--color-text-sec)' }}>
          {notes.map((note, i) => <li key={i} style={{ marginBottom: '0.25rem' }}>{note}</li>)}
        </ul>
      )}

      {/* DOWNLOAD BUTTON */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
        <button className="btn btn-primary btn-lg" onClick={onDownload} style={{ paddingLeft: '3rem', paddingRight: '3rem', fontSize: '1.1rem' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '0.75rem' }}>
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          Download
        </button>
      </div>

      <div className="result-links">
        <button type="button" className="btn btn-ghost" onClick={onAdjust}>Change settings</button>
        <button type="button" className="btn btn-ghost" onClick={onRestart}>Compress another file</button>
      </div>

      {/* RESULT AD */}
      <div style={{ display: 'flex', justifyContent: 'center', width: '100%', marginBottom: '2rem' }}>
        <AdSlot placement="result" desktop={true} mobile={true} minHeight={250} maxWidth={300} enabled={true} />
      </div>

      <hr style={{ border: 'none', borderTop: '1px solid var(--color-border)', marginBottom: '3rem' }} />

      {/* VITENEST SECTION */}
      <div className="vitenest-section" style={{ background: 'var(--color-section-bg)', padding: '2rem', borderRadius: 'var(--radius-lg)', textAlign: 'center', maxWidth: '600px', margin: '0 auto 3rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>More Free Tools from ViteNest</h3>
        <p style={{ color: 'var(--color-text-sec)', marginBottom: '1.5rem' }}>
          AIOCompress is part of the ViteNest ecosystem. Explore more practical tools designed for everyday digital work.
        </p>
        <a href="https://vitenest.com/products" target="_blank" rel="noopener noreferrer" className="btn btn-primary">
          Explore All ViteNest Tools ↗
        </a>
      </div>

      <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-sec)' }}>
        Processed {filesProcessed} {filesProcessed === 1 ? 'file' : 'files'} in {processingSeconds.toFixed(1)} seconds.<br/>
        <strong>Your files never left your device.</strong> Download the result before you close this tab.
      </p>
    </div>
  );
}
