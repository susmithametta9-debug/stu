/**
 * Saves something read from text (quick add, syllabus import) to the right
 * place: assignments, the calendar (exams, quizzes, events) or to-dos.
 */
import { api } from "@/lib/api";
import { keys, refresh } from "@/lib/queries";
import type { ItemKind } from "@shared/textDates";

export type CaptureKind = ItemKind | "todo";

export interface CaptureItem {
  kind: CaptureKind;
  title: string;
  courseId: number | null;
  date: Date | null;
}

export const KIND_LABEL: Record<CaptureKind, string> = {
  assignment: "Assignment",
  exam: "Exam",
  quiz: "Quiz",
  event: "Event",
  todo: "To-do",
};

/** Where an item ends up, in words ("Calendar"), for previews. */
export function destinationOf(item: CaptureItem): string {
  if (!item.courseId || item.kind === "todo") return "To-dos";
  if (item.kind === "assignment") return "Assignments";
  return "Calendar";
}

/** Save one item without refreshing; call refreshCaptured() after a batch. */
async function post(item: CaptureItem) {
  const date = item.date?.toISOString() ?? null;
  if (!item.courseId || item.kind === "todo") {
    // Exams without a course still matter: keep them as high-priority to-dos.
    const priority = item.kind === "exam" || item.kind === "quiz" ? "high" : "medium";
    return api.post("/todos", { title: item.title, dueDate: date, courseId: item.courseId, priority });
  }
  if (item.kind === "assignment") {
    return api.post("/assignments", { courseId: item.courseId, title: item.title, dueDate: date });
  }
  if (!date) throw new Error(`"${item.title}" needs a date to go on the calendar`);
  return api.post("/calendar/events", { courseId: item.courseId, title: item.title, startDate: date, eventType: item.kind });
}

export function refreshCaptured() {
  return refresh(keys.assignments, keys.events, keys.todos);
}

export async function saveItem(item: CaptureItem) {
  await post(item);
  await refreshCaptured();
}

/** Save many; returns how many failed. */
export async function saveItems(items: CaptureItem[]): Promise<number> {
  let failed = 0;
  for (const item of items) {
    try {
      await post(item);
    } catch {
      failed++;
    }
  }
  await refreshCaptured();
  return failed;
}
