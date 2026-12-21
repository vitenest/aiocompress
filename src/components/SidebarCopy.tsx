import { useEffect, useRef } from 'react';

interface Slot {
  key: string;
  place: string;
  device: string;
  width: number | null;
  height: number | null;
  ads: { id: string; kind: string; code: string; weight: number }[];
}

/**
 * The "Sidebar" place of the ViteNest ad manager puts its ad in the first side column only.
 * This shows the same ad in the right one, unless the place "Right side" has an ad of its own there.
 */
export function SidebarCopy() {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    const rail = el?.closest('.tool-shell')?.querySelector('aside');
    const script = document.querySelector<HTMLScriptElement>('script[data-site][src*="/embed.js"]');
    // Only where the side columns show, and not while the ad manager looks for places
    if (!el || !rail || !script || getComputedStyle(el.parentElement!).display === 'none') return;
    if (/vitenest-scan/.test(location.hash) || sessionStorage.getItem('vitenest-scan')) return;

    let stopped = false;
    const base = `${new URL(script.src).origin}/embed/${encodeURIComponent(script.dataset.site!)}`;
    const slots: Promise<Slot[]> = fetch(base).then((res) => (res.ok ? res.json() : { slots: [] })).then((data) => data.slots).catch(() => []);

    // Waits until the ad manager has filled the left column
    const placed = () => [...rail.children].some((child) => child.hasAttribute('data-vitenest-filled') && !child.matches('.ad-place'));
    const ready = new Promise<void>((resolve) => {
      if (placed()) return resolve();
      const watch = new MutationObserver(() => placed() && (watch.disconnect(), resolve()));
      watch.observe(rail, { childList: true });
      setTimeout(() => { watch.disconnect(); resolve(); }, 15000);
    });

    Promise.all([slots, ready]).then(([list]) => {
      const ownAd = el.parentElement!.querySelector('[data-vitenest-slot="right-side"][data-vitenest-filled]');
      const slot = list.find((s) => s.place === 'sidebar' && ['all', 'desktop'].includes(s.device) && s.ads.length);
      if (stopped || ownAd || !placed() || !slot) return;
      const ad = slot.ads[Math.floor(Math.random() * slot.ads.length)];
      if (ad.kind !== 'code') return;

      // In a frame of its own, as the ad manager does: ad codes often use document.write
      const frame = document.createElement('iframe');
      frame.title = 'Advertisement';
      frame.setAttribute('scrolling', 'no');
      frame.style.cssText = `display:block;border:0;width:${slot.width ?? 160}px;height:${slot.height ?? 600}px`;
      el.replaceChildren(frame);
      const doc = frame.contentWindow!.document;
      doc.open();
      doc.write(`<!doctype html><html><head><base target="_blank"><style>body{margin:0;overflow:hidden}</style></head><body>${ad.code}</body></html>`);
      doc.close();

      // Counted in the ad manager like the left one, once half of it is on screen
      const seen = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        seen.disconnect();
        navigator.sendBeacon?.(`${base}/seen?slot=${encodeURIComponent(slot.key)}&ad=${encodeURIComponent(ad.id)}`);
      }, { threshold: 0.5 });
      seen.observe(frame);
    });

    return () => {
      stopped = true;
      el.replaceChildren();
    };
  }, []);

  return <div ref={box} className="sidebar-copy" />;
}
