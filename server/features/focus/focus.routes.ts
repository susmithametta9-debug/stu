/**
 * FOCUS SESSIONS API  (/api/focus)
 * ================================
 * The timer runs in the browser. When a focus block finishes, the UI saves
 * it here. Stats are computed by shared/focusStats.ts.
 *
 *   GET    /sessions          sessions from the last ?days=60
 *   POST   /sessions          { minutes, courseId?, label?, startedAt? }
 *   DELETE /sessions/:id
 */
import { desc, eq, gte } from "drizzle-orm";
import { Router } from "express";
import { db } from "../../database/connection";
import { nowIso, toIsoOrNull } from "../../database/dates";
import { focusSessions } from "../../database/schema";
import { LOCAL_USER_ID } from "../../http/localUser";
import {
  HttpError,
  optionalId,
  optionalNumber,
  optionalText,
  readId,
  requireNumber,
  route,
} from "../../http/routeHelpers";

export const focusRouter = Router();

focusRouter.get(
  "/sessions",
  route(req => {
    const days = optionalNumber(req.query.days) ?? 60;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
    return db
      .select()
      .from(focusSessions)
      .where(gte(focusSessions.startedAt, since))
      .orderBy(desc(focusSessions.startedAt))
      .all();
  })
);

focusRouter.post(
  "/sessions",
  route(req => {
    const minutes = requireNumber(req.body.minutes, "Minutes");
    if (minutes <= 0 || minutes > 600) throw new HttpError(400, "Minutes must be 1 to 600");
    return db
      .insert(focusSessions)
      .values({
        userId: LOCAL_USER_ID,
        courseId: optionalId(req.body.courseId),
        label: optionalText(req.body.label),
        minutes,
        startedAt: toIsoOrNull(req.body.startedAt) ?? nowIso(),
      })
      .returning()
      .get();
  })
);

focusRouter.delete(
  "/sessions/:id",
  route(req => {
    db.delete(focusSessions).where(eq(focusSessions.id, readId(req))).run();
  })
);
