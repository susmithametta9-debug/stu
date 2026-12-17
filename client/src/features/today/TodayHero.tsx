/**
 * TODAY HERO
 * ==========
 * The window onto the garden at the top of Today: a painted landscape that
 * follows the real time of day, with the greeting, the date, the day's
 * quiet thought, and a one-line summary written over the sky.
 */
import FallingPetals from "@/components/art/FallingPetals";
import Landscape from "@/components/art/Landscape";
import { greetingFor, SCENE_PALETTES, sceneFor, useTimeOfDay } from "@/components/art/timeOfDay";
import { useTheme } from "@/app/ThemeContext";
import { format } from "date-fns";
import { quietThoughtForToday } from "./quietThoughts";

export default function TodayHero({ name, summary }: { name: string; summary: string }) {
  const greeting = greetingFor();
  const { petals, theme } = useTheme();
  const scene = sceneFor(useTimeOfDay(), theme);
  const palette = SCENE_PALETTES[scene];

  return (
    <section className="relative h-[300px] overflow-hidden rounded-[28px] shadow-[0_20px_50px_-28px_hsl(var(--foreground)/0.45)] ring-1 ring-border/60">
      <Landscape timeOfDay={scene} className="absolute inset-0 h-full w-full" />
      {/* A soft wash behind the words, so they read clearly over the sky */}
      <div
        className="absolute inset-0"
        style={{ background: `linear-gradient(100deg, ${palette.scrim}D9 0%, ${palette.scrim}80 34%, transparent 62%)` }}
      />
      {petals && <FallingPetals count={6} contained opacity={0.55} />}

      <div className="relative flex h-full max-w-[640px] flex-col justify-center px-8 sm:px-11">
        <p className="flex items-center gap-3 text-[11px] uppercase tracking-[0.28em]" style={{ color: palette.inkSoft }}>
          <span className="font-serif text-base tracking-normal text-shu">{greeting.kanji}</span>
          {format(new Date(), "EEEE, MMMM d")}
        </p>
        <h1
          className="mt-3 font-serif text-[2.35rem] font-medium leading-[1.15] tracking-wide sm:text-[2.75rem]"
          style={{ color: palette.ink }}
        >
          {greeting.text}, {name}
        </h1>
        <p className="mt-3 font-serif text-[1.05rem] italic" style={{ color: palette.inkSoft }}>
          {quietThoughtForToday()}
        </p>
        <p className="mt-6 text-sm" style={{ color: palette.inkSoft }}>
          {summary}
        </p>
      </div>
    </section>
  );
}
