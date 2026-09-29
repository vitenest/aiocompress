import { useState, useEffect } from 'react';

function formatCount(n: number): string {
  return `${n.toLocaleString()}+ files compressed`;
}

export function UsageCounter() {
  const [displayed, setDisplayed] = useState<number | null>(null);

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch('/api/stats');
        if (res.ok) {
          const data = await res.json();
          setDisplayed(data.displayed);
        } else {
          setDisplayed(50000);
        }
      } catch (err) {
        setDisplayed(50000);
      }
    }
    fetchStats();
    
    // Periodically update the counter
    const interval = setInterval(fetchStats, 10000);
    return () => clearInterval(interval);
  }, []);

  if (displayed === null) {
    return (
      <div className="usage-counter usage-counter--loading" aria-busy="true">
        <span className="usage-counter__text">Loading usage data…</span>
      </div>
    );
  }

  return (
    <div className="usage-counter" aria-label={formatCount(displayed)}>
      <span className="usage-counter__pulse" aria-hidden="true" />
      <span className="usage-counter__number">{formatCount(displayed)}</span>
      <span className="usage-counter__sub">
        Helping people reduce file sizes every day.
      </span>
    </div>
  );
}
