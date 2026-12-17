/**
 * TODOS API  (/api/todos)
 * =======================
 *   GET    /          every todo
 *   POST   /          create
 *   PATCH  /:id       edit or tick off (isCompleted: true/false)
 *   DELETE /:id
 */
import { desc, eq } from "drizzle-orm";
import { Router } from "express";
import { db } from "../../database/connection";
import { nowIso, toIsoOrNull } from "../../database/dates";
import { todos } from "../../database/schema";
import { LOCAL_USER_ID } from "../../http/localUser";
import {
  HttpError,
  optionalId,
  optionalNumber,
  optionalText,
  pickPatch,
  readId,
  requireText,
  route,
  toFlag,
} from "../../http/routeHelpers";

export const todosRouter = Router();

const PRIORITIES = ["low", "medium", "high"] as const;
const readPriority = (v: unknown) =>
  PRIORITIES.includes(v as (typeof PRIORITIES)[number]) ? (v as string) : "medium";

todosRouter.get(
  "/",
  route(() => db.select().from(todos).orderBy(desc(todos.createdAt)).all())
);

todosRouter.post(
  "/",
  route(req => {
    const now = nowIso();
    return db
      .insert(todos)
      .values({
        userId: LOCAL_USER_ID,
        title: requireText(req.body.title, "Title"),
        description: optionalText(req.body.description),
        dueDate: toIsoOrNull(req.body.dueDate),
        priority: readPriority(req.body.priority),
        courseId: optionalId(req.body.courseId),
        category: optionalText(req.body.category),
        isCompleted: 0,
        createdAt: now,
        updatedAt: now,
      })
      .returning()
      .get();
  })
);

todosRouter.patch(
  "/:id",
  route(req => {
    const patch = pickPatch(req.body, {
      title: v => requireText(v, "Title"),
      description: optionalText,
      dueDate: toIsoOrNull,
      priority: readPriority,
      courseId: optionalId,
      category: optionalText,
      isCompleted: toFlag,
    });
    const updated = db
      .update(todos)
      .set({ ...patch, updatedAt: nowIso() })
      .where(eq(todos.id, readId(req)))
      .returning()
      .get();
    if (!updated) throw new HttpError(404, "Todo not found");
    return updated;
  })
);

todosRouter.delete(
  "/:id",
  route(req => {
    db.delete(todos).where(eq(todos.id, readId(req))).run();
  })
);
