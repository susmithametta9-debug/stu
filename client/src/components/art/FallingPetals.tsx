/**
 * FALLING PETALS
 * ==============
 * A few sakura petals drifting down on the breeze. Each one gets its own
 * random size, path, speed and delay (CSS animation `.petal` in index.css).
 *
 *   <FallingPetals count={11} />                  across the whole window
 *   <FallingPetals count={6} contained />         inside the parent box only
 */
import { cn } from "@/lib/utils";
import { useMemo, type CSSProperties } from "react";

export default function FallingPetals({
  count,
  contained = false,
  opacity = 0.6,
}: {
  count: number;
  contained?: boolean;
  opacity?: number;
}) {
  const styles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const size = 9 + Math.random() * 9;
        return {
          left: `${10 + Math.random() * 95}%`,
          width: size,
          height: size * 0.82,
          "--duration": `${(contained ? 14 : 22) + Math.random() * 18}s`,
          "--delay": `${-Math.random() * 40 + i * 0.3}s`,
          "--drift": `${-(12 + Math.random() * 28)}vw`,
          "--petal-opacity": `${opacity + Math.random() * 0.25}`,
        } as CSSProperties;
      }),
    [count, contained, opacity]
  );

  return (
    <div aria-hidden className={cn("pointer-events-none inset-0 overflow-hidden", contained ? "absolute" : "fixed")}>
      {styles.map((style, i) => (
        <Petal key={i} style={style} />
      ))}
    </div>
  );
}

/** One petal: rounded, with the little notch at the tip. */
function Petal({ style }: { style: CSSProperties }) {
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
