/**
 * FOCUS STATS
 * ===========
 * Turns a list of finished focus sessions into numbers worth showing:
 * minutes today, this week, a daily streak, and time per course.
 * Days are measured in the student's local time zone.
 */

export interface FocusSessionInput {
  minutes: number;
  startedAt: string; // ISO
  courseId: number | null;
}

export interface FocusStats {
  todayMinutes: number;
  weekMinutes: number; // last 7 days including today
  streakDays: number; // consecutive days with focus, ending today or yesterday
  lastSevenDays: { day: string; minutes: number }[]; // oldest first
  minutesByCourse: Map<number | null, number>;
}

/** "2026-02-03" in local time. */
export function localDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function computeFocusStats(sessions: FocusSessionInput[], now = new Date()): FocusStats {
  const minutesByDay = new Map<string, number>();
  const minutesByCourse = new Map<number | null, number>();
  for (const s of sessions) {
    const day = localDayKey(new Date(s.startedAt));
    minutesByDay.set(day, (minutesByDay.get(day) ?? 0) + s.minutes);
    minutesByCourse.set(s.courseId, (minutesByCourse.get(s.courseId) ?? 0) + s.minutes);
  }

  const lastSevenDays = [];
  for (let offset = 6; offset >= 0; offset--) {
    const day = localDayKey(addDays(now, -offset));
    lastSevenDays.push({ day, minutes: minutesByDay.get(day) ?? 0 });
  }

  // Streak: count back from today (or from yesterday if nothing yet today).
  let streakDays = 0;
  let cursor = minutesByDay.has(localDayKey(now)) ? now : addDays(now, -1);
  while (minutesByDay.has(localDayKey(cursor))) {
    streakDays++;
    cursor = addDays(cursor, -1);
  }

  return {
    todayMinutes: minutesByDay.get(localDayKey(now)) ?? 0,
    weekMinutes: lastSevenDays.reduce((t, d) => t + d.minutes, 0),
    streakDays,
    lastSevenDays,
    minutesByCourse,
  };
}
