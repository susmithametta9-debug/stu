/**
 * NIGHT SKY
 * =========
 * Night mode's backdrop: faint stars, perfectly still so they never pull
 * your eye. (The moon lives in the painted landscapes.)
 */
import { useMemo } from "react";

export default function NightSky() {
  const stars = useMemo(() => {
    let seed = 3;
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    return Array.from({ length: 110 }, () => ({
      x: random() * 100,
      y: random() * 70,
      r: 0.4 + random() * 0.9,
      opacity: 0.15 + random() * 0.45,
    }));
  }, []);

  return (
    <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" aria-hidden>
      {stars.map((star, i) => (
        <circle key={i} cx={`${star.x}%`} cy={`${star.y}%`} r={star.r} fill="#F3EEDD" opacity={star.opacity} />
      ))}
    </svg>
  );
}
