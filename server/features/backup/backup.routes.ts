/**
 * BACKUP & RESTORE API  (/api/backup)
 * ===================================
 * Everything (courses, notes, grades, files...) is one SQLite file, so a
 * backup is simply a consistent copy of that file.
 *
 *   GET   /download   download a .db snapshot (safe while the app is running)
 *   POST  /restore    upload a .db snapshot; it is applied on next app start
 *   GET   /info       where the data lives and how big it is
 */
import { Router } from "express";
import multer from "multer";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { DATA_DIR, DB_PATH, PENDING_RESTORE_PATH, sqlite } from "../../database/connection";
import { HttpError, route } from "../../http/routeHelpers";

export const backupRouter = Router();

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024 * 1024 } });

backupRouter.get(
  "/info",
  route(() => ({
    dataFolder: DATA_DIR,
    databaseBytes: fs.existsSync(DB_PATH) ? fs.statSync(DB_PATH).size : 0,
    restorePending: fs.existsSync(PENDING_RESTORE_PATH),
  }))
);

backupRouter.get(
  "/download",
  route(async (_req, res) => {
    const snapshotPath = path.join(os.tmpdir(), `student-hub-backup-${Date.now()}.db`);
    await sqlite.backup(snapshotPath); // consistent copy, even mid-write
    const stamp = new Date().toISOString().slice(0, 10);
    await new Promise<void>((resolve, reject) =>
      res.download(snapshotPath, `student-hub-backup-${stamp}.db`, err => {
        fs.rmSync(snapshotPath, { force: true });
        if (err) reject(err);
        else resolve();
      })
    );
  })
);

backupRouter.post(
  "/restore",
  upload.single("file"),
  route(req => {
    if (!req.file) throw new HttpError(400, "Choose a Student Hub backup (.db) file.");
    const tempPath = path.join(os.tmpdir(), `student-hub-restore-${Date.now()}.db`);
    fs.writeFileSync(tempPath, req.file.buffer);
    try {
      assertLooksLikeStudentHubBackup(tempPath);
    } catch (error) {
      fs.rmSync(tempPath, { force: true });
      throw error;
    }
    fs.copyFileSync(tempPath, PENDING_RESTORE_PATH);
    fs.rmSync(tempPath, { force: true });
    return { ok: true, message: "Backup saved. Restart Student Hub to finish restoring." };
  })
);

/** Refuse random files: it must be SQLite and contain our core tables. */
function assertLooksLikeStudentHubBackup(filePath: string) {
  let candidate: Database.Database | null = null;
  try {
    candidate = new Database(filePath, { readonly: true, fileMustExist: true });
    const tables = new Set(
      (candidate.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]).map(
        t => t.name
      )
    );
    for (const required of ["users", "courses", "notes", "todos"]) {
      if (!tables.has(required)) throw new Error(`missing table ${required}`);
    }
  } catch {
    throw new HttpError(400, "That file is not a Student Hub backup.");
  } finally {
    candidate?.close();
  }
}
