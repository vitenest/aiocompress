import { useState } from 'react';
import type { QueuedFile } from '../upload/types';
import './settings.css';

interface CompressionSettingsProps {
  files: QueuedFile[];
  onCompress: () => void;
  isCompressing?: boolean;
}

export function CompressionSettings({ files, onCompress, isCompressing }: CompressionSettingsProps) {
  const hasVideo = files.some(f => f.category === 'VIDEO');
  const hasImage = files.some(f => f.category === 'IMAGE');
  const isMultiple = files.length > 1;

  const [level, setLevel] = useState('Balanced');
  const [method, setMethod] = useState('Smart Compression');
  const [targetPercentage, setTargetPercentage] = useState<number>(60);
  const [targetMb, setTargetMb] = useState<string>('25');
  const [targetQuality, setTargetQuality] = useState<number>(80);
  const [targetResolution, setTargetResolution] = useState('Original');
  const [targetBitrate, setTargetBitrate] = useState('Auto');
  const [outputFormat, setOutputFormat] = useState('Keep original format');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [compatCheck, setCompatCheck] = useState(false);

  // Subtitles
  const [subAction, setSubAction] = useState('None');
  const [subFormat, setSubFormat] = useState('SRT');
  const [subMode, setSubMode] = useState('Soft');

  // Advanced
  const [metaSetting, setMetaSetting] = useState('Remove metadata');
  const [timeSetting, setTimeSetting] = useState('Keep timestamps');
  const [dupSetting, setDupSetting] = useState('Rename duplicates');

  const totalSize = files.reduce((s, f) => s + f.size, 0);
  const totalSizeStr = formatBytes(totalSize);

  // Methods list changes based on media
  const methods = hasVideo
    ? ['Smart Compression', 'Target file size (%)', 'Target file size (MB)', 'Target video quality', 'Target resolution', 'Target maximum bitrate']
    : ['Smart Compression', 'Maximum Compression', 'Lossless where supported', 'Target file size (%)', 'Target file size (MB)', 'Target quality'];

  // Formats
  let formats = ['Keep original format'];
  if (isMultiple) {
    formats = ['ZIP', '7Z', 'TAR', 'TAR.GZ'];
  } else if (hasImage && !hasVideo) {
    formats = ['Keep original format', 'JPG', 'PNG', 'WebP', 'AVIF'];
  } else if (hasVideo) {
    formats = ['Keep original format', 'MP4', 'WebM', 'MOV'];
  }

  return (
    <div className="settings-panel">
      <div className="settings-panel__header">
        <h3 className="settings-panel__title">Compression Settings</h3>
      </div>

      <div className="settings-grid">
        {/* COMPRESSION LEVEL */}
        <div className="settings-group">
          <label className="settings-label">Compression Level</label>
          <div className="settings-control">
            <select className="input" value={level} onChange={e => setLevel(e.target.value)}>
              <option value="Fastest">Fastest</option>
              <option value="Fast">Fast</option>
              <option value="Balanced">Balanced</option>
              <option value="High Compression">High Compression</option>
              <option value="Maximum Compression">Maximum Compression</option>
            </select>
            <p className="settings-help">
              {level === 'Fastest' && 'Prioritizes processing speed.'}
              {level === 'Fast' && 'Good balance with faster processing.'}
              {level === 'Balanced' && 'Recommended for most files.'}
              {level === 'High Compression' && 'Smaller output with additional processing.'}
              {level === 'Maximum Compression' && 'Prioritizes the smallest practical output.'}
            </p>
          </div>
        </div>

        {/* COMPRESSION METHOD */}
        <div className="settings-group">
          <label className="settings-label">Compression Method</label>
          <div className="settings-control">
            <select className="input" value={method} onChange={e => setMethod(e.target.value)}>
              {methods.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
        </div>

        {/* METHOD DEPENDENT CONTROLS */}
        {method === 'Target file size (%)' && (
          <div className="settings-group settings-group--sub">
            <label className="settings-label">Target File Size (%)</label>
            <div className="settings-control">
              <div className="range-wrap">
                <input type="range" className="range-input" min="10" max="100" value={targetPercentage} onChange={e => setTargetPercentage(Number(e.target.value))} />
                <span className="range-val">{targetPercentage}%</span>
              </div>
              <p className="settings-help">Set the desired output size relative to the original. A 100 MB file at 25% targets approximately 25 MB.</p>
            </div>
          </div>
        )}

        {method === 'Target file size (MB)' && (
          <div className="settings-group settings-group--sub">
            <label className="settings-label">Target Size (MB)</label>
            <div className="settings-control">
              <input type="number" className="input" min="1" placeholder="25" value={targetMb} onChange={e => setTargetMb(e.target.value)} />
              <p className="settings-help">The engine will optimize the file toward this size while preserving as much quality as possible.</p>
            </div>
          </div>
        )}

        {(method === 'Target video quality' || method === 'Target quality') && (
          <div className="settings-group settings-group--sub">
            <label className="settings-label">Target Quality</label>
            <div className="settings-control">
              <div className="range-wrap">
                <input type="range" className="range-input" min="1" max="100" value={targetQuality} onChange={e => setTargetQuality(Number(e.target.value))} />
                <span className="range-val">{targetQuality}</span>
              </div>
              <div className="settings-help range-labels">
                <span>Lower size</span>
                <span>Higher quality</span>
              </div>
            </div>
          </div>
        )}

        {method === 'Target resolution' && (
          <div className="settings-group settings-group--sub">
            <label className="settings-label">Resolution</label>
            <div className="settings-control">
              <select className="input" value={targetResolution} onChange={e => setTargetResolution(e.target.value)}>
                <option value="Original">Original</option>
                <option value="2160p">2160p</option>
                <option value="1440p">1440p</option>
                <option value="1080p">1080p</option>
                <option value="720p">720p</option>
                <option value="480p">480p</option>
                <option value="360p">360p</option>
                <option value="Custom">Custom</option>
              </select>
              {targetResolution !== 'Original' && (
                <p className="settings-help">The source video is already below this resolution. Original resolution will be retained.</p>
              )}
            </div>
          </div>
        )}

        {method === 'Target maximum bitrate' && (
          <div className="settings-group settings-group--sub">
            <label className="settings-label">Bitrate</label>
            <div className="settings-control">
              <select className="input" value={targetBitrate} onChange={e => setTargetBitrate(e.target.value)}>
                <option value="Auto">Auto</option>
                <option value="500 kbps">500 kbps</option>
                <option value="1 Mbps">1 Mbps</option>
                <option value="2 Mbps">2 Mbps</option>
                <option value="4 Mbps">4 Mbps</option>
                <option value="6 Mbps">6 Mbps</option>
                <option value="8 Mbps">8 Mbps</option>
                <option value="10 Mbps">10 Mbps</option>
                <option value="Custom">Custom</option>
              </select>
              <p className="settings-help">Lower bitrate generally reduces file size but may reduce visual quality.</p>
            </div>
          </div>
        )}

        {/* OUTPUT FORMAT */}
        <div className="settings-group">
          <label className="settings-label">Output Format</label>
          <div className="settings-control">
            <select className="input" value={outputFormat} onChange={e => setOutputFormat(e.target.value)}>
              {formats.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
        </div>
        
        {/* VIDEO SUBTITLES */}
        {hasVideo && (
          <div className="settings-group">
            <label className="settings-label">Subtitle Settings</label>
            <div className="settings-control">
              <select className="input mb-2" value={subAction} onChange={e => setSubAction(e.target.value)}>
                <option value="None">None</option>
                <option value="Upload">Upload</option>
                <option value="Copy from Original">Copy from Original</option>
              </select>
              {subAction !== 'None' && (
                <div className="sub-options">
                  <select className="input" value={subFormat} onChange={e => setSubFormat(e.target.value)}>
                    <option value="SRT">SRT</option>
                    <option value="ASS">ASS</option>
                    <option value="SSA">SSA</option>
                    <option value="VTT">VTT</option>
                  </select>
                  <select className="input" value={subMode} onChange={e => setSubMode(e.target.value)}>
                    <option value="Soft">Soft (Selectable track)</option>
                    <option value="Hard">Hard (Burned into video)</option>
                  </select>
                </div>
              )}
            </div>
          </div>
        )}

        {/* OLD DEVICE COMPAT */}
        <div className="settings-group">
          <label className="settings-label"></label>
          <div className="settings-control">
            <label className="checkbox-label">
              <input type="checkbox" checked={compatCheck} onChange={e => setCompatCheck(e.target.checked)} />
              <span>Improve compatibility with older devices</span>
            </label>
            <p className="settings-help mt-1">Uses more conservative encoding settings that are more likely to work on older phones, TVs and media players.</p>
          </div>
        </div>

        {/* ADVANCED */}
        <div className="settings-advanced">
          <button type="button" className="settings-advanced__trigger" onClick={() => setAdvancedOpen(!advancedOpen)}>
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true" style={{ transform: advancedOpen ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }}>
              <path d="M3 1.5l3.5 3.5-3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Advanced Settings
          </button>
          
          {advancedOpen && (
            <div className="settings-advanced__content">
              <div className="settings-group">
                <label className="settings-label">Metadata</label>
                <div className="settings-control">
                  <select className="input" value={metaSetting} onChange={e => setMetaSetting(e.target.value)}>
                    <option value="Remove metadata">Remove metadata (Safe)</option>
                    <option value="Preserve metadata">Preserve metadata</option>
                  </select>
                </div>
              </div>
              <div className="settings-group">
                <label className="settings-label">Timestamps</label>
                <div className="settings-control">
                  <select className="input" value={timeSetting} onChange={e => setTimeSetting(e.target.value)}>
                    <option value="Keep timestamps">Keep timestamps (Safe)</option>
                    <option value="Remove timestamps">Remove timestamps</option>
                  </select>
                </div>
              </div>
              <div className="settings-group">
                <label className="settings-label">Duplicates</label>
                <div className="settings-control">
                  <select className="input" value={dupSetting} onChange={e => setDupSetting(e.target.value)}>
                    <option value="Rename duplicates">Rename duplicates (Safe)</option>
                    <option value="Overwrite duplicate names">Overwrite duplicate names</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* COMPRESS BUTTON */}
      <div className="settings-cta">
        <div className="settings-cta__info">
          <span className="settings-cta__stat">
            Files: <strong>{files.length}</strong>
          </span>
          <span className="settings-cta__sep" aria-hidden="true">·</span>
          <span className="settings-cta__stat">
            Original: <strong>{totalSizeStr}</strong>
          </span>
          {method === 'Target file size (MB)' && targetMb && (
            <>
              <span className="settings-cta__sep" aria-hidden="true">·</span>
              <span className="settings-cta__stat">
                Target: <strong>{targetMb} MB</strong>
              </span>
            </>
          )}
        </div>
        
        <button
          className="btn btn-primary btn-lg settings-cta__btn"
          type="button"
          onClick={onCompress}
          disabled={isCompressing}
        >
          {isCompressing ? (
            <><span className="spinner" /> Compressing...</>
          ) : (
            <>
              <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
                <path d="M7.5 1v9M4.5 7l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M1.5 12h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              Compress Files
            </>
          )}
        </button>
      </div>
    </div>
  );
}

function formatBytes(bytes: number) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
