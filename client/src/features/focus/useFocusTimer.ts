/**
 * FOCUS TIMER HOOK
 * ================
 * A Pomodoro-style timer: focus block -> short break -> focus block ...
 *
 * It stores the moment the block ENDS (not a counter), so the time stays
 * correct even if the window is minimized or the computer is busy.
 * When a focus block ends, `onFocusComplete(minutes)` is called so the
 * page can save the session.
 */
import { useCallback, useEffect, useRef, useState } from "react";

export type Phase = "focus" | "break";

export function useFocusTimer(options: {
  focusMinutes: number;
  breakMinutes: number;
  onFocusComplete: (minutes: number, startedAt: Date) => void;
}) {
  const { focusMinutes, breakMinutes } = options;
  const [phase, setPhase] = useState<Phase>("focus");
  const [endsAt, setEndsAt] = useState<number | null>(null); // null = paused
  const [remainingMs, setRemainingMs] = useState(focusMinutes * 60_000);
  const startedAtRef = useRef<Date | null>(null);
  const onCompleteRef = useRef(options.onFocusComplete);
  onCompleteRef.current = options.onFocusComplete;

  const phaseLengthMs = (phase === "focus" ? focusMinutes : breakMinutes) * 60_000;

  // When settings change while idle, show the new length.
  useEffect(() => {
    if (endsAt === null && !startedAtRef.current) setRemainingMs(phaseLengthMs);
  }, [phaseLengthMs, endsAt]);

  // Tick a few times a second while running.
  useEffect(() => {
    if (endsAt === null) return;
    const id = window.setInterval(() => {
      const left = endsAt - Date.now();
      if (left > 0) {
        setRemainingMs(left);
        return;
      }
      // Block finished.
      window.clearInterval(id);
      chime();
      if (phase === "focus") {
        onCompleteRef.current(focusMinutes, startedAtRef.current ?? new Date());
        notify("Focus block done", `Take a ${breakMinutes}-minute break.`);
        startPhase("break", breakMinutes);
      } else {
        notify("Break over", "Ready for the next focus block?");
        setPhase("focus");
        setEndsAt(null);
        setRemainingMs(focusMinutes * 60_000);
        startedAtRef.current = null;
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [endsAt, phase, focusMinutes, breakMinutes]);

  function startPhase(next: Phase, minutes: number) {
    setPhase(next);
    setRemainingMs(minutes * 60_000);
    setEndsAt(Date.now() + minutes * 60_000);
    startedAtRef.current = next === "focus" ? new Date() : null;
  }

  const start = useCallback(() => {
    if (Notification?.permission === "default") Notification.requestPermission().catch(() => {});
    if (!startedAtRef.current && phase === "focus") startedAtRef.current = new Date();
    setEndsAt(Date.now() + remainingMs);
  }, [remainingMs, phase]);

  const pause = useCallback(() => setEndsAt(null), []);

  const reset = useCallback(() => {
    setEndsAt(null);
    setPhase("focus");
    setRemainingMs(focusMinutes * 60_000);
    startedAtRef.current = null;
  }, [focusMinutes]);

  /** End a focus block early and still log the minutes done so far. */
  const finishEarly = useCallback(() => {
    if (phase !== "focus") return;
    const doneMinutes = Math.round((phaseLengthMs - remainingMs) / 60_000);
    if (doneMinutes >= 1) onCompleteRef.current(doneMinutes, startedAtRef.current ?? new Date());
    reset();
  }, [phase, phaseLengthMs, remainingMs, reset]);

  return {
    phase,
    running: endsAt !== null,
    remainingMs,
    progress: 1 - remainingMs / phaseLengthMs,
    start,
    pause,
    reset,
    finishEarly,
    skipBreak: reset,
  };
}

/** A soft two-note chime generated in the browser (no sound files needed). */
function chime() {
  try {
    const ctx = new AudioContext();
    [660, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.25);
      gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + i * 0.25 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.25 + 0.6);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.25);
      osc.stop(ctx.currentTime + i * 0.25 + 0.7);
    });
  } catch {
    /* audio not available */
  }
}

function notify(title: string, body: string) {
  try {
    if (Notification?.permission === "granted") new Notification(title, { body });
  } catch {
    /* notifications not available */
  }
}
