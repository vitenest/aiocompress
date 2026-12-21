import { useState } from 'react';
import type { QueuedFile } from '../upload/types';
import type { Preset } from '../data/toolPages';
import type { CompressOptions } from '../upload/compressJob';
import './settings.css';

interface CompressionSettingsProps {
  files: QueuedFile[];
  preset?: Preset;
  onCompress: (options: CompressOptions) => void;
  isCompressing?: boolean;
}

const METHOD_NAMES: Record<string, string> = {
  'Smart Compression': 'Level',
  'Lossless where supported': 'No quality loss',
  'Target file size (%)': 'Exact size (%)',
  'Target file size (MB)': 'Exact size (KB or MB)',
  'Target quality': 'Quality',
  'Target video quality': 'Quality',
  'Target resolution': 'Resolution',
  'Target maximum bitrate': 'Bitrate',
};

/** The three choices most people need. All five levels are under "More options". */
const CHOICES = [
  { level: 'Fast', title: 'Best quality', desc: 'Looks the same, saves some space' },
  { level: 'Balanced', title: 'Recommended', desc: 'Good quality, much smaller' },
  { level: 'Maximum Compression', title: 'Smallest size', desc: 'Lower quality, smallest file' },
];

export function CompressionSettings({ files, preset, onCompress, isCompressing }: CompressionSettingsProps) {
  const hasVideo = files.some(f => f.category === 'VIDEO');
  const hasImage = files.some(f => f.category === 'IMAGE');
  const isMultiple = files.length > 1;

  const [level, setLevel] = useState('Balanced');
  const [chosenMethod, setMethod] = useState(preset?.size ? 'Target file size (MB)' : 'Smart Compression');
  const [targetPercentage, setTargetPercentage] = useState<number>(60);
  const [targetSize, setTargetSize] = useState(String(preset?.size?.value ?? 25));
  const [targetUnit, setTargetUnit] = useState<'KB' | 'MB'>(preset?.size?.unit ?? 'MB');
  const [targetQuality, setTargetQuality] = useState<number>(80);
  const [targetResolution, setTargetResolution] = useState('Original');
  const [customResolution, setCustomResolution] = useState('540');
  const [targetBitrate, setTargetBitrate] = useState('Auto');
  const [customBitrate, setCustomBitrate] = useState('1500');
  const [chosenFormat, setOutputFormat] = useState<string>(preset?.archive ?? 'Keep original format');
  const [moreOpen, setMoreOpen] = useState(false);
  const [compatCheck, setCompatCheck] = useState(false);

  // Subtitles
  const [subAction, setSubAction] = useState('None');
  const [subFormat, setSubFormat] = useState('SRT');
  const [subMode, setSubMode] = useState('Soft');
  const [subFile, setSubFile] = useState<File | null>(null);

  // Advanced
  const [metaSetting, setMetaSetting] = useState('Remove metadata');
  const [timeSetting, setTimeSetting] = useState('Keep timestamps');
  const [dupSetting, setDupSetting] = useState('Rename duplicates');

  // Methods list changes based on media
  const methods = hasVideo
    ? ['Smart Compression', 'Target file size (%)', 'Target file size (MB)', 'Target video quality', 'Target resolution', 'Target maximum bitrate']
    : ['Smart Compression', 'Lossless where supported', 'Target file size (%)', 'Target file size (MB)', 'Target quality'];

  // Formats
  let formats = ['Keep original format'];
  if (isMultiple) {
    formats = ['ZIP', '7Z', 'TAR', 'TAR.GZ'];
  } else if (hasImage && !hasVideo) {
    formats = ['Keep original format', 'JPG', 'PNG', 'WebP', 'AVIF'];
  } else if (hasVideo) {
    formats = ['Keep original format', 'MP4', 'WebM', 'MOV'];
  }

  // The lists change with the selected files, so an earlier choice may no longer exist
  const method = methods.includes(chosenMethod) ? chosenMethod : methods[0];
  const outputFormat = formats.includes(chosenFormat) ? chosenFormat : formats[0];
  const needsSubFile = hasVideo && subAction === 'Upload' && !subFile;

  const bitrateKbps = () => {
    if (targetBitrate === 'Auto') return undefined;
    if (targetBitrate === 'Custom') return Number(customBitrate) || undefined;
    const value = parseInt(targetBitrate, 10);
    return targetBitrate.endsWith('Mbps') ? value * 1000 : value;
  };

  const handleClick = () => onCompress({
    level,
    method,
    targetPercentage,
    targetSize,
    targetUnit,
    targetEach: !!preset?.size,
    targetQuality,
    targetResolution: targetResolution === 'Custom' ? customResolution : targetResolution,
    targetBitrateKbps: bitrateKbps(),
    outputFormat,
    compat: compatCheck,
    metadata: metaSetting,
    timestamps: timeSetting,
    duplicates: dupSetting,
    subtitles: { action: hasVideo ? subAction : 'None', format: subFormat, mode: subMode },
    subtitleFile: hasVideo && subAction === 'Upload' ? subFile : null,
  });

  return (
    <div className="settings-panel">
      <div className="level-choices" role="radiogroup" aria-label="How small should it be?">
        {preset?.size && (
          <label className={`level-choice${method === 'Target file size (MB)' ? ' level-choice--selected' : ''}`}>
            <input type="radio" name="compression-level" checked={method === 'Target file size (MB)'} onChange={() => setMethod('Target file size (MB)')} />
            <span className="level-choice__title">Under {targetSize || '…'} {targetUnit}</span>
            <span className="level-choice__desc">{isMultiple ? 'Every file below this size' : 'Best quality that fits'}</span>
          </label>
        )}
        {CHOICES.filter((choice) => !preset?.size || choice.level !== 'Balanced').map((choice) => {
          const selected = method === 'Smart Compression' && level === choice.level;
          return (
            <label key={choice.level} className={`level-choice${selected ? ' level-choice--selected' : ''}`}>
              <input
                type="radio"
                name="compression-level"
                checked={selected}
                onChange={() => { setLevel(choice.level); setMethod('Smart Compression'); }}
              />
              <span className="level-choice__title">{choice.title}</span>
              <span className="level-choice__desc">{choice.desc}</span>
            </label>
          );
        })}
      </div>

      {/* COMPRESS BUTTON */}
      <div className="settings-cta">
        <button
          className="btn btn-primary btn-lg settings-cta__btn"
          type="button"
          onClick={handleClick}
          disabled={isCompressing || needsSubFile}
          title={needsSubFile ? 'Choose a subtitle file first' : undefined}
        >
          {isCompressing ? (
            <><span className="spinner" /> Compressing...</>
          ) : (
            <>
              <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
                <path d="M7.5 1v9M4.5 7l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M1.5 12h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              {isMultiple ? `Compress ${files.length} files` : 'Compress'}
            </>
          )}
        </button>
      </div>

      <div className="settings-advanced">
        <button type="button" className="settings-advanced__trigger" aria-expanded={moreOpen} onClick={() => setMoreOpen(!moreOpen)}>
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true" style={{ transform: moreOpen ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }}>
            <path d="M3 1.5l3.5 3.5-3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          More options
          <span className="settings-advanced__hint">{hasVideo ? 'format, exact size, subtitles' : isMultiple ? 'ZIP type, exact size' : 'format, exact size'}</span>
        </button>
      </div>

      {moreOpen && <div className="settings-grid">
        {method === 'Smart Compression' && (
          <div className="settings-group">
            <label className="settings-label" htmlFor="setting-level">Level</label>
            <div className="settings-control">
              <select id="setting-level" className="input" value={level} onChange={e => setLevel(e.target.value)}>
                <option value="Fastest">Fastest (largest file)</option>
                <option value="Fast">Best quality</option>
                <option value="Balanced">Recommended</option>
                <option value="High Compression">Small</option>
                <option value="Maximum Compression">Smallest</option>
              </select>
            </div>
          </div>
        )}

        {/* COMPRESSION METHOD */}
        <div className="settings-group">
          <label className="settings-label" htmlFor="setting-method">Compress by</label>
          <div className="settings-control">
            <select id="setting-method" className="input" value={method} onChange={e => setMethod(e.target.value)}>
              {methods.map(m => <option key={m} value={m}>{METHOD_NAMES[m]}</option>)}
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
            <label className="settings-label" htmlFor="setting-size">Size</label>
            <div className="settings-control">
              <div className="settings-size">
                <input id="setting-size" type="number" className="input" min="0" step="any" placeholder="25" value={targetSize} onChange={e => setTargetSize(e.target.value)} />
                <select className="input" aria-label="KB or MB" value={targetUnit} onChange={e => setTargetUnit(e.target.value as 'KB' | 'MB')}>
                  <option>KB</option>
                  <option>MB</option>
                </select>
              </div>
              <p className="settings-help">{isMultiple && !preset?.size ? 'For all files together. Each one gets its share.' : 'The file will be at or below this size if possible.'}</p>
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
              {targetResolution === 'Custom' && (
                <input type="number" className="input" min="120" max="4320" aria-label="Custom resolution (height in pixels)" placeholder="Height in pixels" value={customResolution} onChange={e => setCustomResolution(e.target.value)} />
              )}
              {targetResolution !== 'Original' && (
                <p className="settings-help">If the source video is already below this resolution, the original resolution will be retained.</p>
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
              {targetBitrate === 'Custom' && (
                <input type="number" className="input" min="50" aria-label="Custom bitrate (kbps)" placeholder="kbps" value={customBitrate} onChange={e => setCustomBitrate(e.target.value)} />
              )}
              <p className="settings-help">Lower bitrate generally reduces file size but may reduce visual quality.</p>
            </div>
          </div>
        )}

        {/* OUTPUT FORMAT */}
        <div className="settings-group">
          <label className="settings-label" htmlFor="setting-format">Save as</label>
          <div className="settings-control">
            <select id="setting-format" className="input" value={outputFormat} onChange={e => setOutputFormat(e.target.value)}>
              {formats.map(f => <option key={f} value={f}>{f === 'Keep original format' ? 'Same format' : f}</option>)}
            </select>
          </div>
        </div>
        
        {/* VIDEO SUBTITLES */}
        {hasVideo && (
          <div className="settings-group">
            <label className="settings-label">Subtitles</label>
            <div className="settings-control">
              <select className="input mb-2" value={subAction} onChange={e => setSubAction(e.target.value)}>
                <option value="None">None</option>
                <option value="Upload">Add a Subtitle File</option>
                <option value="Copy from Original">Copy from Original</option>
              </select>
              {subAction === 'Upload' && (
                <input type="file" className="input mb-2" accept=".srt,.ass,.ssa,.vtt" aria-label="Subtitle file" onChange={e => setSubFile(e.target.files?.[0] ?? null)} />
              )}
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

        <div className="settings-group">
          <label className="settings-label">Photo and file details</label>
          <div className="settings-control">
            <select className="input" value={metaSetting} onChange={e => setMetaSetting(e.target.value)}>
              <option value="Remove metadata">Remove</option>
              <option value="Preserve metadata">Keep</option>
            </select>
          </div>
        </div>
        {isMultiple && (
          <>
            <div className="settings-group">
              <label className="settings-label">File dates</label>
              <div className="settings-control">
                <select className="input" value={timeSetting} onChange={e => setTimeSetting(e.target.value)}>
                  <option value="Keep timestamps">Keep</option>
                  <option value="Remove timestamps">Remove</option>
                </select>
              </div>
            </div>
            <div className="settings-group">
              <label className="settings-label">Files with the same name</label>
              <div className="settings-control">
                <select className="input" value={dupSetting} onChange={e => setDupSetting(e.target.value)}>
                  <option value="Rename duplicates">Rename</option>
                  <option value="Overwrite duplicate names">Keep the last one</option>
                </select>
              </div>
            </div>
          </>
        )}

        <label className="checkbox-label settings-compat">
          <input type="checkbox" checked={compatCheck} onChange={e => setCompatCheck(e.target.checked)} />
          <span>Make it play or open on older devices</span>
        </label>
      </div>}
    </div>
  );
}
