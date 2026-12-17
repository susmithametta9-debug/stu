/**
 * SCENERY
 * =======
 * The quiet background that makes the app feel like studying under a
 * cherry tree:
 *   - a blossoming branch reaching in from the top-right corner, swaying
 *   - a handful of petals drifting slowly on the breeze
 *   - in dark mode, a soft moon behind the branch
 *
 * Rules that keep it calm:
 *   - it sits BEHIND everything (z-index 0) and never takes clicks
 *   - few petals, long durations (20-40 s each), low opacity
 *   - petals can be turned off in Settings, and are hidden automatically
 *     when the computer asks for reduced motion
 */
import { useTheme } from "@/app/ThemeContext";
import { useMemo } from "react";

const PETAL_COUNT = 11;

export default function Scenery() {
  const { theme, petals } = useTheme();
  const dark = theme === "dark";

  // Random but stable positions, so petals don't jump on every render.
  const petalStyles = useMemo(
    () =>
      Array.from({ length: PETAL_COUNT }, (_, i) => {
        const size = 9 + Math.random() * 9;
        return {
          left: `${30 + Math.random() * 75}%`,
          width: size,
          height: size * 0.82,
          "--duration": `${20 + Math.random() * 20}s`,
          "--delay": `${-Math.random() * 40 + i * 0.3}s`,
          "--drift": `${-(12 + Math.random() * 28)}vw`,
          "--petal-opacity": `${(dark ? 0.35 : 0.55) + Math.random() * 0.25}`,
        } as React.CSSProperties;
      }),
    [dark]
  );

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {dark && <Moon />}
      <Branch dark={dark} />
      {petals && petalStyles.map((style, i) => <Petal key={i} style={style} />)}
    </div>
  );
}

/** One sakura petal: rounded, with the little notch at the tip. */
function Petal({ style }: { style: React.CSSProperties }) {
  return (
    <svg className="petal" style={style} viewBox="0 0 20 16">
      <path
        d="M10 15.5C4.5 15.5 0.5 11.5 1.2 6.6 1.8 2.4 5.5 0.6 8.2 2.6L10 4.2 11.8 2.6C14.5 0.6 18.2 2.4 18.8 6.6 19.5 11.5 15.5 15.5 10 15.5Z"
        fill="hsl(var(--petal))"
        stroke="hsl(var(--petal-edge))"
        strokeWidth="0.6"
      />
      <path d="M10 5.5V12" stroke="hsl(var(--petal-edge))" strokeWidth="0.5" opacity="0.6" />
    </svg>
  );
}

/** A soft full moon for Yozakura (night) mode. */
function Moon() {
  return (
    <div className="breathe absolute right-[10%] top-[8%] h-44 w-44 rounded-full"
      style={{
        background: "radial-gradient(circle at 40% 38%, hsl(44 70% 88% / 0.55), hsl(44 60% 70% / 0.18) 55%, transparent 72%)",
        filter: "blur(1px)",
      }}
    />
  );
}

/** A cherry branch drawn in a few ink strokes, with blossoms. */
function Branch({ dark }: { dark: boolean }) {
  const blossoms: [number, number, number][] = [
    [262, 58, 1], [232, 92, 0.8], [300, 128, 0.9], [196, 138, 0.7], [338, 70, 0.75],
    [158, 176, 0.85], [268, 178, 0.6], [122, 214, 0.7], [214, 222, 0.55], [372, 150, 0.6],
    [90, 250, 0.5], [178, 104, 0.5],
  ];
  return (
    <svg
      className="branch-sway absolute -right-6 top-10 w-[min(42vw,480px)]"
      viewBox="0 0 440 300"
      style={{ opacity: dark ? 0.45 : 0.55 }}
    >
      <g fill="none" stroke="hsl(var(--branch))" strokeLinecap="round">
        <path d="M440 18 C 380 40, 330 70, 280 92 S 170 150, 70 262" strokeWidth="7" opacity="0.85" />
        <path d="M300 84 C 320 110, 330 130, 352 150" strokeWidth="3.5" opacity="0.8" />
        <path d="M232 118 C 222 90, 238 72, 258 56" strokeWidth="3" opacity="0.8" />
        <path d="M170 160 C 190 190, 212 205, 230 222" strokeWidth="2.5" opacity="0.75" />
        <path d="M120 212 C 112 230, 98 240, 88 250" strokeWidth="2" opacity="0.7" />
        <path d="M380 40 C 360 60, 345 64, 335 70" strokeWidth="2.5" opacity="0.75" />
      </g>
      {blossoms.map(([x, y, scale], i) => (
        <Blossom key={i} x={x} y={y} scale={scale} glow={dark} />
      ))}
    </svg>
  );
}

/** Five petals around a gold center. */
function Blossom({ x, y, scale, glow }: { x: number; y: number; scale: number; glow: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} style={glow ? { filter: "drop-shadow(0 0 6px hsl(345 70% 75% / 0.55))" } : undefined}>
      {[0, 72, 144, 216, 288].map(angle => (
        <ellipse key={angle} cx="0" cy="-9" rx="6.5" ry="9" transform={`rotate(${angle})`} fill="hsl(var(--petal))" stroke="hsl(var(--petal-edge))" strokeWidth="0.6" />
      ))}
      <circle r="3" fill="hsl(44 75% 62%)" />
    </g>
  );
}
