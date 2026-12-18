# shared/

Code used by both the server and the screens.

| File | What it is | Tests |
| --- | --- | --- |
| `models.ts` | Data types, taken straight from the database schema. | |
| `grades.ts` | Weighted grades, drop-lowest, "what do I need?", letter grades, GPA. | `grades.test.ts` |
| `spacedRepetition.ts` | When a flashcard should come back after each rating. | `spacedRepetition.test.ts` |
| `focusStats.ts` | Minutes today and this week, streaks, time per course. | `focusStats.test.ts` |
| `textDates.ts` | Plain English → dates, times, courses and kinds. Powers quick add and syllabus import. | `textDates.test.ts` |

Everything here is a pure function: no database, no React. That makes it the
easiest code in the project to read and to test.
