import { describe, expect, it } from "vitest";
import { computeFocusStats } from "./focusStats";

describe("computeFocusStats", () => {
  const now = new Date(2026, 1, 10, 15, 0); // Feb 10, local time
  const at = (day: number) => new Date(2026, 1, day, 10, 0).toISOString();

  it("totals today, the week and per course", () => {
    const stats = computeFocusStats(
      [
        { minutes: 25, startedAt: at(10), courseId: 1 },
        { minutes: 25, startedAt: at(10), courseId: 2 },
        { minutes: 50, startedAt: at(8), courseId: 1 },
        { minutes: 99, startedAt: at(1), courseId: 1 }, // outside the week
      ],
      now
    );
    expect(stats.todayMinutes).toBe(50);
    expect(stats.weekMinutes).toBe(100);
    expect(stats.minutesByCourse.get(1)).toBe(174);
  });

  it("counts a streak that ended yesterday", () => {
    const stats = computeFocusStats(
      [9, 8, 7].map(day => ({ minutes: 10, startedAt: at(day), courseId: null })),
      now
    );
    expect(stats.streakDays).toBe(3);
  });
});
