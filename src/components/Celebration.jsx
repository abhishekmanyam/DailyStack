import React, { useEffect, useState } from 'react';

const COLORS = ['#bfcca1', '#a3b087', '#bfcbaf', '#c8895a', '#b8a052', '#ffb4a3', '#c0614a', '#dde1f8'];

function randomBetween(a, b) {
  return Math.random() * (b - a) + a;
}

export default function Celebration() {
  const [pieces, setPieces] = useState([]);

  useEffect(() => {
    const p = Array.from({ length: 30 }, (_, i) => ({
      id: i,
      left: randomBetween(10, 90),
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      delay: randomBetween(0, 0.5),
      size: randomBetween(6, 12),
      rotation: randomBetween(0, 360),
    }));
    setPieces(p);
  }, []);

  return (
    <div className="celebration">
      {pieces.map(p => (
        <div
          key={p.id}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            top: '-10px',
            width: p.size,
            height: p.size,
            background: p.color,
            animationDelay: `${p.delay}s`,
            transform: `rotate(${p.rotation}deg)`,
          }}
        />
      ))}
    </div>
  );
}
