/**
 * Merge assignments, quizzes, to-dos and exams into one list of
 * "things with a date", so Today and the workload chart can treat them alike.
 */
import type { Assignment, DueItem, Quiz, ScheduleEvent, Todo } from "@shared/models";

export function collectDueItems(data: {
  assignments: Assignment[];
  quizzes: Quiz[];
  todos: Todo[];
  events: ScheduleEvent[];
}): DueItem[] {
  const items: DueItem[] = [
    ...data.assignments.map(a => ({
      kind: "assignment" as const,
      id: a.id,
      title: a.title,
      dueDate: a.dueDate,
      courseId: a.courseId,
      done: a.isGraded === 1,
    })),
    ...data.quizzes.map(q => ({
      kind: "quiz" as const,
      id: q.id,
      title: q.title,
      dueDate: q.dueDate,
      courseId: q.courseId,
    })),
    ...data.todos.map(t => ({
      kind: "todo" as const,
      id: t.id,
      title: t.title,
      dueDate: t.dueDate,
      courseId: t.courseId,
      done: t.isCompleted === 1,
    })),
    // Plain events ("No class", holidays) live on the calendar only; they aren't due.
    ...data.events.filter(e => e.eventType !== "event").map(e => ({
      kind: e.eventType === "quiz" ? ("quiz" as const) : ("exam" as const),
      id: e.id,
      title: e.title,
      dueDate: e.startDate,
      courseId: e.courseId,
    })),
  ];
  return items
    .filter(item => item.dueDate)
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!));
}
