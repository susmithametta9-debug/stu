import { describe, expect, it } from "vitest";
import { detectKind, extractSyllabusDates, findDates, findTimes, matchCourse, parseQuickAdd } from "./textDates";

// Wednesday, Sept 16 2026, 10:00 local time
const NOW = new Date(2026, 8, 16, 10, 0);
const day = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()];
const hm = (d: Date) => [d.getHours(), d.getMinutes()];

const courses = [
  { id: 1, title: "Calculus II", courseCode: "MATH 2043" },
  { id: 2, title: "Introduction to Psychology", courseCode: "PSY 1001" },
  { id: 3, title: "Data Structures and Algorithms", courseCode: "CIS 2168" },
  { id: 4, title: "Probability and Statistics", courseCode: "CIS 2033" },
];

describe("findDates", () => {
  it("reads month names, numbers and ISO dates", () => {
    expect(day(findDates("Midterm Oct 14", { now: NOW })[0].day)).toEqual([2026, 10, 14]);
    expect(day(findDates("Tue, October 14th, 2027", { now: NOW })[0].day)).toEqual([2027, 10, 14]);
    expect(day(findDates("due 14 Nov", { now: NOW })[0].day)).toEqual([2026, 11, 14]);
    expect(day(findDates("HW3 due 9/22", { now: NOW })[0].day)).toEqual([2026, 9, 22]);
    expect(day(findDates("on 2026-12-01", { now: NOW })[0].day)).toEqual([2026, 12, 1]);
  });

  it("puts a past date without a year into next year, unless the term window allows it", () => {
    expect(day(findDates("Jan 5", { now: NOW })[0].day)).toEqual([2027, 1, 5]);
    expect(day(findDates("Sep 2", { now: NOW, pastDays: 150 })[0].day)).toEqual([2026, 9, 2]);
    expect(day(findDates("Sep 2", { now: NOW, pastDays: 0 })[0].day)).toEqual([2027, 9, 2]);
  });

  it("reads relative words only when asked", () => {
    expect(findDates("tomorrow", { now: NOW })).toHaveLength(0);
    expect(day(findDates("tomorrow", { now: NOW, relative: true })[0].day)).toEqual([2026, 9, 17]);
    expect(day(findDates("fri", { now: NOW, relative: true })[0].day)).toEqual([2026, 9, 18]);
    expect(day(findDates("next wed", { now: NOW, relative: true })[0].day)).toEqual([2026, 9, 23]);
    expect(day(findDates("in 2 weeks", { now: NOW, relative: true })[0].day)).toEqual([2026, 9, 30]);
  });

  it("ignores words that only look like days or months", () => {
    expect(findDates("monitor the wedding, you may submit", { now: NOW, relative: true })).toHaveLength(0);
    expect(findDates("Feb 30", { now: NOW })).toHaveLength(0);
  });
});

describe("findTimes", () => {
  it("reads 12- and 24-hour times", () => {
    expect(findTimes("11:59pm").map(t => [t.hours, t.minutes])).toEqual([[23, 59]]);
    expect(findTimes("at 5 p.m.").map(t => [t.hours, t.minutes])).toEqual([[17, 0]]);
    expect(findTimes("12am").map(t => [t.hours, t.minutes])).toEqual([[0, 0]]);
    expect(findTimes("by 17:30").map(t => [t.hours, t.minutes])).toEqual([[17, 30]]);
    expect(findTimes("noon").map(t => [t.hours, t.minutes])).toEqual([[12, 0]]);
  });
});

describe("detectKind", () => {
  it("tells exams, quizzes, assignments and events apart", () => {
    expect(detectKind("Midterm 1")).toBe("exam");
    expect(detectKind("Final exam")).toBe("exam");
    expect(detectKind("Final project due")).toBe("assignment");
    expect(detectKind("Quiz 3")).toBe("quiz");
    expect(detectKind("HW5")).toBe("assignment");
    expect(detectKind("Lab report 2")).toBe("assignment");
    expect(detectKind("No class – Thanksgiving")).toBe("event");
    expect(detectKind("Chapter 4: Limits")).toBeNull();
  });
});

describe("matchCourse", () => {
  it("finds a course by code, nickname or initials", () => {
    expect(matchCourse("MATH 2043 quiz", courses)?.course.id).toBe(1);
    expect(matchCourse("calc hw 5", courses)?.course.id).toBe(1);
    expect(matchCourse("psych essay", courses)?.course.id).toBe(2);
    expect(matchCourse("dsa project", courses)?.course.id).toBe(3);
    expect(matchCourse("stats midterm", courses)?.course.id).toBe(4);
    expect(matchCourse("cis2033 hw", courses)?.course.id).toBe(4);
  });

  it("returns null when nothing matches", () => {
    expect(matchCourse("buy groceries", courses)).toBeNull();
  });
});

describe("parseQuickAdd", () => {
  it("reads course, kind, title, day and time", () => {
    const r = parseQuickAdd("calc hw 5 due fri 11:59pm", courses, NOW);
    expect(r).toMatchObject({ kind: "assignment", courseId: 1, title: "HW 5", hasTime: true });
    expect(day(r.date!)).toEqual([2026, 9, 18]);
    expect(hm(r.date!)).toEqual([23, 59]);
  });

  it("uses sensible default times", () => {
    const exam = parseQuickAdd("stats midterm oct 14", courses, NOW);
    expect(exam).toMatchObject({ kind: "exam", courseId: 4, title: "Midterm", hasTime: false });
    expect(hm(exam.date!)).toEqual([9, 0]);
    const essay = parseQuickAdd("psych essay tomorrow", courses, NOW);
    expect(hm(essay.date!)).toEqual([23, 59]);
  });

  it("falls back to a to-do", () => {
    expect(parseQuickAdd("buy printer ink", courses, NOW)).toMatchObject({ kind: "todo", title: "Buy printer ink", date: null });
    // coursework words but no course: still a to-do, so nothing is lost
    expect(parseQuickAdd("essay draft by sat", courses, NOW)).toMatchObject({ kind: "todo", title: "Essay draft" });
  });
});

describe("extractSyllabusDates", () => {
  const syllabus = `
CIS 2033 – Fall 2026 schedule
Week 1 | Sep 1 | Introduction, counting
Week 3 | Sep 15 | Chapter 2: Conditional probability
HW1 assigned 9/8, due 9/22 at 11:59 PM
Quiz 1 – Tue, Sep 29
Week 7 | Oct 14 | Midterm 1
Nov 26 – No class (Thanksgiving)
Final project due Dec 4
Final Exam: December 10, 2026, 8:00am
Office hours: Mondays 2-4pm
`;
  const items = extractSyllabusDates(syllabus, NOW);
  const byTitle = Object.fromEntries(items.map(i => [i.title, i]));

  it("finds every dated line, with the right kind", () => {
    expect(items.map(i => i.title)).toEqual([
      "Introduction, counting",
      "Chapter 2: Conditional probability",
      "HW1 assigned",
      "Quiz 1",
      "Midterm 1",
      "No class (Thanksgiving)",
      "Final project",
      "Final Exam",
    ]);
    expect(byTitle["Midterm 1"].kind).toBe("exam");
    expect(byTitle["Quiz 1"].kind).toBe("quiz");
    expect(byTitle["Final project"].kind).toBe("assignment");
    expect(byTitle["No class (Thanksgiving)"].kind).toBe("event");
  });

  it("prefers the due date and keeps times", () => {
    const hw = byTitle["HW1 assigned"];
    expect(day(hw.date)).toEqual([2026, 9, 22]);
    expect(hm(hw.date)).toEqual([23, 59]);
    expect(hm(byTitle["Final Exam"].date)).toEqual([8, 0]);
  });

  it("pre-selects deadlines and exams, not class topics", () => {
    expect(items.filter(i => i.suggested).map(i => i.title)).toEqual([
      "HW1 assigned",
      "Quiz 1",
      "Midterm 1",
      "Final project",
      "Final Exam",
    ]);
  });

  it("keeps early-term dates in this year", () => {
    expect(day(byTitle["Introduction, counting"].date)).toEqual([2026, 9, 1]);
  });
});
