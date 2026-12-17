/**
 * HANKO
 * =====
 * A vermilion seal stamp, the kind a Japanese artist presses onto a finished
 * painting. Ours reads 学 (gaku, "learning"). The edges are slightly rough,
 * like real ink pressed onto paper.
 */
import { useId } from "react";

export default function Hanko({ character = "学", className = "h-8 w-8" }: { character?: string; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <defs>
        <filter id={`${id}-stamp`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="3" result="noise" />
          <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.7 1.12" result="holes" />
          <feComposite in="SourceGraphic" in2="holes" operator="in" />
        </filter>
      </defs>
      <g filter={`url(#${id}-stamp)`}>
        <rect x="3" y="3" width="34" height="34" rx="6" fill="hsl(var(--shu))" />
        <rect x="6" y="6" width="28" height="28" rx="4" fill="none" stroke="hsl(var(--shu-foreground))" strokeWidth="1.2" opacity="0.75" />
        <text
          x="20"
          y="21"
          textAnchor="middle"
          dominantBaseline="central"
          style={{ fontFamily: "var(--font-serif)" }}
          fontSize="20"
          fontWeight="600"
          fill="hsl(var(--shu-foreground))"
        >
          {character}
        </text>
      </g>
    </svg>
  );
}
