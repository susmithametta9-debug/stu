/**
 * ENSŌ
 * ====
 * The zen brush circle: the app's logo, and the mark on empty pages.
 *
 * Drawn as a real brush stroke rather than a plain ring: the outline is
 * computed once (below) so the stroke lands heavy, thins as the brush
 * travels round, and leaves a small open gap where it lifts off.
 */
const CENTER = 24;
const RADIUS = 17.2;
const START = 128; // degrees; 0 = 3 o'clock, clockwise (so 128 = lower left)
const SWEEP = 334; // stop short of a full circle: the gap is part of an ensō

/** Stroke width along the sweep (t = 0..1): a pressed start, a long thin tail. */
function widthAt(t: number) {
  const press = Math.min(1, 0.45 + t / 0.06); // the brush lands, heavy
  const lift = Math.pow(1 - t, 1.25); // then slowly lifts off into a dry tail
  const wobble = 0.45 * Math.sin(t * Math.PI * 4.6); // the hand isn't a machine
  return 0.9 + (8.4 * lift + wobble * lift) * press;
}

function brushPath() {
  const steps = 72;
  const outer: string[] = [];
  const inner: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = ((START + SWEEP * t) * Math.PI) / 180;
    // The circle drifts slightly off-round, like one drawn in a single breath.
    const r = RADIUS + 1.1 * Math.sin(t * Math.PI * 2 + 0.4) + 0.6 * t; // a little off-round, opening as it goes
    const half = widthAt(t) / 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    outer.push(`${(CENTER + (r + half) * cos).toFixed(2)} ${(CENTER + (r + half) * sin).toFixed(2)}`);
    inner.push(`${(CENTER + (r - half) * cos).toFixed(2)} ${(CENTER + (r - half) * sin).toFixed(2)}`);
  }
  inner.reverse();
  return `M${outer.join(" L")} L${inner.join(" L")} Z`;
}

const PATH = brushPath();

export default function Enso({
  className = "h-8 w-8",
  dot = false,
}: {
  className?: string;
  /** A small vermilion seed in the middle. */
  dot?: boolean;
}) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <path d={PATH} fill="hsl(var(--primary))" opacity="0.92" />
      {dot && <circle cx="24" cy="24" r="2.6" fill="hsl(var(--shu))" opacity="0.85" />}
    </svg>
  );
}
