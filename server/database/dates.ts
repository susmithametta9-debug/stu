/**
 * DATE HELPERS
 * All dates are stored as ISO-8601 strings ("2026-02-03T23:59:00.000Z").
 */

/** Current time as an ISO string. Use for createdAt / updatedAt. */
export function nowIso(): string {
  return new Date().toISOString();
}

/**
 * Turn anything date-like from a request body into an ISO string.
 * Empty values become null. Invalid dates become null.
 */
export function toIsoOrNull(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  const date = new Date(value as string);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
