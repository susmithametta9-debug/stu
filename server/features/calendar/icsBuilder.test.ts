import { describe, expect, it } from "vitest";
import { buildIcs } from "./icsBuilder";

describe("buildIcs", () => {
  it("writes a valid calendar with escaped text", () => {
    const ics = buildIcs(
      "Student Hub",
      [{ uid: "assignment-1", title: "HW 1; part A, B", start: new Date("2026-02-03T23:59:00Z") }],
      new Date("2026-01-01T00:00:00Z")
    );
    expect(ics).toContain("BEGIN:VCALENDAR\r\n");
    expect(ics).toContain("DTSTART:20260203T235900Z");
    expect(ics).toContain("DTEND:20260204T005900Z");
    expect(ics).toContain("SUMMARY:HW 1\\; part A\\, B");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });

  it("folds long lines", () => {
    const ics = buildIcs("x", [{ uid: "1", title: "a".repeat(200), start: new Date() }]);
    for (const line of ics.split("\r\n")) expect(line.length).toBeLessThanOrEqual(75);
  });
});
