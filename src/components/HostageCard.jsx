import React, { useState, useEffect, useRef } from 'react';
import { getHostagePublicUrl } from '../store/villain-store.js';

export default function HostageCard({ settings }) {
  const [flash, setFlash] = useState(null); // 'hurt' | 'heal'
  const prevBlur = useRef(settings?.hostageBlurLevel);

  useEffect(() => {
    const prev = prevBlur.current;
    const curr = settings?.hostageBlurLevel;
    if (prev != null && curr != null && prev !== curr) {
      setFlash(curr > prev ? 'hurt' : 'heal');
      const t = setTimeout(() => setFlash(null), 800);
      return () => clearTimeout(t);
    }
    prevBlur.current = curr;
  }, [settings?.hostageBlurLevel]);

  if (!settings?.hostageImagePath) return null;

  const blurLevel = settings.hostageBlurLevel ?? 100;
  const blurPx = (blurLevel / 100) * 30;
  const isLost = blurLevel >= 100;
  const imageUrl = getHostagePublicUrl(settings.hostageImagePath);
  const visibility = 100 - blurLevel;

  return (
    <div className={`hostage-card glass ${flash ? `hostage-${flash}` : ''}`}>
      <div className="hostage-image-container">
        <img
          src={imageUrl}
          alt={settings.hostageLabel || 'Your hostage'}
          className={`hostage-image ${isLost ? 'lost' : ''}`}
          style={{
            filter: isLost
              ? 'blur(30px) grayscale(1) brightness(0.3)'
              : `blur(${blurPx}px) grayscale(${blurLevel / 200})`,
          }}
        />
        {isLost && (
          <div className="hostage-lost-overlay">
            <span className="hostage-lost-icon">&#128128;</span>
            <span className="hostage-lost-text">LOST FOREVER</span>
          </div>
        )}
        {!isLost && (
          <div className="hostage-blur-meter">
            <div className="hostage-blur-fill" style={{ width: `${visibility}%` }} />
          </div>
        )}
      </div>
      <div className="hostage-caption">
        <span className="hostage-label">{settings.hostageLabel || 'Your hostage'}</span>
        <span className="hostage-status">
          {isLost ? 'Gone. Forever.' : `${visibility}% visible`}
        </span>
      </div>
    </div>
  );
}
