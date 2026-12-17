/**
 * LOCAL USER
 * ==========
 * Student Hub runs on the student's own computer for one person.
 * There is no login, no account and no network. Every request belongs to
 * the local profile (users.id = 1), created by database/setup.ts.
 */
import { eq } from "drizzle-orm";
import { db } from "../database/connection";
import { users, type User } from "../database/schema";

export const LOCAL_USER_ID = 1;

export function getLocalUser(): User {
  return db.select().from(users).where(eq(users.id, LOCAL_USER_ID)).get()!;
}
