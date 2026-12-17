/**
 * COURSE COLORS
 * A course uses its chosen color, or one picked from this palette by id,
 * so the same course is always the same color everywhere.
 */
export const COURSE_PALETTE = [
  "#3b82f6", // blue
  "#a855f7", // purple
  "#22c55e", // green
  "#f97316", // orange
  "#ec4899", // pink
  "#6366f1", // indigo
  "#14b8a6", // teal
  "#ef4444", // red
  "#eab308", // yellow
  "#06b6d4", // cyan
];

export function courseColor(course: { id: number; color?: string | null } | undefined | null): string {
  if (!course) return "#94a3b8"; // slate, for "no course"
  return course.color || COURSE_PALETTE[course.id % COURSE_PALETTE.length];
}
