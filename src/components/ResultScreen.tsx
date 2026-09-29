
import { formatBytes } from '../upload/utils';
import { AdSlot } from './AdSlot';

interface ResultScreenProps {
  originalBytes: number;
  compressedBytes: number;
  filesProcessed: number;
  processingSeconds: number;
  onDownload: () => void;
  onRestart: () => void;
  onDelete: () => void;
}

export function ResultScreen({ originalBytes, compressedBytes, filesProcessed, processingSeconds, onDownload, onRestart, onDelete }: ResultScreenProps) {
  const savedBytes = originalBytes - compressedBytes;
  const reduction = Math.max(0, (savedBytes / originalBytes) * 100).toFixed(1);

  return (
    <div className="result-screen" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
      
      <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'center' }}>
        <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        </div>
      </div>
      
      <h2 className="h2" style={{ marginBottom: '2rem' }}>Compression Complete</h2>

      <div className="result-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', maxWidth: '700px', margin: '0 auto 3rem', textAlign: 'left' }}>
        <div style={{ background: 'var(--color-section-bg)', padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
          <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-sec)', marginBottom: '0.25rem' }}>Original Size</div>
          <div style={{ fontSize: 'var(--text-xl)', fontWeight: 700 }}>{formatBytes(originalBytes)}</div>
        </div>
        
        <div style={{ background: 'var(--color-section-bg)', padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
          <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-sec)', marginBottom: '0.25rem' }}>Compressed Size</div>
          <div style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--color-accent)' }}>{formatBytes(compressedBytes)}</div>
        </div>

        <div style={{ background: '#10b9811a', padding: '1.5rem', borderRadius: 'var(--radius-md)', border: '1px solid #10b9814d' }}>
          <div style={{ fontSize: 'var(--text-sm)', color: '#047857', marginBottom: '0.25rem' }}>Saved Space</div>
          <div style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: '#10b981' }}>{formatBytes(savedBytes)}</div>
        </div>

        <div style={{ background: 'var(--color-section-bg)', padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
          <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-sec)', marginBottom: '0.25rem' }}>Reduction</div>
          <div style={{ fontSize: 'var(--text-xl)', fontWeight: 700 }}>{reduction}%</div>
        </div>
      </div>

      {/* DOWNLOAD BUTTON */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '2rem' }}>
        <button className="btn btn-primary btn-lg" onClick={onDownload} style={{ paddingLeft: '3rem', paddingRight: '3rem', fontSize: '1.1rem' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '0.75rem' }}>
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          {filesProcessed > 1 ? 'Download ZIP' : 'Download Compressed Files'}
        </button>
      </div>

      {/* RESULT AD */}
      <div style={{ display: 'flex', justifyContent: 'center', width: '100%', marginBottom: '2rem' }}>
        <AdSlot placement="result" desktop={true} mobile={true} minHeight={250} maxWidth={300} enabled={true} />
      </div>

      {/* COMPRESS ANOTHER */}
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: '2rem', marginBottom: '3rem' }}>
        <button className="btn btn-secondary btn-lg" onClick={onRestart}>
          Compress Another File
        </button>
      </div>

      <hr style={{ border: 'none', borderTop: '1px solid var(--color-border)', marginBottom: '3rem' }} />

      {/* VITENEST SECTION */}
      <div className="vitenest-section" style={{ background: 'var(--color-section-bg)', padding: '2rem', borderRadius: 'var(--radius-lg)', textAlign: 'center', maxWidth: '600px', margin: '0 auto 3rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>More Free Tools from ViteNest</h3>
        <p style={{ color: 'var(--color-text-sec)', marginBottom: '1.5rem' }}>
          AIOCompress is part of the ViteNest ecosystem. Explore more practical tools designed for everyday digital work.
        </p>
        <a href="https://vitenest.com/products" target="_blank" rel="noopener noreferrer" className="btn btn-primary" style={{ background: '#3b82f6', color: '#fff' }}>
          Explore All ViteNest Tools ↗
        </a>
      </div>

      {/* FILE CLEANUP (PRIVACY & SECURITY) */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-sec)' }}>
          Processed {filesProcessed} files in {processingSeconds.toFixed(1)} seconds.<br/>
          <strong>Your files are temporary and automatically removed after processing.</strong><br/>
          Temporary files are automatically removed after the processing/download retention period (24 hours).
        </p>
        <button 
          onClick={onDelete}
          className="btn btn-sm" 
          style={{ background: 'transparent', border: '1px solid var(--color-border)', color: 'var(--color-text-sec)', fontSize: '0.75rem', marginTop: '0.5rem' }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '0.25rem' }}>
            <path d="M3 6h18"></path><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
          Delete Files Now
        </button>
      </div>
    </div>
  );
}
