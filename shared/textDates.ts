/**
 * TEXT → DATES
 * Reads dates, times, courses and "what kind of thing is this" out of plain
 * English. Two users of it:
 *
 *   parseQuickAdd("calc hw 5 due fri 11:59pm", courses)
 *     → { kind: "assignment", courseId: 3, title: "HW 5", date: <Fri 23:59> }
 *
 *   extractSyllabusDates(pastedSyllabus)
 *     → one item per line that has a date ("Midterm 1", Oct 14, exam)
 *
 * No AI, no network: just patterns. Everything is a pure function of the text
 * and "now", so it is easy to test (see textDates.test.ts).
 */

export type ItemKind = "exam" | "quiz" | "assignment" | "event";

// ---------------------------------------------------------------------------
// Dates and times
// ---------------------------------------------------------------------------

const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const WEEKDAY = "(sun(?:day)?|mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?)";
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const SMALL_NUMBERS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5 };

/** A piece of text that names a day. */
export interface DateHit {
  index: number;
  end: number;
  /** The calendar day, at midnight local time. */
  day: Date;
}

/** A piece of text that names a time of day. */
export interface TimeHit {
  index: number;
  end: number;
  hours: number;
  minutes: number;
}

export interface DateOptions {
  /** "Today" for relative words and for guessing a missing year. */
  now?: Date;
  /** Read "tomorrow", "fri", "in 3 days"? (Off for syllabi, where "Mon" is a column.) */
  relative?: boolean;
  /**
   * A date without a year is put in the current year, unless that is more than
   * this many days ago, in which case it means next year.
   * Quick add uses 0 (always upcoming); syllabi use ~150 (the term may have started).
   */
  pastDays?: number;
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

function validDay(year: number, month: number, day: number): Date | null {
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  const date = new Date(year, month, day);
  return date.getMonth() === month ? date : null; // rejects Feb 30
}

function withYear(month: number, day: number, year: string | undefined, now: Date, pastDays: number): Date | null {
  if (year) {
    const y = Number(year) < 100 ? 2000 + Number(year) : Number(year);
    return validDay(y, month, day);
  }
  const today = startOfDay(now);
  const date = validDay(today.getFullYear(), month, day);
  if (!date) return null;
  return date < addDays(today, -pastDays) ? validDay(today.getFullYear() + 1, month, day) : date;
}

/** Every date mentioned in the text, left to right, without overlaps. */
export function findDates(text: string, options: DateOptions = {}): DateHit[] {
  const now = options.now ?? new Date();
  const pastDays = options.pastDays ?? 0;
  const today = startOfDay(now);
  const hits: DateHit[] = [];

  const scan = (pattern: RegExp, toDay: (m: RegExpExecArray) => Date | null) => {
    for (const m of text.matchAll(new RegExp(pattern.source, "gi"))) {
      const day = toDay(m as RegExpExecArray);
      if (day) hits.push({ index: m.index!, end: m.index! + m[0].length, day });
    }
  };

  // 2026-10-14
  scan(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/, m => validDay(+m[1], +m[2] - 1, +m[3]));
  // (Tue,) Oct 14(th)(, 2026)
  scan(new RegExp(`\\b(?:${WEEKDAY},?\\s+)?${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?(?![\\d:])`), m =>
    withYear(MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()), +m[3], m[4], now, pastDays)
  );
  // 14(th) (of) October (2026)
  scan(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}(?:,?\\s+(\\d{4}))?\\b`), m =>
    withYear(MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()), +m[1], m[3], now, pastDays)
  );
  // 10/14 or 10/14/26 (US order)
  scan(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?\b/, m => withYear(+m[1] - 1, +m[2], m[3], now, pastDays));

  if (options.relative) {
    scan(/\b(today|tonight|tomorrow|tmrw|tmr)\b/, m => addDays(today, /^ton|^tod/i.test(m[1]) ? 0 : 1));
    scan(/\bin\s+(\d+|an?|one|two|three|four|five)\s+(day|week)s?\b/, m => {
      const n = SMALL_NUMBERS[m[1].toLowerCase()] ?? Number(m[1]);
      return addDays(today, m[2].toLowerCase() === "week" ? n * 7 : n);
    });
    scan(new RegExp(`\\b(next\\s+|this\\s+)?${WEEKDAY}\\b`), m => {
      const target = WEEKDAYS.indexOf(m[2].slice(0, 3).toLowerCase());
      let diff = (target - today.getDay() + 7) % 7;
      if (diff === 0 && m[1]?.toLowerCase().startsWith("next")) diff = 7;
      return addDays(today, diff);
    });
  }

  // Keep the earliest, then longest, match wherever two overlap.
  hits.sort((a, b) => a.index - b.index || b.end - a.end);
  const kept: DateHit[] = [];
  for (const hit of hits) if (!kept.length || hit.index >= kept[kept.length - 1].end) kept.push(hit);
  return kept;
}

/** Every time of day mentioned: 11:59pm, 5 pm, 17:00, noon, midnight. */
export function findTimes(text: string): TimeHit[] {
  const hits: TimeHit[] = [];
  const pattern = /\b(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\.?(?![a-z])|\b(\d{1,2}):(\d{2})\b|\b(noon|midnight)\b/gi;
  for (const m of text.matchAll(pattern)) {
    let hours: number;
    let minutes: number;
    if (m[6]) {
      [hours, minutes] = m[6].toLowerCase() === "noon" ? [12, 0] : [23, 59];
    } else if (m[3]) {
      hours = (+m[1] % 12) + (m[3].toLowerCase() === "p" ? 12 : 0);
      minutes = m[2] ? +m[2] : 0;
    } else {
      hours = +m[4];
      minutes = +m[5];
    }
    if (hours > 23 || minutes > 59) continue;
    hits.push({ index: m.index!, end: m.index! + m[0].length, hours, minutes });
  }
  return hits;
}

/** The time that belongs to a date: the nearest one just after it (or just before). */
function timeFor(date: DateHit, times: TimeHit[]): TimeHit | undefined {
  return (
    times.find(t => t.index >= date.end && t.index - date.end <= 25) ??
    times.find(t => t.end <= date.index && date.index - t.end <= 12)
  );
}

// ---------------------------------------------------------------------------
// What kind of thing is it?
// ---------------------------------------------------------------------------

const QUIZ = /\bquiz(?:zes)?\b/i;
const EXAM = /\b(midterms?|exams?|tests?|finals?)\b/i;
const FINAL_WORK = /\bfinal\s+(project|paper|essay|report|presentation|portfolio)\b/i;
const ASSIGNMENT =
  /\b(hw\s*\d*|homework|assignments?|projects?|essays?|papers?|labs?|lab reports?|reports?|problem sets?|psets?|ps\s?\d+|presentations?|due|submit|submission|deliverables?|reading responses?|responses?|discussion posts?|worksheets?|drafts?|portfolio)\b/i;
const EVENT =
  /\b(no class|holiday|break|recess|review session|office hours|reading day|last day|first day|drop|withdraw|lecture|class)\b/i;

/** Exam, quiz, assignment, event, or null when the text gives no hint. */
export function detectKind(text: string): ItemKind | null {
  if (QUIZ.test(text)) return "quiz";
  if (FINAL_WORK.test(text)) return "assignment";
  if (EXAM.test(text)) return "exam";
  if (ASSIGNMENT.test(text)) return "assignment";
  if (EVENT.test(text)) return "event";
  return null;
}

/** When something is due if the text names a day but no time. */
export function defaultTime(kind: ItemKind | "todo"): [number, number] {
  return kind === "exam" || kind === "quiz" || kind === "event" ? [9, 0] : [23, 59];
}

// ---------------------------------------------------------------------------
// Which course?
// ---------------------------------------------------------------------------

export interface CourseLike {
  id: number;
  title: string;
  courseCode?: string | null;
}

// Words that say nothing about which course is meant.
const TITLE_NOISE = new Set(
  "intro introduction to of and the in for a an i ii iii iv principles fundamentals foundations advanced general topics seminar survey basic applied elementary course"
    .split(" ")
);
const TOKEN_NOISE = new Set(
  "the and for due our new are not all can read study review final exam exams quiz test paper project lab report essay chapter week class lecture next this today tomorrow tonight hw homework midterm submit with from into".split(
    " "
  )
);

/** "calc" → calculus, "stats" → statistics, "bio" → biology. */
function isNickname(token: string, word: string): boolean {
  const stem = token.endsWith("s") && token.length > 3 ? token.slice(0, -1) : token;
  return word.length > token.length && (word.startsWith(token) || word.startsWith(stem));
}

export interface CourseHit {
  course: CourseLike;
  index: number;
  end: number;
}

/** The course the text refers to, by code ("CIS 2033"), name ("calc" → Calculus) or initials ("dsa"). */
export function matchCourse(text: string, courses: CourseLike[]): CourseHit | null {
  let best: (CourseHit & { score: number }) | null = null;
  const consider = (course: CourseLike, index: number, end: number, score: number) => {
    if (!best || score > best.score) best = { course, index, end, score };
  };

  for (const course of courses) {
    const code = course.courseCode?.trim();
    if (code) {
      const [, subject, number] = code.match(/^([a-z]+)\s*-?\s*(\d+\w*)/i) ?? [];
      if (subject && number) {
        const full = new RegExp(`\\b${subject}\\s*-?\\s*${number}\\b`, "i").exec(text);
        if (full) consider(course, full.index, full.index + full[0].length, 4);
        // the subject alone ("cis hw 3"), when no other course shares it
        const sameSubject = courses.filter(c => c.courseCode?.trim().toLowerCase().startsWith(subject.toLowerCase()));
        const alone = new RegExp(`\\b${subject}\\b`, "i").exec(text);
        if (alone && sameSubject.length === 1) consider(course, alone.index, alone.index + alone[0].length, 3);
      }
    }
  }

  for (const m of text.matchAll(/[a-z][a-z0-9]*/gi)) {
    const token = m[0].toLowerCase();
    if (token.length < 3 || TOKEN_NOISE.has(token)) continue;
    for (const course of courses) {
      const words = course.title.toLowerCase().split(/[^a-z0-9]+/).filter(w => w && !TITLE_NOISE.has(w));
      const initials = words.map(w => w[0]).join("");
      if (words.some(w => w === token)) consider(course, m.index!, m.index! + token.length, 2.5);
      else if (words.some(w => isNickname(token, w))) consider(course, m.index!, m.index! + token.length, 2);
      else if (initials.length >= 3 && initials === token) consider(course, m.index!, m.index! + token.length, 2);
    }
  }

  if (!best) return null;
  const { course, index, end } = best;
  return { course, index, end };
}

// ---------------------------------------------------------------------------
// Titles
// ---------------------------------------------------------------------------

/** Cut the given spans out of the text (they are replaced by a marker). */
function cut(text: string, spans: { index: number; end: number }[]): string {
  let out = text;
  for (const s of [...spans].sort((a, b) => b.index - a.index)) {
    out = out.slice(0, s.index) + "\u0000" + out.slice(s.end);
  }
  return out;
}

function tidyTitle(text: string): string {
  return text
    .replace(/\b(hw|ps|pset)\b/gi, w => w.toUpperCase())
    .replace(/\s+/g, " ")
    .replace(/^[\s\-–—:|,.;•·*]+|[\s\-–—:|,.;•·*]+$/g, "")
    .replace(/^./, c => c.toUpperCase());
}

// ---------------------------------------------------------------------------
// Quick add
// ---------------------------------------------------------------------------

export interface QuickAddResult {
  /** "todo" when there's no course, or nothing says it's coursework. */
  kind: ItemKind | "todo";
  title: string;
  courseId: number | null;
  /** Local date and time, or null when no day was named. */
  date: Date | null;
  /** Whether the text named a time (otherwise a default was used). */
  hasTime: boolean;
}

/** "calc hw 5 due fri 11:59pm" → an assignment for Calculus due Friday at 23:59. */
export function parseQuickAdd(text: string, courses: CourseLike[], now: Date = new Date()): QuickAddResult {
  const courseHit = matchCourse(text, courses);
  const dateHit = findDates(text, { now, relative: true, pastDays: 0 })[0];
  const times = findTimes(text);
  const timeHit = dateHit ? timeFor(dateHit, times) : times[0];

  const detected = detectKind(text);
  const kind: QuickAddResult["kind"] = detected && courseHit ? detected : "todo";

  let date: Date | null = null;
  if (dateHit || timeHit) {
    const day = dateHit?.day ?? startOfDay(now);
    const [h, m] = timeHit ? [timeHit.hours, timeHit.minutes] : defaultTime(kind);
    date = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
    // "5pm" alone, already past today → tomorrow
    if (!dateHit && date < now) date = addDays(date, 1);
    date.setHours(h, m);
  }

  const spans = [courseHit, dateHit, timeHit].filter(Boolean) as { index: number; end: number }[];
  let rest = cut(text, spans);
  // filler that only made sense next to the date: "due", "by fri", "at 5pm"
  rest = rest.replace(/\b(due|by|at|on|before)\s*(?=\u0000)/gi, "").replace(/\bdue\b/gi, "").replace(/\u0000/g, " ");
  const title = tidyTitle(rest) || (kind === "todo" ? "To-do" : tidyTitle(kind));

  return { kind, title, courseId: courseHit?.course.id ?? null, date, hasTime: Boolean(timeHit) };
}

// ---------------------------------------------------------------------------
// Syllabus
// ---------------------------------------------------------------------------

export interface SyllabusItem {
  /** Which line of the pasted text it came from (0-based). */
  line: number;
  title: string;
  kind: ItemKind;
  date: Date;
  hasTime: boolean;
  /** Deadlines and exams are pre-selected; plain class topics are not. */
  suggested: boolean;
}

const WEEKDAY_WORD = new RegExp(`^${WEEKDAY}\\.?$`, "i");

/** Every line with a date becomes an item; the rest of the line becomes its title. */
export function extractSyllabusDates(text: string, now: Date = new Date()): SyllabusItem[] {
  const items: SyllabusItem[] = [];
  const seen = new Set<string>();

  text.split(/\r?\n/).forEach((raw, line) => {
    const lineText = raw.trim();
    if (!lineText || lineText.length > 300) return;
    const dates = findDates(lineText, { now, relative: false, pastDays: 150 });
    if (!dates.length) return;

    // "assigned 9/1, due 9/8" → the due date
    const due = dates.find(d => /\bdue\b[^\d]{0,12}$/i.test(lineText.slice(Math.max(0, d.index - 16), d.index)));
    const dateHit = due ?? dates[0];
    const times = findTimes(lineText);
    const timeHit = timeFor(dateHit, times);

    const kind = detectKind(lineText) ?? "event";
    const rest = cut(lineText, [...dates, ...times]).replace(/\bdue\b/gi, " ");
    // Table rows ("Week 5 | Oct 14 | Midterm 1") → keep the cells that say something.
    const cells = rest
      .split(/\u0000|[|\t•·]|\s[-–—:]\s|\s{2,}|^\s*[-–—:]|[-–—:]\s*$/)
      .map(c => c.trim().replace(/^[-–—:,.;*)\s]+|[-–—:,;*(\s]+$/g, ""))
      .filter(c => c && !/^\d+$/.test(c) && !/^(week|wk|day|lecture|class)\s*\d+$/i.test(c) && !WEEKDAY_WORD.test(c));
    const title = tidyTitle(cells.find(c => detectKind(c) && detectKind(c) !== "event") ?? cells.join(" – ")).slice(0, 120);
    if (!title) return;

    const [h, m] = timeHit ? [timeHit.hours, timeHit.minutes] : defaultTime(kind);
    const date = new Date(dateHit.day.getFullYear(), dateHit.day.getMonth(), dateHit.day.getDate(), h, m);
    const key = `${title.toLowerCase()}|${date.toISOString()}`;
    if (seen.has(key)) return;
    seen.add(key);
    items.push({ line, title, kind, date, hasTime: Boolean(timeHit), suggested: kind !== "event" });
  });

  return items;
}
