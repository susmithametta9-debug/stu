import { describe, expect, it } from "vitest";
import { newCardSchedule, parseCardLines, scheduleReview } from "./spacedRepetition";

const now = new Date("2026-02-01T12:00:00Z");

describe("scheduleReview", () => {
  it("brings a forgotten card back in 10 minutes", () => {
    const next = scheduleReview(newCardSchedule(now), "again", now);
    expect(new Date(next.dueAt).getTime() - now.getTime()).toBe(10 * 60 * 1000);
    expect(next.lapses).toBe(1);
  });

  it("grows the interval 1d -> 3d -> 7.5d when rated good", () => {
    let card = newCardSchedule(now);
    card = scheduleReview(card, "good", now);
    expect(card.intervalDays).toBe(1);
    card = scheduleReview(card, "good", now);
    expect(card.intervalDays).toBe(3);
    card = scheduleReview(card, "good", now);
    expect(card.intervalDays).toBe(7.5);
  });

  it("never lets ease fall below 1.3", () => {
    let card = newCardSchedule(now);
    for (let i = 0; i < 20; i++) card = scheduleReview(card, "again", now);
    expect(card.ease).toBe(1.3);
  });
});

describe("parseCardLines", () => {
  it("reads :: and tab separated lines and skips the rest", () => {
    expect(parseCardLines("E[X] :: weighted average\nno separator\nVar\tE[X^2]-E[X]^2")).toEqual([
      { front: "E[X]", back: "weighted average" },
      { front: "Var", back: "E[X^2]-E[X]^2" },
    ]);
  });
});
