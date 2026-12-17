/**
 * ASSIGNMENTS API  (/api/assignments)
 * ===================================
 *   GET    /          every assignment, soonest due first
 *   POST   /          create one
 *   POST   /paste     create many from text copied off Canvas
 *   PATCH  /:id       edit (including marking it done via isGraded)
 *   DELETE /:id
 *
 * Note: "isGraded" is reused as the student's "done" checkbox.
 */
import { asc, eq } from "drizzle-orm";
import { Router } from "express";
import { db } from "../../database/connection";
import { nowIso, toIsoOrNull } from "../../database/dates";
import { assignments } from "../../database/schema";
import {
  HttpError,
  optionalNumber,
  optionalText,
  pickPatch,
  readId,
  requireNumber,
  requireText,
  route,
  toFlag,
} from "../../http/routeHelpers";
import { parseCanvasAssignmentText } from "../courses/canvas/canvasTextParser";

export const assignmentsRouter = Router();

assignmentsRouter.get(
  "/",
  route(() => db.select().from(assignments).orderBy(asc(assignments.dueDate)).all())
);

assignmentsRouter.post(
  "/",
  route(req => {
    const now = nowIso();
    return db
      .insert(assignments)
      .values({
        courseId: requireNumber(req.body.courseId, "Course"),
        title: requireText(req.body.title, "Title"),
        description: optionalText(req.body.description),
        dueDate: toIsoOrNull(req.body.dueDate),
        pointsPossible: optionalNumber(req.body.pointsPossible),
        isGraded: 0,
        createdAt: now,
        updatedAt: now,
      })
      .returning()
      .get();
  })
);

assignmentsRouter.post(
  "/paste",
  route(req => {
    const courseId = requireNumber(req.body.courseId, "Course");
    const parsed = parseCanvasAssignmentText(requireText(req.body.text, "Text"));
    if (parsed.length === 0) throw new HttpError(400, "No assignments found in that text.");

    const now = nowIso();
    const created = db.transaction(tx =>
      parsed.map(p =>
        tx
          .insert(assignments)
          .values({
            courseId,
            title: p.title,
            dueDate: toIsoOrNull(p.dueDate),
            pointsPossible: p.points,
            createdAt: now,
            updatedAt: now,
          })
          .returning()
          .get()
      )
    );
    return { count: created.length, assignments: created };
  })
);

assignmentsRouter.patch(
  "/:id",
  route(req => {
    const patch = pickPatch(req.body, {
      title: v => requireText(v, "Title"),
      description: optionalText,
      dueDate: toIsoOrNull,
      pointsPossible: optionalNumber,
      isGraded: toFlag,
      courseId: v => requireNumber(v, "Course"),
    });
    const updated = db
      .update(assignments)
      .set({ ...patch, updatedAt: nowIso() })
      .where(eq(assignments.id, readId(req)))
      .returning()
      .get();
    if (!updated) throw new HttpError(404, "Assignment not found");
    return updated;
  })
);

assignmentsRouter.delete(
  "/:id",
  route(req => {
    db.delete(assignments).where(eq(assignments.id, readId(req))).run();
  })
);
