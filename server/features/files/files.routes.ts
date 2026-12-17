/**
 * FILES API  (/api/files)
 * =======================
 * Files are stored INSIDE the database, so one backup file contains
 * everything. Listing never sends the bytes; download does.
 *
 *   GET    /               list files (no bytes)
 *   POST   /               upload one or more files (form field "files")
 *                           optional fields: courseId, todoId
 *   GET    /:id/download   the file itself (?inline=1 to open in the app)
 *   DELETE /:id
 */
import { desc, eq, getTableColumns } from "drizzle-orm";
import { Router } from "express";
import multer from "multer";
import { db } from "../../database/connection";
import { nowIso } from "../../database/dates";
import { attachments } from "../../database/schema";
import { LOCAL_USER_ID } from "../../http/localUser";
import { HttpError, optionalId, readId, route } from "../../http/routeHelpers";

export const filesRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 200 * 1024 * 1024 }, // 200 MB per file
});

// Every column except the raw bytes.
const { fileData: _bytes, ...summaryColumns } = getTableColumns(attachments);

filesRouter.get(
  "/",
  route(() =>
    db.select(summaryColumns).from(attachments).orderBy(desc(attachments.uploadedAt)).all()
  )
);

filesRouter.post(
  "/",
  upload.array("files", 20),
  route(req => {
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    if (files.length === 0) throw new HttpError(400, "Choose at least one file.");
    const now = nowIso();
    return db.transaction(tx =>
      files.map(file =>
        tx
          .insert(attachments)
          .values({
            userId: LOCAL_USER_ID,
            courseId: optionalId(req.body.courseId),
            todoId: optionalId(req.body.todoId),
            fileName: file.originalname,
            fileSize: file.size,
            fileType: file.mimetype,
            filePath: file.originalname,
            fileData: file.buffer,
            uploadedAt: now,
          })
          .returning(summaryColumns)
          .get()
      )
    );
  })
);

filesRouter.get(
  "/:id/download",
  route((req, res) => {
    const file = db.select().from(attachments).where(eq(attachments.id, readId(req))).get();
    if (!file || !file.fileData) throw new HttpError(404, "File not found");
    const disposition = req.query.inline ? "inline" : "attachment";
    res.setHeader("Content-Type", guessMimeType(file.fileName, file.fileType));
    // Opened files cannot run scripts against the app (e.g. a hostile SVG).
    res.setHeader("Content-Security-Policy", "sandbox");
    res.setHeader(
      "Content-Disposition",
      `${disposition}; filename*=UTF-8''${encodeURIComponent(file.fileName)}`
    );
    res.send(file.fileData as Buffer);
  })
);

filesRouter.delete(
  "/:id",
  route(req => {
    db.delete(attachments).where(eq(attachments.id, readId(req))).run();
  })
);

/** Canvas imports store an extension ("pdf") instead of a MIME type. */
function guessMimeType(fileName: string, stored: string | null): string {
  if (stored && stored.includes("/")) return stored;
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  const known: Record<string, string> = {
    pdf: "application/pdf",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    gif: "image/gif",
    webp: "image/webp",
    svg: "image/svg+xml",
    txt: "text/plain",
    md: "text/plain",
    csv: "text/csv",
    mp4: "video/mp4",
    mp3: "audio/mpeg",
  };
  return known[ext] ?? "application/octet-stream";
}
