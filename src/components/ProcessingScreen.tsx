

interface ProcessingScreenProps {
  currentFileIndex: number;
  totalFiles: number;
  currentFileName: string;
  status: string; // e.g. "Analyzing", "Processing", "Packaging", "Finalizing"
}

export function ProcessingScreen({ currentFileIndex, totalFiles, currentFileName, status }: ProcessingScreenProps) {
  // Simple fake progress based on file index if we don't have exact bytes
  const percentage = Math.round((currentFileIndex / totalFiles) * 100);

  return (
    <div className="processing-screen" style={{ textAlign: 'center', padding: '4rem 1rem' }}>
      <div className="processing-spinner" style={{ marginBottom: '2rem' }}>
        <span className="spinner" style={{ width: '48px', height: '48px', borderWidth: '4px' }} />
      </div>
      
      <h2 className="h2" style={{ marginBottom: '0.5rem' }}>Compressing your files</h2>
      <p className="body-lg" style={{ color: 'var(--color-text-sec)', marginBottom: '2rem' }}>
        Please keep this tab open until processing is complete.
      </p>

      <div className="processing-status" style={{ maxWidth: '400px', margin: '0 auto', textAlign: 'left', background: 'var(--color-section-bg)', padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
          <span style={{ fontWeight: 600 }}>{status}</span>
          <span style={{ fontWeight: 600 }}>{percentage}%</span>
        </div>
        
        <div style={{ width: '100%', height: '8px', background: 'var(--color-border)', borderRadius: '4px', overflow: 'hidden', marginBottom: '1rem' }}>
          <div style={{ width: `${percentage}%`, height: '100%', background: 'var(--color-accent)', transition: 'width 0.3s ease' }} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-sm)', color: 'var(--color-text-sec)' }}>
          <span>Current: <span style={{ color: 'var(--color-text)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', display: 'inline-block', maxWidth: '150px', verticalAlign: 'bottom' }}>{currentFileName}</span></span>
          <span>Files: {currentFileIndex} / {totalFiles}</span>
        </div>
      </div>
    </div>
  );
}
