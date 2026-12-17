/**
 * DATE HELPERS (UI)
 * =================
 * The server stores ISO strings. These helpers turn them into friendly
 * text and convert form inputs back.
 */
import { differenceInCalendarDays, format, isToday, isTomorrow } from "date-fns";

/** "Today 11:59 PM", "Tomorrow 9:00 AM", "Fri, Dec 19 11:59 PM" */
export function formatDue(iso: string | null | undefined): string {
  if (!iso) return "No due date";
  const date = new Date(iso);
  const time = format(date, "h:mm a");
  if (isToday(date)) return `Today ${time}`;
  if (isTomorrow(date)) return `Tomorrow ${time}`;
  return format(date, "EEE, MMM d") + ` ${time}`;
}

/** Whole days from today: 0 = today, 1 = tomorrow, -2 = two days ago. */
export function daysUntil(iso: string, now = new Date()): number {
  return differenceInCalendarDays(new Date(iso), now);
}

/** "in 3 days", "today", "2 days ago" */
export function relativeDays(iso: string): string {
  const d = daysUntil(iso);
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d === -1) return "yesterday";
  return d > 0 ? `in ${d} days` : `${-d} days ago`;
}

/** ISO -> value for <input type="datetime-local"> (local time). */
export function toDateTimeInput(iso: string | null | undefined): string {
  return iso ? format(new Date(iso), "yyyy-MM-dd'T'HH:mm") : "";
}

/** <input type="datetime-local"> value -> ISO (or null when empty). */
export function fromDateTimeInput(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

/** <input type="date"> value -> ISO at 11:59 PM local time (a sensible "due by"). */
export function fromDateInputEndOfDay(value: string): string | null {
  return value ? new Date(`${value}T23:59`).toISOString() : null;
}

/** 95 -> "1h 35m", 25 -> "25m" */
export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
