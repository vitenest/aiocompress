import { useEffect, useRef } from 'react';

interface Slot {
  key: string;
  place: string;
  device: string;
  width: number | null;
  height: number | null;
  ads: { id: string; kind: string; code: string }[];
}

const script = () => document.querySelector<HTMLScriptElement>('script[data-site][src*="/embed.js"]');
const base = (el: HTMLScriptElement) => `${new URL(el.src).origin}/embed/${encodeURIComponent(el.dataset.site!)}`;

// One request for the whole visit. The ad manager answers only on aiocompress.com.
let slots: Promise<Slot[]> | undefined;
const loadSlots = (el: HTMLScriptElement) =>
  (slots ??= fetch(base(el)).then((res) => (res.ok ? res.json() : { slots: [] })).then((data): Slot[] => data.slots ?? []).catch((): Slot[] => []));

// The same devices as the ad manager
const device = () => (innerWidth < 768 ? 'mobile' : innerWidth < 1024 ? 'tablet' : 'desktop');

/**
 * Resolves once the ad manager has filled the page (or has nothing to fill), so that its own ads come first.
 * Only the first time takes a moment: ads for the later steps of the compressor appear at once.
 */
let loaderFinished: Promise<void> | undefined;
function loaderDone() {
  const filled = () => document.querySelector('[data-vitenest-filled]');
  return (loaderFinished ??= new Promise<void>((resolve) => {
    const finish = () => setTimeout(resolve, 300); // it fills a page again 200 ms after it changes
    if (filled()) return finish();
    const watch = new MutationObserver(() => filled() && (watch.disconnect(), finish()));
    watch.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-vitenest-filled'] });
    setTimeout(() => { watch.disconnect(); resolve(); }, 15000);
  }));
}

/** Sent when an ad appears, which can move what is below it */
export const AD_SHOWN = 'aiocompress:ad-shown';

interface AdCopyProps {
  /** The ViteNest place whose ad is shown here */
  source: string;
  /** This site's own place here. When it has an ad of its own, that one shows instead. */
  own: string;
}

/**
 * Shows the ad of one ViteNest place at a second spot, where this site's own place has no ad.
 * Each place of the ad manager puts its ad on a page only once.
 */
export function AdCopy({ source, own }: AdCopyProps) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    const loader = script();
    // Not where it is hidden, nor while the ad manager looks for places
    if (!el || !loader || !el.parentElement?.getClientRects().length) return;
    if (/vitenest-scan/.test(location.hash) || sessionStorage.getItem('vitenest-scan')) return;

    let stopped = false;
    Promise.all([loadSlots(loader), loaderDone()]).then(([list]) => {
      const ownHost = el.parentElement!.querySelector(`[data-vitenest-slot="${own}"]`);
      const slot = list.find((s) => s.place === source && (s.device === 'all' || s.device === device()) && s.ads.length);
      if (stopped || ownHost?.hasAttribute('data-vitenest-filled') || !slot) return;
      const ad = slot.ads[Math.floor(Math.random() * slot.ads.length)];
      if (ad.kind !== 'code') return;

      // In a frame of its own, as the ad manager does: ad codes often use document.write
      const frame = document.createElement('iframe');
      frame.title = 'Advertisement';
      frame.setAttribute('scrolling', 'no');
      frame.style.cssText = `display:block;border:0;margin:0 auto;max-width:100%;width:${slot.width ? `${slot.width}px` : '100%'};height:${slot.height ?? 250}px`;
      el.replaceChildren(frame);
      // Shown once the ad itself has loaded in its frame (the page scrolls to it then), or after a moment at most
      let announced = false;
      const announce = () => {
        if (announced || stopped) return;
        announced = true;
        window.dispatchEvent(new Event(AD_SHOWN));
      };
      frame.addEventListener('load', announce, { once: true });
      setTimeout(announce, 900);
      const doc = frame.contentWindow!.document;
      doc.open();
      doc.write(`<!doctype html><html><head><base target="_blank"><style>body{margin:0;overflow:hidden}</style></head><body>${ad.code}</body></html>`);
      doc.close();

      // Counted in the ad manager as a view of that place, once half of it is on screen
      const seen = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        seen.disconnect();
        navigator.sendBeacon?.(`${base(loader)}/seen?slot=${encodeURIComponent(slot.key)}&ad=${encodeURIComponent(ad.id)}`);
      }, { threshold: 0.5 });
      seen.observe(frame);

      // When the ad manager fills this site's own place after all, its ad shows instead
      if (ownHost) {
        const ownAd = new MutationObserver(() => {
          if (!ownHost.hasAttribute('data-vitenest-filled')) return;
          ownAd.disconnect();
          el.replaceChildren();
        });
        ownAd.observe(ownHost, { attributes: true, attributeFilter: ['data-vitenest-filled'] });
        watchers.push(ownAd);
      }
    });

    const watchers: MutationObserver[] = [];
    return () => {
      stopped = true;
      watchers.forEach((watcher) => watcher.disconnect());
      el.replaceChildren();
    };
  }, [source, own]);

  return <div ref={box} className="ad-copy" />;
}
