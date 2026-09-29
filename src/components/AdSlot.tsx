import { useState, useEffect } from 'react';

export type AdPlacement = 'top' | 'left-rail' | 'right-rail' | 'content' | 'result' | 'footer' | 'bottom-anchor';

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
  
  const getAdCode = (p: AdPlacement) => {
    const ads = (window as any).__APP_SETTINGS__?.ads;
    if (!ads) return undefined;
    if (p === 'top') return ads.topBanner;
    if (p === 'left-rail') return ads.leftRail;
    if (p === 'right-rail') return ads.rightRail;
    if (p === 'footer' || p === 'bottom-anchor') return ads.bottomBanner;
    return undefined;
  };

  const actualProviderCode = providerCode || getAdCode(placement);
  const [loaded, setLoaded] = useState(false);

  // In a real integration, we'd listen for the ad script to broadcast an event 
  // or use an IntersectionObserver. We simulate loading for the placeholder.
  useEffect(() => {
    if (!enabled) return;
    const timer = setTimeout(() => setLoaded(true), 1500); // simulate ad load
    return () => clearTimeout(timer);
  }, [enabled]);

  if (!enabled) return null;

  // We use CSS classes to handle desktop vs mobile visibility gracefully
  // This prevents layout shift and prevents SSR mismatches if we used window.innerWidth
  const visibilityClass = `${desktop ? 'show-desktop' : 'hide-desktop'} ${mobile ? 'show-mobile' : 'hide-mobile'}`;

  return (
    <div 
      className={`ad-slot ad-slot--${placement} ${visibilityClass} ${className}`} 
      style={{ 
        minHeight: `${minHeight}px`, 
        maxWidth: maxWidth > 0 ? `${maxWidth}px` : '100%',
        margin: placement.includes('rail') ? '0' : '2rem auto',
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
          animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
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
          className="ad-content"
          style={{ width: '100%', height: '100%', minHeight: `${minHeight}px` }}
          dangerouslySetInnerHTML={actualProviderCode ? { __html: actualProviderCode } : undefined}
        >
          {!actualProviderCode && (
             <div style={{ 
              width: '100%', 
              height: '100%', 
              minHeight: `${minHeight}px`,
              background: 'var(--color-section-bg)', 
              border: '1px dashed var(--color-border)',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--color-text-muted)',
              fontSize: 'var(--text-xs)',
              letterSpacing: '0.05em',
              textTransform: 'uppercase'
            }}>
              [AD] {placement}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
