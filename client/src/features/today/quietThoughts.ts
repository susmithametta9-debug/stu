/**
 * QUIET THOUGHTS
 * One calm line for the day, shown on Today. The same line all day, a new
 * one tomorrow. Written for this app; add your own.
 */
const QUIET_THOUGHTS = [
  "One page at a time.",
  "Slow is smooth, smooth is steady.",
  "Breathe in. Begin.",
  "The blossoms don't hurry, and still they bloom.",
  "Small steps, every day.",
  "Rest is part of the work.",
  "Begin where you are.",
  "Clear the desk, clear the mind.",
  "A little understanding beats a lot of memorizing.",
  "Be gentle with yourself today.",
  "Water, a stretch, then the next task.",
  "Focus on the one thing in front of you.",
];

export function quietThoughtForToday(date = new Date()) {
  const dayNumber = Math.floor(date.getTime() / 86_400_000);
  return QUIET_THOUGHTS[dayNumber % QUIET_THOUGHTS.length];
}
