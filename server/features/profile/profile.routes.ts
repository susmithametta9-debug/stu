/**
 * PROFILE & PREFERENCES API  (/api/profile)
 * =========================================
 *   GET    /     the student's name and preferences
 *   PATCH  /     change any of them
 *
 * The name lives on the users row. Everything else is a key/value pair in
 * the settings table, with defaults below for first launch.
 */
import { eq } from "drizzle-orm";
import { Router } from "express";
import type { Profile } from "../../../shared/models";
import { db } from "../../database/connection";
import { nowIso } from "../../database/dates";
import { settings, users } from "../../database/schema";
import { getLocalUser, LOCAL_USER_ID } from "../../http/localUser";
import { route } from "../../http/routeHelpers";

export const profileRouter = Router();

const DEFAULTS: Omit<Profile, "name"> = {
  school: "",
  semester: "",
  focusMinutes: 25,
  breakMinutes: 5,
  dailyFocusGoal: 120,
};

export function readProfile(): Profile {
  const stored = new Map(db.select().from(settings).all().map(row => [row.key, row.value]));
  const read = <K extends keyof typeof DEFAULTS>(key: K): (typeof DEFAULTS)[K] => {
    const raw = stored.get(key);
    if (raw === undefined || raw === null) return DEFAULTS[key];
    return (typeof DEFAULTS[key] === "number" ? Number(raw) : raw) as (typeof DEFAULTS)[K];
  };
  return {
    name: getLocalUser().name ?? "Student",
    school: read("school"),
    semester: read("semester"),
    focusMinutes: read("focusMinutes"),
    breakMinutes: read("breakMinutes"),
    dailyFocusGoal: read("dailyFocusGoal"),
  };
}

profileRouter.get("/", route(readProfile));

profileRouter.patch(
  "/",
  route(req => {
    const body = req.body as Partial<Profile>;
    if (typeof body.name === "string" && body.name.trim()) {
      db.update(users)
        .set({ name: body.name.trim(), updatedAt: nowIso() })
        .where(eq(users.id, LOCAL_USER_ID))
        .run();
    }
    for (const key of Object.keys(DEFAULTS) as (keyof typeof DEFAULTS)[]) {
      if (!(key in body)) continue;
      const value = String(body[key] ?? "");
      db.insert(settings)
        .values({ key, value })
        .onConflictDoUpdate({ target: settings.key, set: { value } })
        .run();
    }
    return readProfile();
  })
);
