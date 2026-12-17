/**
 * CALENDAR API  (/api/calendar)
 * =============================
 * Exams and other dated events (assignments and quizzes have their own APIs).
 *
 *   GET    /events              all events
 *   POST   /events              { courseId, title, startDate, endDate?, eventType? }
 *   PATCH  /events/:id
 *   DELETE /events/:id
 *   GET    /export.ics          every due date and exam as an .ics file
 */
import { asc, eq } from "drizzle-orm";
import { Router } from "express";
import { db } from "../../database/connection";
import { nowIso, toIsoOrNull } from "../../database/dates";
import { assignments, courses, quizzes, scheduleEvents } from "../../database/schema";
import {
  HttpError,
  optionalText,
  pickPatch,
  readId,
  requireNumber,
  requireText,
  route,
} from "../../http/routeHelpers";
import { buildIcs, type IcsEvent } from "./icsBuilder";

export const calendarRouter = Router();

calendarRouter.get(
  "/events",
  route(() => db.select().from(scheduleEvents).orderBy(asc(scheduleEvents.startDate)).all())
);

calendarRouter.post(
  "/events",
  route(req => {
    const startDate = toIsoOrNull(req.body.startDate);
    if (!startDate) throw new HttpError(400, "Start date is required");
    const now = nowIso();
    return db
      .insert(scheduleEvents)
      .values({
        courseId: requireNumber(req.body.courseId, "Course"),
        title: requireText(req.body.title, "Title"),
        description: optionalText(req.body.description),
        startDate,
        endDate: toIsoOrNull(req.body.endDate),
        eventType: optionalText(req.body.eventType) ?? "exam",
        createdAt: now,
        updatedAt: now,
      })
      .returning()
      .get();
  })
);

calendarRouter.patch(
  "/events/:id",
  route(req => {
    const patch = pickPatch(req.body, {
      title: v => requireText(v, "Title"),
      description: optionalText,
      startDate: v => toIsoOrNull(v) ?? nowIso(),
      endDate: toIsoOrNull,
      eventType: optionalText,
    });
    const updated = db
      .update(scheduleEvents)
      .set({ ...patch, updatedAt: nowIso() })
      .where(eq(scheduleEvents.id, readId(req)))
      .returning()
      .get();
    if (!updated) throw new HttpError(404, "Event not found");
    return updated;
  })
);

calendarRouter.delete(
  "/events/:id",
  route(req => {
    db.delete(scheduleEvents).where(eq(scheduleEvents.id, readId(req))).run();
  })
);

calendarRouter.get(
  "/export.ics",
  route((_req, res) => {
    const courseName = new Map(
      db.select().from(courses).all().map(c => [c.id, c.courseCode || c.title])
    );
    const prefix = (courseId: number) => (courseName.has(courseId) ? `[${courseName.get(courseId)}] ` : "");

    const events: IcsEvent[] = [];
    for (const a of db.select().from(assignments).all()) {
      if (!a.dueDate) continue;
      events.push({ uid: `assignment-${a.id}`, title: `${prefix(a.courseId)}${a.title}`, start: new Date(a.dueDate) });
    }
    for (const q of db.select().from(quizzes).all()) {
      if (!q.dueDate) continue;
      events.push({ uid: `quiz-${q.id}`, title: `${prefix(q.courseId)}${q.title}`, start: new Date(q.dueDate) });
    }
    for (const e of db.select().from(scheduleEvents).all()) {
      events.push({
        uid: `event-${e.id}`,
        title: `${prefix(e.courseId)}${e.title}`,
        start: new Date(e.startDate),
        end: e.endDate ? new Date(e.endDate) : undefined,
        description: e.description,
      });
    }

    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="student-hub.ics"');
    res.send(buildIcs("Student Hub", events));
  })
);
