/**
 * GRADE MATH
 * ==========
 * Pure functions (no database, no React) so both the server and the UI can
 * use them, and so they are easy to test (see grades.test.ts).
 *
 * Two ways a course can be graded:
 *   1. Weighted categories  e.g. Exams 50%, Homework 30%, Quizzes 20%.
 *      Each category's percent = points earned / points possible
 *      (after dropping its lowest N scores). The course percent is the
 *      weighted average over categories that have at least one score.
 *   2. Total points         used when a course has no categories.
 *
 * An item with score = null is "not graded yet". It is ignored for the
 * current grade, but the what-if solver fills it in.
 */

export interface GradeCategoryInput {
  id: number;
  name: string;
  weight: number; // any positive number; weights are normalised
  dropLowest?: number | null;
}

export interface GradeItemInput {
  id?: number;
  categoryId: number | null;
  score: number | null; // null = not graded yet
  maxScore: number;
}

export interface CategoryResult {
  categoryId: number;
  name: string;
  weight: number;
  percent: number | null; // null when nothing graded yet
  earned: number;
  possible: number;
}

export interface CourseGradeResult {
  percent: number | null; // 0..100+, null when nothing graded yet
  categories: CategoryResult[];
  gradedCount: number;
  ungradedCount: number;
}

// ---------------------------------------------------------------------------
// Current grade
// ---------------------------------------------------------------------------

export function computeCourseGrade(
  categories: GradeCategoryInput[],
  items: GradeItemInput[]
): CourseGradeResult {
  const graded = items.filter(i => i.score !== null && i.maxScore > 0);
  const result: CourseGradeResult = {
    percent: null,
    categories: [],
    gradedCount: graded.length,
    ungradedCount: items.length - graded.length,
  };

  if (categories.length === 0) {
    const earned = sum(graded.map(i => i.score!));
    const possible = sum(graded.map(i => i.maxScore));
    result.percent = possible > 0 ? (earned / possible) * 100 : null;
    return result;
  }

  let weightedTotal = 0;
  let weightUsed = 0;
  for (const category of categories) {
    const inCategory = graded.filter(i => i.categoryId === category.id);
    const kept = dropLowestScores(inCategory, category.dropLowest ?? 0);
    const earned = sum(kept.map(i => i.score!));
    const possible = sum(kept.map(i => i.maxScore));
    const percent = possible > 0 ? (earned / possible) * 100 : null;

    result.categories.push({
      categoryId: category.id,
      name: category.name,
      weight: category.weight,
      percent,
      earned,
      possible,
    });

    if (percent !== null && category.weight > 0) {
      weightedTotal += percent * category.weight;
      weightUsed += category.weight;
    }
  }
  result.percent = weightUsed > 0 ? weightedTotal / weightUsed : null;
  return result;
}

/** Remove the `count` lowest-percentage items (never removes all of them). */
function dropLowestScores(items: GradeItemInput[], count: number): GradeItemInput[] {
  if (count <= 0 || items.length <= 1) return items;
  const safeCount = Math.min(count, items.length - 1);
  const byPercent = [...items].sort(
    (a, b) => a.score! / a.maxScore - b.score! / b.maxScore
  );
  return byPercent.slice(safeCount);
}

// ---------------------------------------------------------------------------
// "What do I need?" solver
// ---------------------------------------------------------------------------

/**
 * What percentage must the student score on EVERY ungraded item to finish
 * the course at `targetPercent`?
 *
 * Returns
 *   number   the required percent (may be above 100 = not reachable)
 *   null     there are no ungraded items, so nothing can change
 *
 * Method: fill every ungraded item with p%, compute the final grade, and
 * binary-search p. The final grade only goes up as p goes up, so binary
 * search always finds the answer.
 */
export function requiredScoreForTarget(
  categories: GradeCategoryInput[],
  items: GradeItemInput[],
  targetPercent: number
): number | null {
  const ungraded = items.filter(i => i.score === null && i.maxScore > 0);
  if (ungraded.length === 0) return null;

  const finalGradeIf = (p: number) =>
    computeCourseGrade(
      categories,
      items.map(i => (i.score === null ? { ...i, score: (p / 100) * i.maxScore } : i))
    ).percent ?? 0;

  let low = 0;
  let high = 300; // allows answers like "you would need 140%"
  if (finalGradeIf(low) >= targetPercent) return 0;
  if (finalGradeIf(high) < targetPercent) return Infinity;
  for (let step = 0; step < 50; step++) {
    const mid = (low + high) / 2;
    if (finalGradeIf(mid) >= targetPercent) high = mid;
    else low = mid;
  }
  return high;
}

// ---------------------------------------------------------------------------
// Letter grades and GPA (standard US 4.0 scale)
// ---------------------------------------------------------------------------

export const LETTER_SCALE = [
  { letter: "A", min: 93, points: 4.0 },
  { letter: "A-", min: 90, points: 3.67 },
  { letter: "B+", min: 87, points: 3.33 },
  { letter: "B", min: 83, points: 3.0 },
  { letter: "B-", min: 80, points: 2.67 },
  { letter: "C+", min: 77, points: 2.33 },
  { letter: "C", min: 73, points: 2.0 },
  { letter: "C-", min: 70, points: 1.67 },
  { letter: "D+", min: 67, points: 1.33 },
  { letter: "D", min: 63, points: 1.0 },
  { letter: "D-", min: 60, points: 0.67 },
  { letter: "F", min: 0, points: 0 },
] as const;

export function letterFor(percent: number) {
  return LETTER_SCALE.find(step => percent >= step.min) ?? LETTER_SCALE[LETTER_SCALE.length - 1];
}

/** Credit-weighted GPA. Courses with no grade yet are skipped. */
export function computeGpa(courses: { credits: number; percent: number | null }[]): number | null {
  const counted = courses.filter(c => c.percent !== null && c.credits > 0);
  const credits = sum(counted.map(c => c.credits));
  if (credits === 0) return null;
  const qualityPoints = sum(counted.map(c => letterFor(c.percent!).points * c.credits));
  return qualityPoints / credits;
}

function sum(values: number[]): number {
  return values.reduce((total, v) => total + v, 0);
}
