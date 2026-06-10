import { useMemo } from "react";

// Hafif, CSS tabanlı konfeti efekti (kazanan ekranında).
export default function Confetti({ count = 80 }) {
  const colors = ["#14c89a", "#22d3ee", "#5eead4", "#86efac", "#ffd166", "#ff8094"];
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 2.5,
        dur: 2.5 + Math.random() * 2.5,
        color: colors[i % colors.length],
        rot: Math.random() * 360,
      })),
    [count]
  );
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p) => (
        <i
          key={p.id}
          style={{
            left: `${p.left}%`,
            background: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.dur}s`,
            transform: `rotate(${p.rot}deg)`,
          }}
        />
      ))}
    </div>
  );
}
