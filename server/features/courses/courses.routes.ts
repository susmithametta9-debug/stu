/**
 * COURSES API  (/api/courses)
 * ===========================
 *   GET    /                 list courses
 *   POST   /                 create a course by hand
 *   POST   /import-canvas    create a course from a Canvas export ZIP
 *   GET    /:id              one course
 *   PATCH  /:id              edit title, code, credits, color, target grade
 *   DELETE /:id              delete course (and everything inside it)
 */
import { asc, eq } from "drizzle-orm";
import { Router } from "express";
import multer from "multer";
import { db } from "../../database/connection";
import { nowIso } from "../../database/dates";
import { courses } from "../../database/schema";
import { LOCAL_USER_ID } from "../../http/localUser";
import {
  HttpError,
  optionalNumber,
  optionalText,
  pickPatch,
  readId,
  requireText,
  route,
} from "../../http/routeHelpers";
import { importCanvasZip } from "./canvas/importCanvasZip";

export const coursesRouter = Router();

const zipUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1024 * 1024 * 1024 }, // 1 GB
});

coursesRouter.get(
  "/",
  route(() => db.select().from(courses).orderBy(asc(courses.title)).all())
);

coursesRouter.post(
  "/",
  route(req => {
    const now = nowIso();
    return db
      .insert(courses)
      .values({
        userId: LOCAL_USER_ID,
        title: requireText(req.body.title, "Course title"),
        courseCode: optionalText(req.body.courseCode),
        description: optionalText(req.body.description),
        credits: optionalNumber(req.body.credits) ?? 3,
        color: optionalText(req.body.color),
        createdAt: now,
        updatedAt: now,
      })
      .returning()
      .get();
  })
);

coursesRouter.post(
  "/import-canvas",
  zipUpload.single("file"),
  route(req => {
    if (!req.file) throw new HttpError(400, "Choose a .zip file to import.");
    if (!req.file.originalname.toLowerCase().endsWith(".zip")) {
      throw new HttpError(400, "Only Canvas .zip exports can be imported.");
    }
    return importCanvasZip(req.file.buffer, req.file.originalname, LOCAL_USER_ID);
  })
);

coursesRouter.get(
  "/:id",
  route(req => {
    const course = db.select().from(courses).where(eq(courses.id, readId(req))).get();
    if (!course) throw new HttpError(404, "Course not found");
    return course;
  })
);

coursesRouter.patch(
  "/:id",
  route(req => {
    const patch = pickPatch(req.body, {
      title: v => requireText(v, "Course title"),
      courseCode: optionalText,
      description: optionalText,
      credits: optionalNumber,
      color: optionalText,
      targetGrade: optionalNumber,
    });
    const updated = db
      .update(courses)
      .set({ ...patch, updatedAt: nowIso() })
      .where(eq(courses.id, readId(req)))
      .returning()
      .get();
    if (!updated) throw new HttpError(404, "Course not found");
    return updated;
  })
);

coursesRouter.delete(
  "/:id",
  route(req => {
    db.delete(courses).where(eq(courses.id, readId(req))).run();
  })
);
