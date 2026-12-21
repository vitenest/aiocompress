import { useState, useEffect, useRef, useSyncExternalStore } from 'react';

export type AdPlacement = 'top' | 'left-rail' | 'right-rail' | 'content' | 'result' | 'footer' | 'bottom-anchor';

/**
 * Place names for the ViteNest ad manager (vitenest.com/embed.js). "Find ad places" there lists them,
 * so renaming one disconnects the ads that were added to it. The footer has a ViteNest place of its own.
 */
const VITENEST_PLACES: Partial<Record<AdPlacement, string>> = {
  top: 'above-upload-box',
  'left-rail': 'left-side',
  'right-rail': 'right-side',
  content: 'between-sections',
  result: 'download-screen',
};

// The ad manager only answers on the real domain, so localhost shows where the places are
const isLocalhost = () => ['localhost', '127.0.0.1'].includes(window.location.hostname);

/** Reads something only the browser knows. The finished HTML of a page has `undefined` in its place. */
const never = () => () => {};
const useInBrowser = <T,>(read: () => T) => useSyncExternalStore<T | undefined>(never, read, () => undefined);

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

interface AdSlotProps {
  placement: AdPlacement;
  desktop: boolean;
  mobile: boolean;
  enabled?: boolean;
  minHeight: number;
  maxWidth: number;
  providerCode?: string;
  className?: string;
}

export function AdSlot({
  placement,
  desktop,
  mobile,
  enabled = true,
  minHeight,
  maxWidth,
  providerCode,
  className = ''
}: AdSlotProps) {
  
  const isPreview = useInBrowser(isLocalhost);
  const ads = useInBrowser(() => (window as any).__APP_SETTINGS__?.ads);
  const getAdCode = (p: AdPlacement) => {
    if (!ads) return undefined;
    if (p === 'top') return ads.topBanner;
    if (p === 'left-rail') return ads.leftRail;
    if (p === 'right-rail') return ads.rightRail;
    if (p === 'footer' || p === 'bottom-anchor') return ads.bottomBanner;
    return undefined;
  };

  const actualProviderCode = providerCode || getAdCode(placement);
  const [loaded, setLoaded] = useState(false);
  const adRef = useRef<HTMLDivElement>(null);

  // Scripts inserted through innerHTML never run, so ad codes are added as real nodes
  useEffect(() => {
    const el = adRef.current;
    if (!loaded || !el || !actualProviderCode) return;
    el.replaceChildren(document.createRange().createContextualFragment(actualProviderCode));
    return () => el.replaceChildren();
  }, [loaded, actualProviderCode]);

  // In a real integration, we'd listen for the ad script to broadcast an event 
  // or use an IntersectionObserver. We simulate loading for the placeholder.
  useEffect(() => {
    if (!enabled) return;
    const timer = setTimeout(() => setLoaded(true), 1500); // simulate ad load
    return () => clearTimeout(timer);
  }, [enabled]);

  if (!enabled) return null;

  // Without a code from this site's own admin page, the place belongs to the ViteNest ad manager
  if (!actualProviderCode) {
    const place = VITENEST_PLACES[placement];
    if (!place) return null;
    return (
      <div
        className={`ad-place ad-place--${placement} ${isPreview ? 'ad-place--preview' : ''}`}
        data-vitenest-slot={place}
        data-label={`Ad place: ${place.replace(/-/g, ' ')}`}
      />
    );
  }

  // We use CSS classes to handle desktop vs mobile visibility gracefully
  // This prevents layout shift and prevents SSR mismatches if we used window.innerWidth
  const visibilityClass = `${desktop ? 'show-desktop' : 'hide-desktop'} ${mobile ? 'show-mobile' : 'hide-mobile'}`;

  return (
    <div 
      className={`ad-slot ad-slot--${placement} ${visibilityClass} ${className}`} 
      style={{ 
        minHeight: `${minHeight}px`, 
        maxWidth: maxWidth > 0 ? `${maxWidth}px` : '100%',
        margin: placement.includes('rail') ? '0' : '1.5rem auto',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: placement === 'bottom-anchor' ? 'fixed' : 'relative',
        bottom: placement === 'bottom-anchor' ? 0 : 'auto',
        left: placement === 'bottom-anchor' ? 0 : 'auto',
        zIndex: placement === 'bottom-anchor' ? 50 : 1,
      }}
      aria-label="Advertisement"
    >
      {!loaded ? (
        <div style={{ 
          width: '100%', 
          height: '100%', 
          minHeight: `${minHeight}px`,
          background: 'var(--color-section-bg)', 
          borderRadius: 'var(--radius-md)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--color-text-muted)',
          fontSize: 'var(--text-xs)',
          letterSpacing: '0.05em',
          textTransform: 'uppercase'
        }}>
          Advertisement
        </div>
      ) : (
        <div
          ref={adRef}
          className="ad-content"
          style={{ width: '100%', height: '100%', minHeight: `${minHeight}px` }}
        />
      )}
    </div>
  );
}
