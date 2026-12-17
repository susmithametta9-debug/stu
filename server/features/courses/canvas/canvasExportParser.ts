/**
 * CANVAS EXPORT PARSER
 * ====================
 * A Canvas offline export contains viewer/course-data.js, which looks like:
 *
 *     window.COURSE_DATA = { "name": "...", "assignments": [...], ... };
 *
 * This file pulls the JSON out of it and normalises it into the shapes
 * below. Canvas has used different field names over time (title vs name,
 * pages vs wikiPages), so each value is read from every known spelling.
 *
 * Pure functions only: no database. Tested in canvasExportParser.test.ts.
 */

// ---------------------------------------------------------------------------
// Output shapes
// ---------------------------------------------------------------------------

export interface CanvasCourseData {
  course: { name: string; code: string; description: string };
  assignments: CanvasAssignment[];
  quizzes: CanvasQuiz[];
  modules: CanvasModule[];
  files: CanvasFile[];
  pages: CanvasPage[];
}

export interface CanvasAssignment {
  exportId: string;
  title: string;
  type: string;
  content: string; // raw HTML from Canvas
  description: string; // the same content as plain text
  linkedFiles: string[]; // "viewer/files/..." paths linked from the content
  dueAt?: string;
  lockAt?: string;
  unlockAt?: string;
  pointsPossible?: number;
  submissionTypes?: string;
  graded?: boolean;
}

export interface CanvasQuiz {
  exportId: string;
  title: string;
  type: string;
  content: string;
  description: string;
  dueAt?: string;
  lockAt?: string;
  unlockAt?: string;
  pointsPossible?: number;
  questionCount?: number;
  timeLimit?: number;
  attempts?: number;
}

export interface CanvasModule {
  exportId: string;
  title: string;
  items: { exportId: string; title: string; type: string; indent?: number }[];
}

export interface CanvasFile {
  name: string;
  path?: string;
  size?: number;
  type: "file" | "folder";
  files?: CanvasFile[] | null;
}

export interface CanvasPage {
  exportId: string;
  title: string;
  content: string;
  type: string;
}

// ---------------------------------------------------------------------------
// Main parser
// ---------------------------------------------------------------------------

export function parseCanvasCourseData(courseDataJs: string): CanvasCourseData {
  const match = courseDataJs.match(/window\.COURSE_DATA\s*=\s*({[\s\S]*})\s*;?/);
  if (!match) {
    throw new Error("Could not find window.COURSE_DATA in course-data.js");
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let data: any;
  try {
    data = JSON.parse(match[1]);
  } catch (error) {
    throw new Error(`course-data.js is not valid JSON: ${(error as Error).message}`);
  }

  return {
    course: {
      name: data.name || data.title || data.course?.name || "Untitled Course",
      code: data.course_code || data.courseCode || data.course?.code || "",
      description: htmlToPlainText(data.public_description || data.description || ""),
    },
    assignments: asArray(data.assignments).map(a => ({
      exportId: a.exportId,
      title: a.title,
      type: a.type || "Assignment",
      content: a.content || "",
      description: htmlToPlainText(a.content || ""),
      linkedFiles: findLinkedFiles(a.content || ""),
      dueAt: a.dueAt,
      lockAt: a.lockAt,
      unlockAt: a.unlockAt,
      pointsPossible: a.pointsPossible,
      submissionTypes: a.submissionTypes,
      graded: a.graded,
    })),
    quizzes: asArray(data.quizzes).map(q => ({
      exportId: q.exportId,
      title: q.title,
      type: q.type || "Quiz",
      content: q.content || "",
      description: htmlToPlainText(q.content || ""),
      dueAt: q.dueAt,
      lockAt: q.lockAt,
      unlockAt: q.unlockAt,
      pointsPossible: q.pointsPossible,
      questionCount: q.questionCount,
      timeLimit: q.timeLimit,
      attempts: q.attempts,
    })),
    modules: asArray(data.modules).map(m => ({
      exportId: m.exportId,
      title: m.title,
      items: asArray(m.items).map(item => ({
        exportId: item.exportId,
        title: item.title,
        type: item.type,
        indent: item.indent,
      })),
    })),
    files: asArray(data.files),
    pages: asArray(data.pages ?? data.wikiPages).map(p => ({
      exportId: p.exportId,
      title: p.title || "",
      content: p.content || "",
      type: p.type || "Page",
    })),
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Flatten the nested Canvas folder tree into a list of files with paths. */
export function flattenFileStructure(
  files: CanvasFile[],
  basePath = ""
): { name: string; path: string; size?: number }[] {
  return files.flatMap(file => {
    const path = basePath ? `${basePath}/${file.name}` : file.name;
    if (file.type === "file") return [{ name: file.name, path, size: file.size }];
    return file.files ? flattenFileStructure(file.files, path) : [];
  });
}

/**
 * The course outline: the syllabus / outline / schedule page if there is
 * one, otherwise the first page, otherwise "".
 */
export function extractCourseOutline(pages: CanvasPage[]): string {
  const outlinePage =
    pages.find(page => /syllabus|outline|schedule/i.test(page.title)) ?? pages[0];
  return outlinePage ? htmlToPlainText(outlinePage.content) : "";
}

/** "<p>This is <strong>bold</strong></p>" -> "This is bold" */
export function htmlToPlainText(html: string): string {
  const entities: Record<string, string> = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
    "&nbsp;": " ",
  };
  return html
    .replace(/<(br|\/p|\/div|\/li|\/h\d)[^>]*>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&[#a-z0-9]+;/gi, entity => entities[entity] ?? entity)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Every href / src pointing into the export's viewer/files/ folder. */
function findLinkedFiles(html: string): string[] {
  const links = [...html.matchAll(/(?:href|src)="([^"]*viewer\/files\/[^"]*)"/g)].map(m =>
    decodeURIComponent(m[1])
  );
  return [...new Set(links)];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function asArray(value: unknown): any[] {
  return Array.isArray(value) ? value : [];
}
