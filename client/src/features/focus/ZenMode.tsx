/**
 * ZEN MODE
 * ========
 * Full-screen focus: the painted landscape for the current time of day,
 * a large quiet timer, a few drifting petals, and nothing else.
 *
 *   - During a break, a breathing guide appears (in for 4 s, out for 4 s).
 *   - The controls fade away when the mouse is still, and return when it moves.
 *   - Keys: Space = start/pause, Esc = leave zen mode.
 *
 * The timer itself is owned by FocusPage (useFocusTimer); this only shows it.
 */
import { useTheme } from "@/app/ThemeContext";
import FallingPetals from "@/components/art/FallingPetals";
import Landscape from "@/components/art/Landscape";
import { SCENE_PALETTES, sceneFor, useTimeOfDay } from "@/components/art/timeOfDay";
import { cn } from "@/lib/utils";
import { Pause, Play, RotateCcw, Square, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { useFocusTimer } from "./useFocusTimer";

type Timer = ReturnType<typeof useFocusTimer>;

export default function ZenMode({
  timer,
  clock,
  subtitle,
  onExit,
}: {
  timer: Timer;
  clock: string;
  subtitle?: string;
  onExit: () => void;
}) {
  const { petals, theme } = useTheme();
  const scene = sceneFor(useTimeOfDay(), theme);
  const palette = SCENE_PALETTES[scene];
  const controlsVisible = useMouseActivity();
  const isBreak = timer.phase === "break";

  useZenKeys({ timer, onExit });
  useFullscreen();

  // Rendered straight into <body>, so no page animation or layout can box it in.
  return createPortal(
    <div className="fixed inset-0 z-[70] overflow-hidden" style={{ background: palette.sky[0] }}>
      <Landscape timeOfDay={scene} tall className="absolute inset-0 h-full w-full" />
      {/* A soft pool of light behind the timer, so it reads over any sky */}
      <div
        className="absolute inset-0"
        style={{ background: `radial-gradient(ellipse 42% 38% at 50% 40%, ${palette.scrim}B3, transparent 72%)` }}
      />
      {petals && <FallingPetals count={9} contained opacity={0.6} />}

      <div className="relative flex h-full flex-col items-center justify-center pb-[12vh] text-center" style={{ color: palette.ink }}>
        <p className="flex items-center gap-3 text-[11px] uppercase tracking-[0.35em]" style={{ color: palette.inkSoft }}>
          <span className="font-serif text-lg tracking-[0.2em] text-shu">{isBreak ? "休憩" : "集中"}</span>
          {isBreak ? "Rest" : "Focus"}
        </p>

        {isBreak && <BreathingGuide color={palette.ink} />}

        <p className="mt-4 font-serif text-[clamp(5rem,13vw,9.5rem)] font-medium leading-none tabular-nums tracking-wide">
          {clock}
        </p>

        {/* Progress as a single fine line */}
        <div className="mt-8 h-px w-64 overflow-hidden rounded-full" style={{ background: `${palette.inkSoft}40` }}>
          <div
            className="h-full transition-[width] duration-500 ease-linear"
            style={{ width: `${Math.max(0, Math.min(1, timer.progress)) * 100}%`, background: palette.ink }}
          />
        </div>

        {subtitle && (
          <p className="mt-5 font-serif text-base italic" style={{ color: palette.inkSoft }}>
            {subtitle}
          </p>
        )}
      </div>

      <div
        className={cn(
          "absolute inset-x-0 bottom-[7vh] flex justify-center gap-3 transition-opacity duration-700",
          controlsVisible || !timer.running ? "opacity-100" : "opacity-0"
        )}
      >
        <ZenButton label={timer.running ? "Pause (Space)" : "Start (Space)"} onClick={timer.running ? timer.pause : timer.start} ink={palette.ink} primary>
          {timer.running ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
        </ZenButton>
        {timer.phase === "focus" && timer.progress > 0 && (
          <ZenButton label="Finish and log" onClick={timer.finishEarly} ink={palette.ink}>
            <Square className="h-4 w-4" />
          </ZenButton>
        )}
        <ZenButton label="Reset" onClick={timer.reset} ink={palette.ink}>
          <RotateCcw className="h-4 w-4" />
        </ZenButton>
        <ZenButton label="Leave zen mode (Esc)" onClick={onExit} ink={palette.ink}>
          <X className="h-4 w-4" />
        </ZenButton>
      </div>
    </div>,
    document.body
  );
}

/** A circle that slowly swells and settles: breathe in as it grows, out as it shrinks. */
function BreathingGuide({ color }: { color: string }) {
  return (
    <div className="relative mt-8 flex h-28 w-28 items-center justify-center">
      <span className="breath-circle absolute inset-0 rounded-full" style={{ border: `1px solid ${color}55`, background: `${color}10` }} />
      <span className="breath-in absolute text-xs uppercase tracking-[0.3em]" style={{ color }}>
        in
      </span>
      <span className="breath-out absolute text-xs uppercase tracking-[0.3em]" style={{ color }}>
        out
      </span>
    </div>
  );
}

function ZenButton({
  label,
  onClick,
  ink,
  primary = false,
  children,
}: {
  label: string;
  onClick: () => void;
  ink: string;
  primary?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "flex items-center justify-center rounded-full backdrop-blur-md transition-all duration-300 hover:scale-105",
        primary ? "h-14 w-14" : "h-11 w-11 self-center"
      )}
      style={{ color: ink, background: `${ink}${primary ? "26" : "14"}`, border: `1px solid ${ink}33` }}
    >
      {children}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

/** True while the mouse has moved in the last 2.5 seconds. */
function useMouseActivity() {
  const [active, setActive] = useState(true);
  const timeout = useRef<number | undefined>(undefined);
  useEffect(() => {
    const wake = () => {
      setActive(true);
      window.clearTimeout(timeout.current);
      timeout.current = window.setTimeout(() => setActive(false), 2500);
    };
    wake();
    window.addEventListener("mousemove", wake);
    window.addEventListener("keydown", wake);
    return () => {
      window.removeEventListener("mousemove", wake);
      window.removeEventListener("keydown", wake);
      window.clearTimeout(timeout.current);
    };
  }, []);
  return active;
}

function useZenKeys({ timer, onExit }: { timer: Timer; onExit: () => void }) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onExit();
      if (event.key === " ") {
        event.preventDefault();
        if (timer.running) timer.pause();
        else timer.start();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [timer, onExit]);
}

/** Go full screen while zen mode is open (quietly skipped if not allowed). */
function useFullscreen() {
  useEffect(() => {
    document.documentElement.requestFullscreen?.().catch(() => {});
    return () => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);
}
