/**
 * SCENERY
 * =======
 * The quiet atmosphere behind every page (the pieces live in components/art):
 *
 *   day    warm light in the corner, faint hills along the bottom
 *   night  a moon halo high on the right, the same hills in indigo
 *   both   a few petals drifting down (can be turned off in Settings)
 *
 * Rules that keep it calm: it sits BEHIND everything and never takes clicks,
 * nothing here has hard edges or sits where content goes, and all motion
 * stops when the computer asks for reduced motion. (The detailed painting
 * lives in one place only: the landscape on the Today page.)
 */
import { useTheme } from "@/app/ThemeContext";
import DistantHills from "@/components/art/DistantHills";
import FallingPetals from "@/components/art/FallingPetals";

export default function Scenery() {
  const { theme, petals } = useTheme();
  const dark = theme === "dark";

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* moon halo (night) / afternoon light (day), never behind the text */}
      <div
        className="absolute -right-[22rem] -top-[26rem] h-[60rem] w-[60rem] rounded-full"
        style={{
          background: dark
            ? "radial-gradient(closest-side, hsl(42 60% 86% / 0.07), hsl(260 40% 60% / 0.035) 50%, transparent)"
            : "radial-gradient(closest-side, hsl(348 80% 92% / 0.75), hsl(40 80% 94% / 0.35) 55%, transparent)",
        }}
      />
      <DistantHills />
      {petals && <FallingPetals count={9} opacity={dark ? 0.32 : 0.5} />}
    </div>
  );
}
