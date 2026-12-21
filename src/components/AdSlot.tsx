import { useState, useSyncExternalStore } from 'react';
import { AdCopy } from './AdCopy';

export type AdPlacement = 'top' | 'left-rail' | 'right-rail' | 'content' | 'content-2' | 'content-3' | 'result-top' | 'result' | 'result-bottom' | 'step-above' | 'step-below';

/**
 * Place names for the ViteNest ad manager (vitenest.com/embed.js). "Find ad places" there lists them,
 * so renaming one disconnects the ads that were added to it.
 */
const VITENEST_PLACES: Record<AdPlacement, string> = {
  top: 'above-upload-box',
  'left-rail': 'left-side',
  'right-rail': 'right-side',
  content: 'between-sections',
  'content-2': 'between-sections-2',
  'content-3': 'between-sections-3',
  'result-top': 'above-download',
  result: 'download-screen',
  'result-bottom': 'below-download',
  'step-above': 'above-compressor',
  'step-below': 'below-compressor',
};

// The ad manager only answers on the real domain, so localhost shows where the places are
const isLocalhost = () => ['localhost', '127.0.0.1'].includes(window.location.hostname);

/** Reads something only the browser knows. The finished HTML of a page has `undefined` in its place. */
const never = () => () => {};
const useInBrowser = <T,>(read: () => T) => useSyncExternalStore<T | undefined>(never, read, () => undefined);

/**
 * A place that the ViteNest ad manager fills with the ad added to it there. It stays hidden while it has none.
 * With `fallback`, it shows the ad of that ready ViteNest place instead, such as "sidebar", until it has one of its own.
 */
export function AdSlot({ placement, fallback }: { placement: AdPlacement; fallback?: string }) {
  const isPreview = useInBrowser(isLocalhost);
  const place = VITENEST_PLACES[placement];
  const host = (
    <div
      className={`ad-place ad-place--${placement} ${isPreview ? 'ad-place--preview' : ''}`}
      data-vitenest-slot={place}
      data-label={`Ad place: ${place.replace(/-/g, ' ')}`}
    />
  );
  if (!fallback) return host;
  return (
    <div className="ad-group">
      {host}
      <AdCopy source={fallback} own={place} />
    </div>
  );
}

/**
 * Real ads at the bottom of the screen come from the place "Bottom bar" in the ViteNest ad manager,
 * which adds them to the page by itself. On localhost this shows where they will be.
 */
export function BottomBarPreview() {
  const isPreview = useInBrowser(isLocalhost);
  const [closed, setClosed] = useState(false);
  if (!isPreview || closed) return null;
  return (
    <div className="ad-bar-preview">
      Ad place: bottom bar
      <button type="button" aria-label="Close ad" onClick={() => setClosed(true)}>×</button>
    </div>
  );
}
