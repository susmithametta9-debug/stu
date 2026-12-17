import { describe, expect, it } from "vitest";
import { computeCourseGrade, computeGpa, letterFor, requiredScoreForTarget } from "./grades";

const categories = [
  { id: 1, name: "Exams", weight: 60 },
  { id: 2, name: "Homework", weight: 40 },
];

describe("computeCourseGrade", () => {
  it("uses total points when a course has no categories", () => {
    const result = computeCourseGrade([], [
      { categoryId: null, score: 45, maxScore: 50 },
      { categoryId: null, score: 40, maxScore: 50 },
    ]);
    expect(result.percent).toBeCloseTo(85);
  });

  it("weights categories and ignores ungraded items", () => {
    const result = computeCourseGrade(categories, [
      { categoryId: 1, score: 80, maxScore: 100 },
      { categoryId: 2, score: 100, maxScore: 100 },
      { categoryId: 1, score: null, maxScore: 100 },
    ]);
    // 0.6 * 80 + 0.4 * 100 = 88
    expect(result.percent).toBeCloseTo(88);
    expect(result.ungradedCount).toBe(1);
  });

  it("re-normalises when a category has no scores yet", () => {
    const result = computeCourseGrade(categories, [{ categoryId: 2, score: 9, maxScore: 10 }]);
    expect(result.percent).toBeCloseTo(90);
  });

  it("drops the lowest scores in a category", () => {
    const result = computeCourseGrade([{ id: 1, name: "Quizzes", weight: 1, dropLowest: 1 }], [
      { categoryId: 1, score: 2, maxScore: 10 },
      { categoryId: 1, score: 10, maxScore: 10 },
    ]);
    expect(result.percent).toBeCloseTo(100);
  });

  it("returns null when nothing is graded", () => {
    expect(computeCourseGrade(categories, []).percent).toBeNull();
  });
});

describe("requiredScoreForTarget", () => {
  it("finds the score needed on the final", () => {
    const items = [
      { categoryId: 1, score: 70, maxScore: 100 },
      { categoryId: 1, score: null, maxScore: 100 }, // final
      { categoryId: 2, score: 100, maxScore: 100 },
    ];
    // Exams avg needs x where 0.6 * (70 + x) / 2 + 40 = 90 -> x = 96.67
    expect(requiredScoreForTarget(categories, items, 90)).toBeCloseTo(96.67, 1);
  });

  it("reports Infinity when the target cannot be reached", () => {
    const items = [
      { categoryId: null, score: 0, maxScore: 1000 },
      { categoryId: null, score: null, maxScore: 10 },
    ];
    expect(requiredScoreForTarget([], items, 90)).toBe(Infinity);
  });

  it("returns null when everything is graded", () => {
    expect(requiredScoreForTarget([], [{ categoryId: null, score: 5, maxScore: 10 }], 90)).toBeNull();
  });
});

describe("letters and GPA", () => {
  it("maps percents to letters", () => {
    expect(letterFor(95).letter).toBe("A");
    expect(letterFor(90).letter).toBe("A-");
    expect(letterFor(59.9).letter).toBe("F");
  });

  it("computes a credit-weighted GPA", () => {
    const gpa = computeGpa([
      { credits: 4, percent: 95 }, // A 4.0
      { credits: 3, percent: 84 }, // B 3.0
      { credits: 3, percent: null }, // skipped
    ]);
    expect(gpa).toBeCloseTo((16 + 9) / 7);
  });
});
