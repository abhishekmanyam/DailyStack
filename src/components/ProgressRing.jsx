import React, { useState, useEffect } from 'react';

export default function ProgressRing({ completed, total }) {
  const [displayPct, setDisplayPct] = useState(0);
  const targetPct = total === 0 ? 0 : Math.round((completed / total) * 100);

  useEffect(() => {
    if (targetPct === 0) { setDisplayPct(0); return; }
    let current = 0;
    const step = Math.max(1, Math.floor(targetPct / 20));
    const timer = setInterval(() => {
      current += step;
      if (current >= targetPct) {
        current = targetPct;
        clearInterval(timer);
      }
      setDisplayPct(current);
    }, 40);
    return () => clearInterval(timer);
  }, [targetPct]);

  const r = 34;
  const c = 2 * Math.PI * r;
  const offset = c - (displayPct / 100) * c;

  return (
    <div className="progress-card glass">
      <div className="progress-ring-container">
        <svg width="80" height="80" viewBox="0 0 80 80">
          <circle className="progress-ring-bg" cx="40" cy="40" r={r} />
          <circle
            className="progress-ring-fill"
            cx="40"
            cy="40"
            r={r}
            strokeDasharray={c}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="progress-ring-text">{displayPct}%</div>
      </div>
      <div className="progress-label">
        {completed} of {total} Tasks
      </div>
    </div>
  );
}
