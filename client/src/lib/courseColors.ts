/**
 * COURSE COLORS
 * A course uses its chosen color, or one picked from this palette by id,
 * so the same course is always the same color everywhere.
 * The palette is soft traditional Japanese dye colors.
 */
export const COURSE_PALETTE = [
  "#4A6A94", // ai        indigo dye
  "#7A9A4E", // matcha    green tea
  "#D4849A", // sakura    cherry blossom
  "#D9A441", // yamabuki  golden kerria
  "#9C88C4", // fuji      wisteria
  "#D9805A", // kaki      persimmon
  "#4E9AA6", // asagi     pale blue-green
  "#B5655A", // benikaba  red birch
  "#5A8FC8", // tsuyukusa dayflower
  "#8F8F4A", // uguisu    bush warbler
];

export function courseColor(course: { id: number; color?: string | null } | undefined | null): string {
  if (!course) return "#9a9a92"; // nezumi (mouse grey), for "no course"
  return course.color || COURSE_PALETTE[course.id % COURSE_PALETTE.length];
}

/** The old app gave every notebook this indigo; treat it as "no color chosen". */
const LEGACY_NOTEBOOK_COLOR = "#4F46E5";

/** A notebook's color: its own choice, or a palette color picked by id. */
export function notebookColor(notebook: { id: number; color?: string | null }): string {
  const chosen = notebook.color && notebook.color.toUpperCase() !== LEGACY_NOTEBOOK_COLOR ? notebook.color : null;
  return chosen || COURSE_PALETTE[(notebook.id + 2) % COURSE_PALETTE.length];
}
