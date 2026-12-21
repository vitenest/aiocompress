import type React from 'react';
import type { Preset } from '../data/toolPages';
import { AdSlot } from './AdSlot';
import { SidebarCopy } from './SidebarCopy';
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
      {/* An <aside>: the "Sidebar" place of the ViteNest ad manager puts its ad here */}
      <aside className="tool-shell__rail" aria-label="Advertisement">
        <AdSlot placement="left-rail" />
      </aside>
      <div className="tool-shell__main">
        <h1 id="tool-title" className="tool-shell__title">{title}</h1>
        <p className="tool-shell__subtitle">{subtitle}</p>
        <AdSlot placement="top" />
        <CompressorWorkspace accept={accept} filterType={filterType} preset={preset} />
        {children}
      </div>
      <aside className="tool-shell__rail" aria-label="Advertisement">
        <AdSlot placement="right-rail" />
        <SidebarCopy />
      </aside>
    </div>
  );
}
