/**
 * GRADES API  (/api/grades)
 * =========================
 * The maths lives in shared/grades.ts so the UI can run what-if scenarios
 * instantly without asking the server.
 *
 *   GET    /                        everything: categories + items for all courses
 *   GET    /summary                 current percent + letter per course, and GPA
 *   POST   /categories              { courseId, name, weight, dropLowest? }
 *   PATCH  /categories/:id
 *   DELETE /categories/:id
 *   POST   /items                   { courseId, categoryId?, title, score?, maxScore }
 *   PATCH  /items/:id
 *   DELETE /items/:id
 */
import { asc, eq } from "drizzle-orm";
import { Router } from "express";
import { computeCourseGrade, computeGpa, letterFor } from "../../../shared/grades";
import { db } from "../../database/connection";
import { nowIso } from "../../database/dates";
import { courses, gradeCategories, gradeItems } from "../../database/schema";
import {
  HttpError,
  optionalId,
  optionalNumber,
  pickPatch,
  readId,
  requireNumber,
  requireText,
  route,
} from "../../http/routeHelpers";

export const gradesRouter = Router();

gradesRouter.get(
  "/",
  route(() => ({
    categories: db.select().from(gradeCategories).orderBy(asc(gradeCategories.id)).all(),
    items: db.select().from(gradeItems).orderBy(asc(gradeItems.id)).all(),
  }))
);

gradesRouter.get(
  "/summary",
  route(() => {
    const allCategories = db.select().from(gradeCategories).all();
    const allItems = db.select().from(gradeItems).all();
    const perCourse = db
      .select()
      .from(courses)
      .all()
      .map(course => {
        const grade = computeCourseGrade(
          allCategories.filter(c => c.courseId === course.id),
          allItems.filter(i => i.courseId === course.id)
        );
        return {
          courseId: course.id,
          title: course.title,
          credits: course.credits ?? 3,
          percent: grade.percent,
          letter: grade.percent === null ? null : letterFor(grade.percent).letter,
        };
      });
    return { courses: perCourse, gpa: computeGpa(perCourse) };
  })
);

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

gradesRouter.post(
  "/categories",
  route(req =>
    db
      .insert(gradeCategories)
      .values({
        courseId: requireNumber(req.body.courseId, "Course"),
        name: requireText(req.body.name, "Category name"),
        weight: requireNumber(req.body.weight, "Weight"),
        dropLowest: optionalNumber(req.body.dropLowest) ?? 0,
        createdAt: nowIso(),
      })
      .returning()
      .get()
  )
);

gradesRouter.patch(
  "/categories/:id",
  route(req => {
    const patch = pickPatch(req.body, {
      name: v => requireText(v, "Category name"),
      weight: v => requireNumber(v, "Weight"),
      dropLowest: v => optionalNumber(v) ?? 0,
    });
    const updated = db
      .update(gradeCategories)
      .set(patch)
      .where(eq(gradeCategories.id, readId(req)))
      .returning()
      .get();
    if (!updated) throw new HttpError(404, "Category not found");
    return updated;
  })
);

gradesRouter.delete(
  "/categories/:id",
  route(req => {
    db.delete(gradeCategories).where(eq(gradeCategories.id, readId(req))).run();
  })
);

// ---------------------------------------------------------------------------
// Items (individual scores)
// ---------------------------------------------------------------------------

gradesRouter.post(
  "/items",
  route(req =>
    db
      .insert(gradeItems)
      .values({
        courseId: requireNumber(req.body.courseId, "Course"),
        categoryId: optionalId(req.body.categoryId),
        title: requireText(req.body.title, "Title"),
        score: optionalNumber(req.body.score),
        maxScore: requireNumber(req.body.maxScore, "Out of"),
        createdAt: nowIso(),
      })
      .returning()
      .get()
  )
);

gradesRouter.patch(
  "/items/:id",
  route(req => {
    const patch = pickPatch(req.body, {
      title: v => requireText(v, "Title"),
      categoryId: optionalId,
      score: optionalNumber,
      maxScore: v => requireNumber(v, "Out of"),
    });
    const updated = db
      .update(gradeItems)
      .set(patch)
      .where(eq(gradeItems.id, readId(req)))
      .returning()
      .get();
    if (!updated) throw new HttpError(404, "Grade not found");
    return updated;
  })
);

gradesRouter.delete(
  "/items/:id",
  route(req => {
    db.delete(gradeItems).where(eq(gradeItems.id, readId(req))).run();
  })
);
