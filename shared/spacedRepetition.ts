/**
 * SPACED REPETITION (flashcard scheduling)
 * ========================================
 * After you review a card you rate how well you remembered it.
 * The rating decides when you see the card again:
 *
 *   again  forgot it          -> see it again in 10 minutes
 *   hard   remembered, slowly -> interval grows a little
 *   good   remembered         -> interval grows by the card's "ease"
 *   easy   instant            -> interval grows a lot
 *
 * "ease" starts at 2.5 and moves with your ratings, so hard cards come back
 * often and easy cards drift weeks or months apart. This is the SM-2 idea
 * that apps like Anki use, simplified to four buttons.
 */

export type ReviewRating = "again" | "hard" | "good" | "easy";

export interface CardSchedule {
  ease: number; // multiplier, never below 1.3
  intervalDays: number; // days until next review
  repetitions: number; // successful reviews in a row
  lapses: number; // times forgotten
  dueAt: string; // ISO date of next review
}

const MIN_EASE = 1.3;
const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;

export function newCardSchedule(now = new Date()): CardSchedule {
  return { ease: 2.5, intervalDays: 0, repetitions: 0, lapses: 0, dueAt: now.toISOString() };
}

export function scheduleReview(
  card: CardSchedule,
  rating: ReviewRating,
  now = new Date()
): CardSchedule {
  let { ease, intervalDays, repetitions, lapses } = card;

  switch (rating) {
    case "again":
      return {
        ease: Math.max(MIN_EASE, ease - 0.2),
        intervalDays: 0,
        repetitions: 0,
        lapses: lapses + 1,
        dueAt: new Date(now.getTime() + 10 * MINUTE_MS).toISOString(),
      };
    case "hard":
      ease = Math.max(MIN_EASE, ease - 0.15);
      intervalDays = repetitions === 0 ? 1 : Math.max(1, intervalDays * 1.2);
      break;
    case "good":
      intervalDays = repetitions === 0 ? 1 : repetitions === 1 ? 3 : intervalDays * ease;
      break;
    case "easy":
      ease = ease + 0.15;
      intervalDays = repetitions === 0 ? 4 : intervalDays * ease * 1.3;
      break;
  }

  intervalDays = Math.round(intervalDays * 10) / 10;
  return {
    ease,
    intervalDays,
    repetitions: repetitions + 1,
    lapses,
    dueAt: new Date(now.getTime() + intervalDays * DAY_MS).toISOString(),
  };
}

/** Human label for the button, e.g. "10m", "1d", "3.5d", "2mo". */
export function describeInterval(card: CardSchedule, rating: ReviewRating, now = new Date()): string {
  const next = scheduleReview(card, rating, now);
  const ms = new Date(next.dueAt).getTime() - now.getTime();
  const minutes = ms / MINUTE_MS;
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const days = ms / DAY_MS;
  if (days < 30) return `${Math.round(days * 10) / 10}d`;
  return `${Math.round(days / 30)}mo`;
}

/**
 * Bulk import format: one card per line, front and back separated by
 * " :: " or a tab. Lines without a separator are skipped.
 *   "Derivative of x^2 :: 2x"
 */
export function parseCardLines(text: string): { front: string; back: string }[] {
  return text
    .split(/\r?\n/)
    .map(line => line.split(/\s*::\s*|\t/))
    .filter(parts => parts.length >= 2 && parts[0].trim() && parts.slice(1).join(" ").trim())
    .map(parts => ({ front: parts[0].trim(), back: parts.slice(1).join(" :: ").trim() }));
}
