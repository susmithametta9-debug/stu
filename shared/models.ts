/**
 * SHARED DATA TYPES
 * =================
 * The row types the API sends to the browser. They come straight from the
 * database schema, so the UI and the server can never disagree.
 *
 *   import type { Course } from "@shared/models";
 */
export type {
  Assignment,
  Attachment,
  Course,
  FlashCard,
  FlashDeck,
  FocusSession,
  GradeCategory,
  GradeItem,
  Note,
  Notebook,
  Quiz,
  ScheduleEvent,
  Todo,
  User,
} from "../server/database/schema";

/** A file as listed by the API (the bytes are downloaded separately). */
export type FileSummary = Omit<import("../server/database/schema").Attachment, "fileData">;

/** Assignment or quiz, merged into one "something is due" shape. */
export interface DueItem {
  kind: "assignment" | "quiz" | "todo" | "exam";
  id: number;
  title: string;
  dueDate: string | null;
  courseId: number | null;
  done?: boolean;
}

/** Profile + preferences shown in Settings. */
export interface Profile {
  name: string;
  school: string;
  semester: string;
  focusMinutes: number;
  breakMinutes: number;
  dailyFocusGoal: number;
}

/** A flashcard deck with live counts. */
export interface DeckSummary {
  id: number;
  title: string;
  courseId: number | null;
  cardCount: number;
  dueCount: number;
  createdAt: string;
}
