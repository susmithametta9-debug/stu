/**
 * CANVAS ZIP IMPORT
 * =================
 * Canvas lets students download an "offline course export" ZIP.
 * This turns that ZIP into a course with its assignments, quizzes and files.
 *
 * Steps
 *   1. Open the ZIP and find viewer/course-data.js (Canvas' data file).
 *   2. Parse it (./canvasExportParser.ts).
 *   3. Insert the course, then its assignments, quizzes and files,
 *      all in ONE transaction: either everything is saved or nothing is.
 */
import AdmZip from "adm-zip";
import { db } from "../../../database/connection";
import { nowIso, toIsoOrNull } from "../../../database/dates";
import { assignments, attachments, courses, quizzes } from "../../../database/schema";
import { HttpError } from "../../../http/routeHelpers";
import { extractCourseOutline, parseCanvasCourseData } from "./canvasExportParser";

export interface CanvasImportResult {
  courseId: number;
  title: string;
  assignmentCount: number;
  quizCount: number;
  fileCount: number;
}

export function importCanvasZip(
  zipBuffer: Buffer,
  zipFileName: string,
  userId: number
): CanvasImportResult {
  const entries = new AdmZip(zipBuffer).getEntries();

  const courseDataEntry = entries.find(
    e => e.name === "course-data.js" || e.entryName.endsWith("/viewer/course-data.js")
  );
  if (!courseDataEntry) {
    throw new HttpError(400, "This doesn't look like a Canvas export (course-data.js is missing).");
  }

  const parsed = parseCanvasCourseData(courseDataEntry.getData().toString("utf8"));
  const fileEntries = entries.filter(
    e =>
      !e.isDirectory &&
      e.entryName.includes("viewer/files/") &&
      !e.entryName.endsWith(".js") &&
      !e.entryName.endsWith(".html")
  );

  const now = nowIso();
  const title =
    parsed.course.name && parsed.course.name !== "Untitled Course"
      ? parsed.course.name
      : guessCourseNameFromZipName(zipFileName);

  return db.transaction(tx => {
    const course = tx
      .insert(courses)
      .values({
        userId,
        title,
        description: parsed.course.description || null,
        courseCode: parsed.course.code || guessCourseNameFromZipName(zipFileName),
        outline: extractCourseOutline(parsed.pages),
        createdAt: now,
        updatedAt: now,
      })
      .returning()
      .get();

    for (const a of parsed.assignments) {
      tx.insert(assignments)
        .values({
          courseId: course.id,
          title: a.title,
          description: a.description || null,
          dueDate: toIsoOrNull(a.dueAt),
          lockDate: toIsoOrNull(a.lockAt),
          unlockDate: toIsoOrNull(a.unlockAt),
          pointsPossible: a.pointsPossible ?? 0,
          submissionType: a.submissionTypes ?? null,
          isGraded: a.graded ? 1 : 0,
          createdAt: now,
          updatedAt: now,
        })
        .run();
    }

    for (const q of parsed.quizzes) {
      tx.insert(quizzes)
        .values({
          courseId: course.id,
          title: q.title,
          description: q.description || null,
          dueDate: toIsoOrNull(q.dueAt),
          lockDate: toIsoOrNull(q.lockAt),
          unlockDate: toIsoOrNull(q.unlockAt),
          pointsPossible: q.pointsPossible ?? 0,
          createdAt: now,
          updatedAt: now,
        })
        .run();
    }

    for (const file of fileEntries) {
      tx.insert(attachments)
        .values({
          userId,
          courseId: course.id,
          fileName: file.name,
          fileSize: file.header.size,
          fileType: file.name.split(".").pop() || "file",
          filePath: file.entryName,
          fileData: file.getData(),
          uploadedAt: now,
        })
        .run();
    }

    return {
      courseId: course.id,
      title,
      assignmentCount: parsed.assignments.length,
      quizCount: parsed.quizzes.length,
      fileCount: fileEntries.length,
    };
  });
}

/** "Sec-004-Spring-2026-CIS-2166-2026-Jan-25_16-27.zip" -> "CIS 2166" */
export function guessCourseNameFromZipName(zipFileName: string): string {
  const base = zipFileName.replace(/\.zip$/i, "");
  const code = base.match(/([A-Z]{2,})[\s-]?(\d{3,4})/i);
  if (code) return `${code[1].toUpperCase()} ${code[2]}`;
  return base.replace(/[-_]/g, " ").replace(/\d{4} \w{3} \d{2}.*$/, "").trim() || "Untitled Course";
}
