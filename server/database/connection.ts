/**
 * DATABASE CONNECTION
 * ===================
 * Opens the single SQLite file that holds ALL of the student's data.
 *
 * Where is the file?
 *   - Desktop app: the shell sets STUDENT_HUB_DATA_DIR to the OS app-data
 *     folder (e.g. %APPDATA%/Student Hub on Windows).
 *   - Development: ./data next to the project (git-ignored).
 *
 * Exports
 *   db      typed Drizzle client. Use this in feature code.
 *   sqlite  raw better-sqlite3 handle. Only for setup and backups.
 */
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { createTables } from "./setup";

export const DATA_DIR = path.resolve(
  process.env.STUDENT_HUB_DATA_DIR || path.join(process.cwd(), "data")
);
export const DB_PATH = path.join(DATA_DIR, "student-hub.db");

/** A restore uploaded in Settings waits here until the next app start. */
export const PENDING_RESTORE_PATH = path.join(DATA_DIR, "restore-pending.db");

fs.mkdirSync(DATA_DIR, { recursive: true });
applyPendingRestore();

export const sqlite = new Database(DB_PATH);
sqlite.pragma("journal_mode = WAL"); // faster writes, safe on crash
sqlite.pragma("foreign_keys = ON"); // make ON DELETE CASCADE work

createTables(sqlite);

export const db = drizzle(sqlite);

/**
 * If the user restored a backup, swap it in BEFORE the database is opened.
 * The old file is kept as student-hub.before-restore.db just in case.
 */
function applyPendingRestore() {
  if (!fs.existsSync(PENDING_RESTORE_PATH)) return;
  if (fs.existsSync(DB_PATH)) {
    fs.copyFileSync(DB_PATH, path.join(DATA_DIR, "student-hub.before-restore.db"));
  }
  for (const suffix of ["-wal", "-shm"]) {
    fs.rmSync(DB_PATH + suffix, { force: true });
  }
  fs.renameSync(PENDING_RESTORE_PATH, DB_PATH);
  console.log("[database] Restored backup from Settings.");
}
