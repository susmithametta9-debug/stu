/**
 * QUIZZES API  (/api/quizzes)
 * ===========================
 *   GET    /          every quiz, soonest due first
 *   POST   /          create one
 *   PATCH  /:id       edit
 *   DELETE /:id
 */
import { asc, eq } from "drizzle-orm";
import { Router } from "express";
import { db } from "../../database/connection";
import { nowIso, toIsoOrNull } from "../../database/dates";
import { quizzes } from "../../database/schema";
import {
  HttpError,
  optionalNumber,
  optionalText,
  pickPatch,
  readId,
  requireNumber,
  requireText,
  route,
} from "../../http/routeHelpers";

export const quizzesRouter = Router();

quizzesRouter.get(
  "/",
  route(() => db.select().from(quizzes).orderBy(asc(quizzes.dueDate)).all())
);

quizzesRouter.post(
  "/",
  route(req => {
    const now = nowIso();
    return db
      .insert(quizzes)
      .values({
        courseId: requireNumber(req.body.courseId, "Course"),
        title: requireText(req.body.title, "Title"),
        description: optionalText(req.body.description),
        dueDate: toIsoOrNull(req.body.dueDate),
        pointsPossible: optionalNumber(req.body.pointsPossible),
        createdAt: now,
        updatedAt: now,
      })
      .returning()
      .get();
  })
);

quizzesRouter.patch(
  "/:id",
  route(req => {
    const patch = pickPatch(req.body, {
      title: v => requireText(v, "Title"),
      description: optionalText,
      dueDate: toIsoOrNull,
      pointsPossible: optionalNumber,
    });
    const updated = db
      .update(quizzes)
      .set({ ...patch, updatedAt: nowIso() })
      .where(eq(quizzes.id, readId(req)))
      .returning()
      .get();
    if (!updated) throw new HttpError(404, "Quiz not found");
    return updated;
  })
);

quizzesRouter.delete(
  "/:id",
  route(req => {
    db.delete(quizzes).where(eq(quizzes.id, readId(req))).run();
  })
);
