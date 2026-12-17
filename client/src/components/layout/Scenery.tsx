/**
 * SCENERY
 * =======
 * The quiet background behind every page (the pieces live in components/art):
 *
 *   day    a blossoming branch in the corner, faint hills along the bottom
 *   night  the same, plus still stars and a soft moon
 *   both   a few petals drifting down (can be turned off in Settings)
 *
 * Rules that keep it calm: it sits BEHIND everything and never takes clicks,
 * the colors are faint, and all motion stops when the computer asks for
 * reduced motion.
 */
import { useTheme } from "@/app/ThemeContext";
import CherryBranch from "@/components/art/CherryBranch";
import DistantHills from "@/components/art/DistantHills";
import FallingPetals from "@/components/art/FallingPetals";
import NightSky from "@/components/art/NightSky";

export default function Scenery() {
  const { theme, petals } = useTheme();
  const dark = theme === "dark";

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {dark && <NightSky />}
      <DistantHills />
      <CherryBranch
        glow={dark}
        className="branch-sway absolute -right-6 top-10 w-[min(40vw,460px)] opacity-55 dark:opacity-45"
      />
      {petals && <FallingPetals count={10} opacity={dark ? 0.35 : 0.5} />}
    </div>
  );
}
