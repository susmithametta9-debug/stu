/**
 * CHERRY BRANCH
 * =============
 * A blossoming branch drawn in a few ink strokes, reaching in from a corner
 * and swaying gently (CSS `.branch-sway`). In night mode the blossoms glow.
 */
export default function CherryBranch({ glow = false, className }: { glow?: boolean; className?: string }) {
  const blossoms: [number, number, number][] = [
    [262, 58, 1], [232, 92, 0.8], [300, 128, 0.9], [196, 138, 0.7], [338, 70, 0.75],
    [158, 176, 0.85], [268, 178, 0.6], [122, 214, 0.7], [214, 222, 0.55], [372, 150, 0.6],
    [90, 250, 0.5], [178, 104, 0.5],
  ];
  const buds: [number, number][] = [[140, 196], [246, 120], [318, 100], [200, 160], [100, 236], [354, 120]];
  return (
    <svg className={className} viewBox="0 0 440 300" aria-hidden>
      <g fill="none" stroke="hsl(var(--branch))" strokeLinecap="round">
        <path d="M440 18 C 380 40, 330 70, 280 92 S 170 150, 70 262" strokeWidth="7" opacity="0.85" />
        <path d="M300 84 C 320 110, 330 130, 352 150" strokeWidth="3.5" opacity="0.8" />
        <path d="M232 118 C 222 90, 238 72, 258 56" strokeWidth="3" opacity="0.8" />
        <path d="M170 160 C 190 190, 212 205, 230 222" strokeWidth="2.5" opacity="0.75" />
        <path d="M120 212 C 112 230, 98 240, 88 250" strokeWidth="2" opacity="0.7" />
        <path d="M380 40 C 360 60, 345 64, 335 70" strokeWidth="2.5" opacity="0.75" />
      </g>
      {blossoms.map(([x, y, scale], i) => (
        <Blossom key={i} x={x} y={y} scale={scale} glow={glow} />
      ))}
      {buds.map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="3.2" ry="4.4" fill="hsl(var(--petal-edge))" opacity="0.9" />
      ))}
    </svg>
  );
}

/** Five petals around a gold center. */
function Blossom({ x, y, scale, glow }: { x: number; y: number; scale: number; glow: boolean }) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${scale})`}
      style={glow ? { filter: "drop-shadow(0 0 6px hsl(345 70% 75% / 0.55))" } : undefined}
    >
      {[0, 72, 144, 216, 288].map(angle => (
        <ellipse
          key={angle}
          cx="0"
          cy="-9"
          rx="6.5"
          ry="9"
          transform={`rotate(${angle})`}
          fill="hsl(var(--petal))"
          stroke="hsl(var(--petal-edge))"
          strokeWidth="0.6"
        />
      ))}
      <circle r="3" fill="hsl(44 75% 62%)" />
    </g>
  );
}
