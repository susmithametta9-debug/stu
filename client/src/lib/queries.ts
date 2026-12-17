/**
 * DATA HOOKS
 * ==========
 * React Query hooks for the data many pages share. A page calls
 * `useCourses()` and gets cached, auto-refreshing data.
 *
 * After changing data, call `refresh(keys.courses)` so every page showing
 * courses re-fetches. Keys are listed once here so they never drift.
 */
import type {
  Assignment,
  Course,
  DeckSummary,
  FileSummary,
  FocusSession,
  GradeCategory,
  GradeItem,
  Note,
  Notebook,
  Profile,
  Quiz,
  ScheduleEvent,
  Todo,
} from "@shared/models";
import { QueryClient, useQuery } from "@tanstack/react-query";
import { api } from "./api";

export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

/** Every cache key in one place. */
export const keys = {
  profile: ["profile"],
  courses: ["courses"],
  assignments: ["assignments"],
  quizzes: ["quizzes"],
  events: ["events"],
  todos: ["todos"],
  notebooks: ["notebooks"],
  notes: ["notes"],
  files: ["files"],
  grades: ["grades"],
  gradeSummary: ["gradeSummary"],
  focusSessions: ["focusSessions"],
  decks: ["decks"],
  deckCards: (deckId: number) => ["deckCards", deckId],
} as const;

/** Re-fetch one or more kinds of data after a change. */
export function refresh(...queryKeys: readonly (readonly unknown[])[]) {
  return Promise.all(queryKeys.map(queryKey => queryClient.invalidateQueries({ queryKey })));
}

export type NotebookWithCount = Notebook & { noteCount: number };
export interface GradeSummary {
  courses: { courseId: number; title: string; credits: number; percent: number | null; letter: string | null }[];
  gpa: number | null;
}

export const useProfile = () => useQuery({ queryKey: keys.profile, queryFn: () => api.get<Profile>("/profile") });
export const useCourses = () => useQuery({ queryKey: keys.courses, queryFn: () => api.get<Course[]>("/courses") });
export const useAssignments = () =>
  useQuery({ queryKey: keys.assignments, queryFn: () => api.get<Assignment[]>("/assignments") });
export const useQuizzes = () => useQuery({ queryKey: keys.quizzes, queryFn: () => api.get<Quiz[]>("/quizzes") });
export const useEvents = () =>
  useQuery({ queryKey: keys.events, queryFn: () => api.get<ScheduleEvent[]>("/calendar/events") });
export const useTodos = () => useQuery({ queryKey: keys.todos, queryFn: () => api.get<Todo[]>("/todos") });
export const useNotebooks = () =>
  useQuery({ queryKey: keys.notebooks, queryFn: () => api.get<NotebookWithCount[]>("/notebooks") });
export const useAllNotes = () => useQuery({ queryKey: keys.notes, queryFn: () => api.get<Note[]>("/notes") });
export const useFiles = () => useQuery({ queryKey: keys.files, queryFn: () => api.get<FileSummary[]>("/files") });
export const useGrades = () =>
  useQuery({
    queryKey: keys.grades,
    queryFn: () => api.get<{ categories: GradeCategory[]; items: GradeItem[] }>("/grades"),
  });
export const useGradeSummary = () =>
  useQuery({ queryKey: keys.gradeSummary, queryFn: () => api.get<GradeSummary>("/grades/summary") });
export const useFocusSessions = () =>
  useQuery({ queryKey: keys.focusSessions, queryFn: () => api.get<FocusSession[]>("/focus/sessions?days=60") });
export const useDecks = () =>
  useQuery({ queryKey: keys.decks, queryFn: () => api.get<DeckSummary[]>("/flashcards/decks") });

/** Look up a course by id, e.g. courseById.get(a.courseId)?.title */
export function useCourseMap() {
  const { data = [] } = useCourses();
  return new Map(data.map(course => [course.id, course]));
}
