import type React from 'react';
import type { Preset } from '../data/toolPages';
import { AdSlot } from './AdSlot';
import { CompressorWorkspace } from './CompressorWorkspace';

/** The compressor under a centred title, with ad places above it and on both sides. */
export function ToolShell({
  title,
  subtitle,
  accept,
  filterType,
  preset,
  children,
}: {
  title: string;
  subtitle: string;
  accept?: string;
  filterType?: string;
  preset?: Preset;
  children?: React.ReactNode;
}) {
  return (
    <div className="tool-shell">
      <div className="tool-shell__rail">
        <AdSlot placement="left-rail" desktop={true} mobile={false} minHeight={600} maxWidth={160} />
      </div>
      <div className="tool-shell__main">
        <h1 id="tool-title" className="tool-shell__title">{title}</h1>
        <p className="tool-shell__subtitle">{subtitle}</p>
        <AdSlot placement="top" desktop={true} mobile={true} minHeight={90} maxWidth={728} />
        <CompressorWorkspace accept={accept} filterType={filterType} preset={preset} />
        {children}
      </div>
      <div className="tool-shell__rail">
        <AdSlot placement="right-rail" desktop={true} mobile={false} minHeight={600} maxWidth={160} />
      </div>
    </div>
  );
}
