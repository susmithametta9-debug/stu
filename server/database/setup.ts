/**
 * DATABASE SETUP
 * ==============
 * Creates every table on first launch, and upgrades older files.
 * Safe to run on every start: everything uses IF NOT EXISTS.
 *
 * Keep this in sync with ./schema.ts.
 */
import type BetterSqlite3 from "better-sqlite3";

const CREATE_TABLES_SQL = `
-- Profile ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  openId TEXT NOT NULL UNIQUE,
  name TEXT, email TEXT, loginMethod TEXT,
  role TEXT NOT NULL DEFAULT 'user',
  createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL, lastSignedIn TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);

-- Courses and their coursework --------------------------------------------
CREATE TABLE IF NOT EXISTS courses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL, description TEXT, courseCode TEXT, outline TEXT,
  credits REAL DEFAULT 3, color TEXT, targetGrade REAL,
  createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  courseId INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL, description TEXT, dueDate TEXT, lockDate TEXT, unlockDate TEXT,
  pointsPossible INTEGER, submissionType TEXT, isGraded INTEGER DEFAULT 0,
  createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS quizzes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  courseId INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL, description TEXT, dueDate TEXT, lockDate TEXT, unlockDate TEXT,
  pointsPossible INTEGER, createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS scheduleEvents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  courseId INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL, description TEXT, startDate TEXT NOT NULL, endDate TEXT,
  eventType TEXT, createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL
);

-- Personal organisation ----------------------------------------------------
CREATE TABLE IF NOT EXISTS todos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  courseId INTEGER REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL, description TEXT, dueDate TEXT, dayOfWeek TEXT,
  priority TEXT DEFAULT 'medium', isCompleted INTEGER DEFAULT 0, category TEXT,
  createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS attachments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  courseId INTEGER REFERENCES courses(id) ON DELETE CASCADE,
  assignmentId INTEGER REFERENCES assignments(id) ON DELETE CASCADE,
  quizId INTEGER REFERENCES quizzes(id) ON DELETE CASCADE,
  todoId INTEGER REFERENCES todos(id) ON DELETE CASCADE,
  fileName TEXT NOT NULL, fileSize INTEGER, fileType TEXT, filePath TEXT NOT NULL,
  fileData BLOB, uploadedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS notebooks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  courseId INTEGER REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL, description TEXT, color TEXT DEFAULT '#4F46E5',
  createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  notebookId INTEGER NOT NULL REFERENCES notebooks(id) ON DELETE CASCADE,
  title TEXT NOT NULL, content TEXT, isPinned INTEGER DEFAULT 0,
  createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL
);

-- Grades -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS gradeCategories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  courseId INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  name TEXT NOT NULL, weight REAL NOT NULL, dropLowest INTEGER DEFAULT 0,
  createdAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS gradeItems (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  courseId INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  categoryId INTEGER REFERENCES gradeCategories(id) ON DELETE SET NULL,
  title TEXT NOT NULL, score REAL, maxScore REAL NOT NULL, createdAt TEXT NOT NULL
);

-- Study tools --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS focusSessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  courseId INTEGER REFERENCES courses(id) ON DELETE SET NULL,
  label TEXT, minutes REAL NOT NULL, startedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS flashDecks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  courseId INTEGER REFERENCES courses(id) ON DELETE SET NULL,
  title TEXT NOT NULL, createdAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS flashCards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  deckId INTEGER NOT NULL REFERENCES flashDecks(id) ON DELETE CASCADE,
  front TEXT NOT NULL, back TEXT NOT NULL,
  ease REAL NOT NULL DEFAULT 2.5, intervalDays REAL NOT NULL DEFAULT 0,
  repetitions INTEGER NOT NULL DEFAULT 0, lapses INTEGER NOT NULL DEFAULT 0,
  dueAt TEXT NOT NULL, lastReviewedAt TEXT, createdAt TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_flashCards_due ON flashCards(deckId, dueAt);
CREATE INDEX IF NOT EXISTS idx_focus_started ON focusSessions(startedAt);
`;

export function createTables(sqlite: BetterSqlite3.Database) {
  sqlite.exec(CREATE_TABLES_SQL);

  // Upgrades for databases created by older versions of Student Hub.
  ensureColumn(sqlite, "courses", "credits", "REAL DEFAULT 3");
  ensureColumn(sqlite, "courses", "color", "TEXT");
  ensureColumn(sqlite, "courses", "targetGrade", "REAL");

  // The single local profile always exists with id 1.
  const now = new Date().toISOString();
  sqlite
    .prepare(
      `INSERT OR IGNORE INTO users (id, openId, name, loginMethod, role, createdAt, updatedAt, lastSignedIn)
       VALUES (1, 'local-user', 'Student', 'local', 'admin', ?, ?, ?)`
    )
    .run(now, now, now);
}

/** Add a column to an existing table if an older database lacks it. */
function ensureColumn(
  sqlite: BetterSqlite3.Database,
  table: string,
  column: string,
  definition: string
) {
  const columns = sqlite.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!columns.some(c => c.name === column)) {
    sqlite.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}
