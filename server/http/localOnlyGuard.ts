/**
 * LOCAL-ONLY GUARD
 * ================
 * The server listens on 127.0.0.1, so other computers cannot reach it.
 * Two more protections stop OTHER WEBSITES open in the same browser from
 * touching the student's data:
 *
 *   1. Host check   rejects requests whose Host header is not localhost
 *                   (blocks "DNS rebinding" tricks).
 *   2. App header   every write (POST/PATCH/PUT/DELETE) must carry
 *                   `X-Student-Hub: 1`. Browsers will not let a foreign
 *                   site add custom headers to a request without
 *                   permission, which this server never grants.
 *
 * The UI adds the header automatically in client/src/lib/api.ts.
 */
import type { NextFunction, Request, Response } from "express";

export const APP_HEADER = "x-student-hub";
const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "[::1]"]);
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function localOnlyGuard(req: Request, res: Response, next: NextFunction) {
  const hostname = (req.headers.host ?? "").replace(/:\d+$/, "");
  if (!LOCAL_HOSTNAMES.has(hostname)) {
    res.status(403).json({ error: "Student Hub only accepts local connections." });
    return;
  }
  if (!SAFE_METHODS.has(req.method) && req.headers[APP_HEADER] !== "1") {
    res.status(403).json({ error: "Missing app header." });
    return;
  }
  next();
}
