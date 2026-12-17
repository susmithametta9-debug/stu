/**
 * LANDSCAPE
 * =========
 * A painted Japanese spring scene, drawn entirely in SVG (no image files):
 *
 *   sky -> stars (night) -> sun or moon -> Mt. Fuji -> far ridges -> mist
 *   -> hills with sakura groves and a pagoda -> mist -> a still lake that
 *   reflects the sun or moon -> the near bank -> a cherry tree
 *
 * Painted back to front, like layers of paper in a diorama. Colors come
 * from the time of day (timeOfDay.ts), so the scene matches the real sky.
 *
 * Used by the Today hero and the Focus zen mode.
 *
 *   <Landscape timeOfDay="dusk" />            wide banner (crops to fit)
 *   <Landscape timeOfDay="night" tall />      full screen (adds more sky)
 *
 * The only motion is the mist drifting and a few stars twinkling, both
 * very slow, and both stop when the computer asks for reduced motion.
 */
import { useId, useMemo } from "react";
import { SCENE_PALETTES, type Scene, type ScenePalette } from "./timeOfDay";

const WIDTH = 1600;
const HEIGHT = 500;
/** The sun and moon sit just right of Fuji, clear of any text on the left. */
const SUN_X = 1080;
/** Extra sky added above the scene in tall mode, so full screens aren't cropped. */
const EXTRA_SKY = 420;

export default function Landscape({
  timeOfDay,
  tall = false,
  className,
}: {
  timeOfDay: Scene;
  tall?: boolean;
  className?: string;
}) {
  const palette = SCENE_PALETTES[timeOfDay];
  const id = useId().replace(/:/g, "");
  const top = tall ? -EXTRA_SKY : 0;
  const night = timeOfDay === "night";

  return (
    <svg
      viewBox={`0 ${top} ${WIDTH} ${HEIGHT - top}`}
      preserveAspectRatio="xMidYMax slice"
      className={className}
      aria-hidden
    >
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={palette.sky[0]} />
          <stop offset="0.55" stopColor={palette.sky[1]} />
          <stop offset="1" stopColor={palette.sky[2]} />
        </linearGradient>
        {/* Water mirrors the sky: horizon color at the top, deeper sky below. */}
        <linearGradient id={`${id}-lake`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={palette.sky[1]} />
          <stop offset="1" stopColor={palette.sky[0]} />
        </linearGradient>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor={palette.glow} stopOpacity={night ? 0.45 : 0.75} />
          <stop offset="1" stopColor={palette.glow} stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}-blur`} x="-20%" y="-100%" width="140%" height="300%">
          <feGaussianBlur stdDeviation="16" />
        </filter>
        <filter id={`${id}-bloom`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="5" result="soft" />
          <feMerge>
            <feMergeNode in="soft" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <rect x="0" y={top} width={WIDTH} height={HEIGHT - top} fill={`url(#${id}-sky)`} />
      {night && <Stars top={top} />}
      <Celestial timeOfDay={timeOfDay} palette={palette} glowId={`${id}-glow`} tall={tall} />
      <Mountains palette={palette} />
      <Mist y={338} palette={palette} blurId={`${id}-blur`} opacity={night ? 0.35 : 0.8} slow />
      <Hills palette={palette} />
      <Mist y={428} palette={palette} blurId={`${id}-blur`} opacity={night ? 0.3 : 0.7} />
      <Lake palette={palette} lakeId={`${id}-lake`} timeOfDay={timeOfDay} />
      <path
        d="M 960 500 C 1050 474, 1180 448, 1320 442 C 1440 437, 1540 440, 1600 437 V 500 Z"
        fill={palette.nearHills}
      />
      <CherryTree palette={palette} bloomId={night ? `${id}-bloom` : undefined} />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Layers
// ---------------------------------------------------------------------------

function Stars({ top }: { top: number }) {
  const stars = useMemo(() => {
    const random = seededRandom(7);
    return Array.from({ length: 90 }, (_, i) => ({
      x: random() * WIDTH,
      y: top + random() * (300 - top),
      r: 0.5 + random() * 1.3,
      opacity: 0.25 + random() * 0.65,
      twinkle: i % 9 === 0,
      delay: random() * 6,
    }));
  }, [top]);
  return (
    <g fill="#F6F1E2">
      {stars.map((star, i) => (
        <circle
          key={i}
          cx={star.x}
          cy={star.y}
          r={star.r}
          opacity={star.opacity}
          className={star.twinkle ? "twinkle" : undefined}
          style={star.twinkle ? { animationDelay: `${star.delay}s` } : undefined}
        />
      ))}
    </g>
  );
}

/** The sun (low at dawn and dusk) or the moon. */
function Celestial({
  timeOfDay,
  palette,
  glowId,
  tall,
}: {
  timeOfDay: Scene;
  palette: ScenePalette;
  glowId: string;
  tall: boolean;
}) {
  const lift = tall ? -170 : 0;
  const place = {
    dawn: { x: SUN_X, y: 300, r: 50 },
    day: { x: SUN_X, y: 226 + lift, r: 34 },
    dusk: { x: SUN_X, y: 282, r: 58 },
    night: { x: SUN_X, y: 222 + lift, r: 28 },
    moonlight: { x: SUN_X, y: 214 + lift, r: 30 },
  }[timeOfDay];
  const moon = timeOfDay === "night" || timeOfDay === "moonlight";

  return (
    <g>
      <circle cx={place.x} cy={place.y} r={place.r * 4.5} fill={`url(#${glowId})`} />
      <circle cx={place.x} cy={place.y} r={place.r} fill={palette.light} opacity={timeOfDay === "day" ? 0.9 : 1} />
      {moon && (
        // Faint maria, so it reads as the moon and not a lamp.
        <g fill="#D9D0B4" opacity={timeOfDay === "night" ? 0.45 : 0.3}>
          <circle cx={place.x - 10} cy={place.y - 8} r="8" />
          <circle cx={place.x + 9} cy={place.y + 6} r="6" />
          <circle cx={place.x - 4} cy={place.y + 13} r="4" />
        </g>
      )}
    </g>
  );
}

function Mountains({ palette }: { palette: ScenePalette }) {
  return (
    <g>
      {/* Mt. Fuji, the farthest and palest */}
      <path
        d="M 600 352 C 740 312, 860 232, 935 180 Q 960 162 985 180 C 1060 232, 1180 312, 1320 352 Z"
        fill={palette.fuji}
      />
      <path
        d="M 911 198 Q 935 174 960 166 Q 985 174 1009 198 L 997 206 L 987 197 L 975 212 L 962 200 L 950 214 L 938 200 L 925 208 Z"
        fill={palette.snow}
      />
      {/* Far ridges */}
      <path
        d="M0 330 C 100 305, 200 296, 300 312 C 400 328, 480 304, 580 318 C 680 332, 760 322, 860 336 C 960 350, 1080 330, 1180 338 C 1300 346, 1420 322, 1600 330 V 500 H 0 Z"
        fill={palette.farMountains}
      />
    </g>
  );
}

/** A soft band of mist that drifts very slowly, like a breeze moving it. */
function Mist({
  y,
  palette,
  blurId,
  opacity,
  slow = false,
}: {
  y: number;
  palette: ScenePalette;
  blurId: string;
  opacity: number;
  slow?: boolean;
}) {
  return (
    <g filter={`url(#${blurId})`} opacity={opacity} className={slow ? "mist-drift-slow" : "mist-drift"}>
      <ellipse cx="300" cy={y} rx="420" ry="22" fill={palette.mist} />
      <ellipse cx="900" cy={y + 8} rx="380" ry="18" fill={palette.mist} />
      <ellipse cx="1420" cy={y - 4} rx="360" ry="20" fill={palette.mist} />
    </g>
  );
}

function Hills({ palette }: { palette: ScenePalette }) {
  return (
    <g>
      <path
        d="M0 386 C 140 352, 290 356, 420 372 C 540 386, 640 360, 780 364 C 920 368, 1040 382, 1180 374 C 1320 366, 1460 380, 1600 372 V 500 H 0 Z"
        fill={palette.hills}
      />
      <SakuraGroves palette={palette} />
      <Pagoda x={560} y={380} color={palette.nearHills} />
    </g>
  );
}

/** Distant cherry groves: soft pink dots gathered along the ridge. */
function SakuraGroves({ palette }: { palette: ScenePalette }) {
  const dots = useMemo(() => {
    const random = seededRandom(11);
    const groves = [
      [140, 364, 60], [300, 366, 40], [800, 366, 70], [1090, 378, 50],
    ];
    // Each grove is a soft dome: taller in the middle, thinning at the edges.
    return groves.flatMap(([x, y, spread]) =>
      Array.from({ length: Math.round(spread / 1.6) }, () => {
        const across = random() * 2 - 1;
        const height = Math.sqrt(1 - across * across) * spread * 0.32;
        return {
          x: x + across * spread * 0.6,
          y: y - random() * height,
          r: 2.5 + random() * 3.5,
          color: palette.blossoms[random() < 0.5 ? 1 : 2],
          opacity: 0.45 + random() * 0.45,
        };
      })
    );
  }, [palette]);
  return (
    <g>
      {dots.map((dot, i) => (
        <circle key={i} cx={dot.x} cy={dot.y} r={dot.r} fill={dot.color} opacity={dot.opacity} />
      ))}
    </g>
  );
}

/** A still lake: the sky reflected, a shimmering path of light, floating petals. */
function Lake({ palette, lakeId, timeOfDay }: { palette: ScenePalette; lakeId: string; timeOfDay: Scene }) {
  const shimmer = useMemo(() => {
    const random = seededRandom(5);
    return Array.from({ length: 14 }, (_, i) => ({
      y: 438 + i * 4.4,
      width: (timeOfDay === "day" ? 40 : 70) * (1 - i / 22) * (0.6 + random() * 0.6),
      offset: (random() - 0.5) * 18,
    }));
  }, [timeOfDay]);
  const floating = [[260, 462], [420, 476], [610, 454], [700, 488], [880, 470], [150, 490], [990, 458]];
  return (
    <g>
      <rect x="0" y="432" width={WIDTH} height="68" fill={`url(#${lakeId})`} />
      <rect x="0" y="432" width={WIDTH} height="68" fill={palette.hills} opacity="0.18" />
      <rect x="0" y="432" width={WIDTH} height="1.5" fill={palette.mist} opacity="0.7" />
      <g fill={palette.light} opacity={timeOfDay === "night" ? 0.7 : 0.55} className="shimmer">
        {shimmer.map((line, i) => (
          <rect key={i} x={SUN_X - line.width / 2 + line.offset} y={line.y} width={line.width} height="1.6" rx="0.8" />
        ))}
      </g>
      <g fill={palette.blossoms[1]} opacity="0.85">
        {floating.map(([x, y], i) => (
          <ellipse key={i} cx={x} cy={y} rx="4.5" ry="1.8" />
        ))}
      </g>
    </g>
  );
}

/** A small three-roofed pagoda on the hill, in silhouette. */
function Pagoda({ x, y, color }: { x: number; y: number; color: string }) {
  const tiers = [0, 1, 2];
  return (
    <g transform={`translate(${x} ${y}) scale(1.25)`} fill={color} opacity="0.85">
      <rect x="-14" y="-6" width="28" height="6" />
      {tiers.map(tier => {
        const base = -6 - tier * 17;
        const body = 14 - tier * 3;
        const roof = 26 - tier * 5;
        return (
          <g key={tier}>
            <rect x={-body / 2} y={base - 10} width={body} height="10" />
            <path
              d={`M ${-roof} ${base - 9} Q 0 ${base - 17} ${roof} ${base - 9} L ${roof + 3} ${base - 13} Q 0 ${base - 22} ${-roof - 3} ${base - 13} Z`}
            />
          </g>
        );
      })}
      <rect x="-1" y="-78" width="2" height="18" />
    </g>
  );
}

/** A cherry tree on the right, its blossoms painted as soft clouds of petals. */
function CherryTree({ palette, bloomId }: { palette: ScenePalette; bloomId?: string }) {
  const blossoms = useMemo(() => paintBlossoms(palette), [palette]);
  return (
    <g>
      <g fill="none" stroke={palette.tree} strokeLinecap="round">
        <path d="M 1440 520 C 1430 430, 1400 340, 1388 268" strokeWidth="30" />
        <path d="M 1390 272 C 1340 230, 1290 186, 1250 170 S 1160 130, 1110 120" strokeWidth="14" />
        <path d="M 1392 262 C 1405 210, 1430 150, 1468 70" strokeWidth="12" />
        <path d="M 1404 290 C 1450 250, 1520 222, 1610 204" strokeWidth="12" />
        <path d="M 1252 172 C 1236 190, 1222 202, 1206 214" strokeWidth="6" />
        <path d="M 1420 196 C 1380 150, 1360 100, 1350 64" strokeWidth="6" />
        <path d="M 1500 230 C 1520 190, 1540 150, 1534 112" strokeWidth="6" />
      </g>
      <g filter={bloomId ? `url(#${bloomId})` : undefined}>
        {blossoms.dots.map((b, i) => (
          <circle key={i} cx={b.x} cy={b.y} r={b.r} fill={b.color} opacity={b.opacity} />
        ))}
        {blossoms.flowers.map((f, i) => (
          <Flower key={i} x={f.x} y={f.y} size={f.size} rotate={f.rotate} color={palette.blossoms[0]} />
        ))}
      </g>
      {/* A few fallen petals on the grass */}
      <g fill={palette.blossoms[1]} opacity="0.8">
        {[[1290, 466], [1330, 478], [1372, 462], [1500, 470], [1250, 484], [1550, 482]].map(([x, y], i) => (
          <ellipse key={i} cx={x} cy={y} rx="4" ry="2" />
        ))}
      </g>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const BLOSSOM_CLUSTERS = [
  { x: 1110, y: 116, rx: 78, ry: 42, count: 46 },
  { x: 1205, y: 152, rx: 88, ry: 52, count: 54 },
  { x: 1300, y: 128, rx: 96, ry: 58, count: 60 },
  { x: 1352, y: 62, rx: 66, ry: 38, count: 36 },
  { x: 1462, y: 72, rx: 88, ry: 52, count: 52 },
  { x: 1535, y: 116, rx: 70, ry: 48, count: 42 },
  { x: 1408, y: 186, rx: 78, ry: 48, count: 46 },
  { x: 1560, y: 196, rx: 82, ry: 52, count: 48 },
  { x: 1212, y: 216, rx: 46, ry: 28, count: 22 },
];

/**
 * Blossom is painted in two passes:
 *   1. many small soft dots per cluster, darker ones first, light on top
 *   2. a sprinkle of tiny five-petal flowers, so up close it reads as sakura
 */
function paintBlossoms(palette: ScenePalette) {
  const random = seededRandom(42);
  const dots: { x: number; y: number; r: number; color: string; opacity: number; shade: number }[] = [];
  const flowers: { x: number; y: number; size: number; rotate: number }[] = [];
  for (const cluster of BLOSSOM_CLUSTERS) {
    for (let i = 0; i < cluster.count * 2.2; i++) {
      // Points crowd toward the middle of each cluster, like real blossom.
      const angle = random() * Math.PI * 2;
      const distance = Math.sqrt(random()) * 1.0;
      const roll = random();
      const shade = roll < 0.3 ? 2 : roll < 0.7 ? 1 : 0;
      dots.push({
        x: cluster.x + Math.cos(angle) * cluster.rx * distance,
        y: cluster.y + Math.sin(angle) * cluster.ry * distance,
        r: 3 + random() * 7 * (1 - distance * 0.4),
        color: palette.blossoms[shade],
        opacity: 0.55 + random() * 0.4,
        shade,
      });
    }
    for (let i = 0; i < cluster.count / 6; i++) {
      const angle = random() * Math.PI * 2;
      const distance = Math.sqrt(random()) * 0.85;
      flowers.push({
        x: cluster.x + Math.cos(angle) * cluster.rx * distance,
        y: cluster.y + Math.sin(angle) * cluster.ry * distance,
        size: 4 + random() * 3,
        rotate: random() * 72,
      });
    }
  }
  return { dots: dots.sort((a, b) => b.shade - a.shade), flowers };
}

/** One tiny five-petal sakura flower. */
function Flower({ x, y, size, rotate, color }: { x: number; y: number; size: number; rotate: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      {[0, 72, 144, 216, 288].map(angle => (
        <ellipse key={angle} cx="0" cy={-size * 0.62} rx={size * 0.42} ry={size * 0.62} transform={`rotate(${angle})`} fill={color} />
      ))}
      <circle r={size * 0.22} fill="#E7B24F" opacity="0.9" />
    </g>
  );
}

/** Same "random" numbers every time, so the painting never changes. */
function seededRandom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
