/**
 * ROUTE HELPERS
 * =============
 * Small tools every feature's routes use, so each route handler can stay
 * short and read top to bottom.
 *
 *   router.get("/:id", route(req => {
 *     const id = readId(req);
 *     const course = db.select()...get();
 *     if (!course) throw new HttpError(404, "Course not found");
 *     return course;               // <- sent to the browser as JSON
 *   }));
 */
import type { NextFunction, Request, Response } from "express";

/** Throw this to send an error status with a friendly message. */
export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type Handler = (req: Request, res: Response) => unknown | Promise<unknown>;

/**
 * Wrap a handler: whatever it returns is sent as JSON, and any thrown
 * error goes to `errorHandler` below. If the handler already sent a
 * response itself (e.g. a file download), nothing more is sent.
 */
export function route(handler: Handler) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve()
      .then(() => handler(req, res))
      .then(result => {
        if (!res.headersSent) res.json(result ?? { ok: true });
      })
      .catch(next);
  };
}

/** Last middleware in the app: turns errors into JSON `{ error }`. */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  if ((err as { code?: string })?.code === "SQLITE_CONSTRAINT_FOREIGNKEY") {
    res.status(400).json({ error: "That refers to a course, category or notebook that doesn't exist." });
    return;
  }
  console.error("[server] Unexpected error:", err);
  const message = err instanceof Error ? err.message : "Something went wrong";
  res.status(500).json({ error: message });
}

// ---------------------------------------------------------------------------
// Reading input safely
// ---------------------------------------------------------------------------

/** Read a numeric route parameter like /courses/:id. */
export function readId(req: Request, name = "id"): number {
  const id = Number(req.params[name]);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, `Invalid ${name}`);
  return id;
}

/** A required, non-empty string from the request body. */
export function requireText(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new HttpError(400, `${field} is required`);
  }
  return value.trim();
}

/** An optional string: trimmed, or null when empty. */
export function optionalText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return value.trim() || null;
}

/** An optional number: null when missing or not a number. */
export function optionalNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** An optional row id: a positive whole number, otherwise null. */
export function optionalId(value: unknown): number | null {
  const n = optionalNumber(value);
  return n !== null && Number.isInteger(n) && n > 0 ? n : null;
}

/** A required number. */
export function requireNumber(value: unknown, field: string): number {
  const n = optionalNumber(value);
  if (n === null) throw new HttpError(400, `${field} must be a number`);
  return n;
}

/** Booleans are stored as 0 / 1 in SQLite. */
export function toFlag(value: unknown): number {
  return value === true || value === 1 || value === "1" || value === "true" ? 1 : 0;
}

/**
 * Copy only the keys present in `body` (PATCH semantics), passing each
 * through its converter. Keys not listed are ignored.
 */
export function pickPatch<T extends Record<string, (v: unknown) => unknown>>(
  body: Record<string, unknown>,
  converters: T
): Partial<{ [K in keyof T]: ReturnType<T[K]> }> {
  const patch: Record<string, unknown> = {};
  for (const key of Object.keys(converters)) {
    if (key in body) patch[key] = converters[key](body[key]);
  }
  return patch as Partial<{ [K in keyof T]: ReturnType<T[K]> }>;
}
