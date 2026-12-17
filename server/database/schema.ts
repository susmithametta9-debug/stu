/**
 * DATABASE SCHEMA (the "shape" of every table)
 * ============================================
 * Each `sqliteTable(...)` below describes one table in the SQLite file.
 * Drizzle uses these definitions to give us typed queries, e.g.
 *
 *     db.select().from(courses).all()   // -> Course[]
 *
 * The matching CREATE TABLE statements live in ./setup.ts.
 * If you add a column here, add it there too (and to `ensureColumn` for
 * people who already have an older database file).
 *
 * Conventions used in every table
 *   - id          integer primary key, auto-incremented
 *   - dates       ISO-8601 strings, e.g. "2026-02-03T23:59:00.000Z"
 *   - booleans    integers 0 / 1 (SQLite has no boolean type)
 *
 * Table map
 *   users ............ the single local profile (id = 1)
 *   settings ......... key/value preferences
 *   courses .......... one row per class
 *   assignments ...... homework, projects (belongs to a course)
 *   quizzes .......... quizzes and exams imported from Canvas
 *   scheduleEvents ... exams and other dated events
 *   todos ............ personal tasks
 *   attachments ...... uploaded files (bytes stored inside the database)
 *   notebooks, notes . rich-text notes grouped into notebooks
 *   gradeCategories .. weighted buckets per course (Exams 50%, ...)
 *   gradeItems ....... individual scores
 *   focusSessions .... finished focus timer sessions
 *   flashDecks, flashCards . spaced-repetition flashcards
 */
import { integer, sqliteTable, text, blob, real } from "drizzle-orm/sqlite-core";

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------

/** The local profile. Student Hub is single-user, so there is one row (id 1). */
export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  openId: text("openId").notNull().unique(),
  name: text("name"),
  email: text("email"),
  loginMethod: text("loginMethod"),
  role: text("role").default("user").notNull(),
  createdAt: text("createdAt").notNull(),
  updatedAt: text("updatedAt").notNull(),
  lastSignedIn: text("lastSignedIn").notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Courses table
export const courses = sqliteTable("courses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  courseCode: text("courseCode"),
  outline: text("outline"),
  credits: real("credits").default(3),
  color: text("color"),
  targetGrade: real("targetGrade"),
  createdAt: text("createdAt").notNull(),
  updatedAt: text("updatedAt").notNull(),
});

export type Course = typeof courses.$inferSelect;
export type InsertCourse = typeof courses.$inferInsert;

// Assignments table
export const assignments = sqliteTable("assignments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  courseId: integer("courseId").notNull().references(() => courses.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  dueDate: text("dueDate"),
  lockDate: text("lockDate"),
  unlockDate: text("unlockDate"),
  pointsPossible: integer("pointsPossible"),
  submissionType: text("submissionType"),
  isGraded: integer("isGraded").default(0),
  createdAt: text("createdAt").notNull(),
  updatedAt: text("updatedAt").notNull(),
});

export type Assignment = typeof assignments.$inferSelect;
export type InsertAssignment = typeof assignments.$inferInsert;

// Quizzes table
export const quizzes = sqliteTable("quizzes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  courseId: integer("courseId").notNull().references(() => courses.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  dueDate: text("dueDate"),
  lockDate: text("lockDate"),
  unlockDate: text("unlockDate"),
  pointsPossible: integer("pointsPossible"),
  createdAt: text("createdAt").notNull(),
  updatedAt: text("updatedAt").notNull(),
});

export type Quiz = typeof quizzes.$inferSelect;
export type InsertQuiz = typeof quizzes.$inferInsert;

// Attachments table
export const attachments = sqliteTable("attachments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  courseId: integer("courseId").references(() => courses.id, { onDelete: "cascade" }),
  assignmentId: integer("assignmentId").references(() => assignments.id, { onDelete: "cascade" }),
  quizId: integer("quizId").references(() => quizzes.id, { onDelete: "cascade" }),
  todoId: integer("todoId").references(() => todos.id, { onDelete: "cascade" }),
  fileName: text("fileName").notNull(),
  fileSize: integer("fileSize"),
  fileType: text("fileType"),
  filePath: text("filePath").notNull(),
  fileData: blob("fileData"), // Store actual file content
  uploadedAt: text("uploadedAt").notNull(),
});

export type Attachment = typeof attachments.$inferSelect;
export type InsertAttachment = typeof attachments.$inferInsert;

// Notebooks table
export const notebooks = sqliteTable("notebooks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  courseId: integer("courseId").references(() => courses.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  color: text("color").default("#4F46E5"),
  createdAt: text("createdAt").notNull(),
  updatedAt: text("updatedAt").notNull(),
});

export type Notebook = typeof notebooks.$inferSelect;
export type InsertNotebook = typeof notebooks.$inferInsert;

// Notes table
export const notes = sqliteTable("notes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  notebookId: integer("notebookId").notNull().references(() => notebooks.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  content: text("content"),
  isPinned: integer("isPinned").default(0),
  createdAt: text("createdAt").notNull(),
  updatedAt: text("updatedAt").notNull(),
});

export type Note = typeof notes.$inferSelect;
export type InsertNote = typeof notes.$inferInsert;

// Todos table
export const todos = sqliteTable("todos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  courseId: integer("courseId").references(() => courses.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  dueDate: text("dueDate"),
  dayOfWeek: text("dayOfWeek"), // Mon, Tue, Wed, Thu, Fri, Sat, Sun
  priority: text("priority").default("medium"),
  isCompleted: integer("isCompleted").default(0),
  category: text("category"),
  createdAt: text("createdAt").notNull(),
  updatedAt: text("updatedAt").notNull(),
});

export type Todo = typeof todos.$inferSelect;
export type InsertTodo = typeof todos.$inferInsert;

// Schedule Events table
export const scheduleEvents = sqliteTable("scheduleEvents", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  courseId: integer("courseId").notNull().references(() => courses.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  startDate: text("startDate").notNull(),
  endDate: text("endDate"),
  eventType: text("eventType"),
  createdAt: text("createdAt").notNull(),
  updatedAt: text("updatedAt").notNull(),
});

export type ScheduleEvent = typeof scheduleEvents.$inferSelect;
export type InsertScheduleEvent = typeof scheduleEvents.$inferInsert;

// App settings (single local profile, preferences). Key/value.
export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value"),
});

// Weighted grade categories per course (e.g. Exams 50%, Homework 30%)
export const gradeCategories = sqliteTable("gradeCategories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  courseId: integer("courseId").notNull().references(() => courses.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  weight: real("weight").notNull(),
  dropLowest: integer("dropLowest").default(0),
  createdAt: text("createdAt").notNull(),
});

export type GradeCategory = typeof gradeCategories.$inferSelect;

// Individual graded items. score null = not graded yet (used for what-if).
export const gradeItems = sqliteTable("gradeItems", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  courseId: integer("courseId").notNull().references(() => courses.id, { onDelete: "cascade" }),
  categoryId: integer("categoryId").references(() => gradeCategories.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  score: real("score"),
  maxScore: real("maxScore").notNull(),
  createdAt: text("createdAt").notNull(),
});

export type GradeItem = typeof gradeItems.$inferSelect;

// Focus (Pomodoro) sessions
export const focusSessions = sqliteTable("focusSessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  courseId: integer("courseId").references(() => courses.id, { onDelete: "set null" }),
  label: text("label"),
  minutes: real("minutes").notNull(),
  startedAt: text("startedAt").notNull(),
});

export type FocusSession = typeof focusSessions.$inferSelect;

// Flashcard decks
export const flashDecks = sqliteTable("flashDecks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  courseId: integer("courseId").references(() => courses.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  createdAt: text("createdAt").notNull(),
});

export type FlashDeck = typeof flashDecks.$inferSelect;

// Flashcards with spaced repetition state (SM-2)
export const flashCards = sqliteTable("flashCards", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  deckId: integer("deckId").notNull().references(() => flashDecks.id, { onDelete: "cascade" }),
  front: text("front").notNull(),
  back: text("back").notNull(),
  ease: real("ease").notNull().default(2.5),
  intervalDays: real("intervalDays").notNull().default(0),
  repetitions: integer("repetitions").notNull().default(0),
  lapses: integer("lapses").notNull().default(0),
  dueAt: text("dueAt").notNull(),
  lastReviewedAt: text("lastReviewedAt"),
  createdAt: text("createdAt").notNull(),
});

export type FlashCard = typeof flashCards.$inferSelect;
