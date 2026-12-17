/**
 * NOTES API
 * =========
 * Notes live inside notebooks (one notebook per course is typical).
 *
 *   /api/notebooks
 *     GET    /              list notebooks (with note counts)
 *     POST   /              create
 *     PATCH  /:id           rename / recolor
 *     DELETE /:id           delete notebook and its notes
 *
 *   /api/notes
 *     GET    /              all notes, or ?notebookId=3 for one notebook
 *     POST   /              create (needs notebookId)
 *     PATCH  /:id           edit title / content (HTML) / pin
 *     DELETE /:id
 */
import { asc, count, desc, eq } from "drizzle-orm";
import { Router } from "express";
import { db } from "../../database/connection";
import { nowIso } from "../../database/dates";
import { notebooks, notes } from "../../database/schema";
import { LOCAL_USER_ID } from "../../http/localUser";
import {
  HttpError,
  optionalId,
  optionalNumber,
  optionalText,
  pickPatch,
  readId,
  requireNumber,
  requireText,
  route,
  toFlag,
} from "../../http/routeHelpers";

// ---------------------------------------------------------------------------
// Notebooks
// ---------------------------------------------------------------------------

export const notebooksRouter = Router();

notebooksRouter.get(
  "/",
  route(() =>
    db
      .select({
        id: notebooks.id,
        title: notebooks.title,
        description: notebooks.description,
        color: notebooks.color,
        courseId: notebooks.courseId,
        createdAt: notebooks.createdAt,
        updatedAt: notebooks.updatedAt,
        noteCount: count(notes.id),
      })
      .from(notebooks)
      .leftJoin(notes, eq(notes.notebookId, notebooks.id))
      .groupBy(notebooks.id)
      .orderBy(asc(notebooks.title))
      .all()
  )
);

notebooksRouter.post(
  "/",
  route(req => {
    const now = nowIso();
    return db
      .insert(notebooks)
      .values({
        userId: LOCAL_USER_ID,
        title: requireText(req.body.title, "Notebook title"),
        description: optionalText(req.body.description),
        color: optionalText(req.body.color) ?? null, // null = pick from the palette
        courseId: optionalId(req.body.courseId),
        createdAt: now,
        updatedAt: now,
      })
      .returning()
      .get();
  })
);

notebooksRouter.patch(
  "/:id",
  route(req => {
    const patch = pickPatch(req.body, {
      title: v => requireText(v, "Notebook title"),
      description: optionalText,
      color: optionalText,
      courseId: optionalId,
    });
    const updated = db
      .update(notebooks)
      .set({ ...patch, updatedAt: nowIso() })
      .where(eq(notebooks.id, readId(req)))
      .returning()
      .get();
    if (!updated) throw new HttpError(404, "Notebook not found");
    return updated;
  })
);

notebooksRouter.delete(
  "/:id",
  route(req => {
    db.delete(notebooks).where(eq(notebooks.id, readId(req))).run();
  })
);

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------

export const notesRouter = Router();

notesRouter.get(
  "/",
  route(req => {
    const notebookId = optionalNumber(req.query.notebookId);
    const query = db.select().from(notes);
    const filtered = notebookId === null ? query : query.where(eq(notes.notebookId, notebookId));
    return filtered.orderBy(desc(notes.isPinned), desc(notes.updatedAt)).all();
  })
);

notesRouter.post(
  "/",
  route(req => {
    const now = nowIso();
    return db
      .insert(notes)
      .values({
        notebookId: requireNumber(req.body.notebookId, "Notebook"),
        title: requireText(req.body.title, "Note title"),
        content: typeof req.body.content === "string" ? req.body.content : "",
        isPinned: 0,
        createdAt: now,
        updatedAt: now,
      })
      .returning()
      .get();
  })
);

notesRouter.patch(
  "/:id",
  route(req => {
    const patch = pickPatch(req.body, {
      title: v => requireText(v, "Note title"),
      content: v => (typeof v === "string" ? v : ""),
      isPinned: toFlag,
      notebookId: v => requireNumber(v, "Notebook"),
    });
    const updated = db
      .update(notes)
      .set({ ...patch, updatedAt: nowIso() })
      .where(eq(notes.id, readId(req)))
      .returning()
      .get();
    if (!updated) throw new HttpError(404, "Note not found");
    return updated;
  })
);

notesRouter.delete(
  "/:id",
  route(req => {
    db.delete(notes).where(eq(notes.id, readId(req))).run();
  })
);
