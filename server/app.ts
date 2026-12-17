/**
 * THE EXPRESS APP
 * ===============
 * This file is the table of contents for the whole API: every feature's
 * router is mounted here under its URL. To see what a URL does, open the
 * matching file in server/features/<feature>/.
 */
import express, { Router } from "express";
import { assignmentsRouter } from "./features/assignments/assignments.routes";
import { backupRouter } from "./features/backup/backup.routes";
import { calendarRouter } from "./features/calendar/calendar.routes";
import { coursesRouter } from "./features/courses/courses.routes";
import { filesRouter } from "./features/files/files.routes";
import { flashcardsRouter } from "./features/flashcards/flashcards.routes";
import { focusRouter } from "./features/focus/focus.routes";
import { gradesRouter } from "./features/grades/grades.routes";
import { notebooksRouter, notesRouter } from "./features/notes/notes.routes";
import { profileRouter } from "./features/profile/profile.routes";
import { quizzesRouter } from "./features/quizzes/quizzes.routes";
import { todosRouter } from "./features/todos/todos.routes";
import { localOnlyGuard } from "./http/localOnlyGuard";
import { errorHandler } from "./http/routeHelpers";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");

  const api = Router();
  api.use(localOnlyGuard);
  api.use(express.json({ limit: "10mb" }));

  //       URL prefix         feature folder
  api.use("/profile", profileRouter); //         profile/
  api.use("/courses", coursesRouter); //         courses/
  api.use("/assignments", assignmentsRouter); // assignments/
  api.use("/quizzes", quizzesRouter); //         quizzes/
  api.use("/calendar", calendarRouter); //       calendar/
  api.use("/todos", todosRouter); //             todos/
  api.use("/notebooks", notebooksRouter); //     notes/
  api.use("/notes", notesRouter); //             notes/
  api.use("/files", filesRouter); //             files/
  api.use("/grades", gradesRouter); //           grades/
  api.use("/focus", focusRouter); //             focus/
  api.use("/flashcards", flashcardsRouter); //   flashcards/
  api.use("/backup", backupRouter); //           backup/

  api.use((_req, res) => res.status(404).json({ error: "Unknown API route" }));
  api.use(errorHandler);

  app.use("/api", api);
  return app;
}
