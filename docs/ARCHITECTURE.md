# Architecture reference

The full map. For a guided first read, see [HOW_TO_READ_THIS_CODE.md](HOW_TO_READ_THIS_CODE.md).

## Folder map

```
student-hub/
├── client/                     THE SCREENS (React + Tailwind)
│   ├── index.html              the one HTML page; React fills <div id="root">
│   └── src/
│       ├── main.tsx            entry point
│       ├── index.css           colors (light + dark), fonts, gentle animations
│       ├── assets/fonts/       the tiny kanji font (made by scripts/build-kanji-font.py)
│       ├── app/
│       │   ├── App.tsx         providers + page switcher
│       │   ├── routes.tsx      THE LIST OF PAGES (sidebar, shortcuts, search read it)
│       │   └── ThemeContext.tsx light / dark mode
│       ├── lib/                plumbing every page uses
│       │   ├── api.ts          the only way to call the server
│       │   ├── queries.ts      data hooks (useCourses, useTodos, ...) + cache keys
│       │   ├── dates.ts        "Tomorrow 9:00 AM", form date conversions
│       │   ├── courseColors.ts one color per course
│       │   └── utils.ts        cn() for combining CSS classes
│       ├── components/
│       │   ├── art/            THE ILLUSTRATIONS, all drawn in SVG code:
│       │   │                   Landscape (painted scene for each time of day),
│       │   │                   timeOfDay (its palettes + which scene to show),
│       │   │                   FallingPetals, DistantHills, Enso (brush logo), Hanko (seal)
│       │   ├── layout/         AppShell (sidebar, top bar), CommandPalette (Ctrl+K),
│       │   │                   Scenery (the quiet background, built from art/)
│       │   ├── common/         small shared pieces used by many pages
│       │   └── ui/             the shadcn/ui kit (buttons, dialogs...); rarely edited
│       ├── hooks/              helpers used by the ui kit
│       └── features/           ONE FOLDER PER PAGE
│           ├── today/          TodayPage + TodayHero, TodayStats, WeekAhead,
│           │                   ExamCountdown, WorkloadStrip, quietThoughts
│           ├── capture/        QuickAdd, SyllabusImport, saveItem (not a page:
│           │                   opened from anywhere via openCapture.ts)
│           ├── assignments/    AssignmentsPage, AddAssignmentDialog
│           ├── calendar/       CalendarPage
│           ├── todos/          TodosPage
│           ├── notes/          NotesPage, NoteEditor, RichTextEditor, useAutosave
│           ├── flashcards/     FlashcardsPage, DeckEditor, ReviewSession (flip cards)
│           ├── focus/          FocusPage, useFocusTimer, ZenMode (full-screen focus)
│           ├── grades/         GradesPage, CourseGradebook
│           ├── courses/        CoursesPage, ImportCanvasCard
│           ├── files/          FilesPage
│           └── settings/       SettingsPage
│
├── server/                     THE LOCAL API (Express) + DATABASE (SQLite)
│   ├── main.ts                 entry point: start the server on 127.0.0.1
│   ├── app.ts                  THE LIST OF API URLS (mounts every feature)
│   ├── database/
│   │   ├── schema.ts           table definitions (typed)
│   │   ├── setup.ts            CREATE TABLE statements + upgrades
│   │   ├── connection.ts       opens the file, applies a pending restore
│   │   └── dates.ts            nowIso(), toIsoOrNull()
│   ├── http/
│   │   ├── routeHelpers.ts     route(), HttpError, input readers
│   │   ├── localOnlyGuard.ts   blocks other websites and other computers
│   │   ├── localUser.ts        the single local profile
│   │   └── frontend.ts         serves the UI (Vite in dev, files in production)
│   └── features/               ONE FOLDER PER API AREA
│       ├── profile/            name + preferences
│       ├── courses/            courses + canvas/ (ZIP import, parsers)
│       ├── assignments/        assignments + "paste from Canvas"
│       ├── quizzes/
│       ├── calendar/           exams + .ics export (icsBuilder)
│       ├── todos/
│       ├── notes/              notebooks + notes
│       ├── files/              upload / download
│       ├── grades/             categories, scores, GPA summary
│       ├── focus/              focus sessions
│       ├── flashcards/         decks, cards, reviews
│       └── backup/             download / restore the database
│
├── shared/                     LOGIC + TYPES USED BY BOTH SIDES
│   ├── models.ts               data types (re-exported from the schema)
│   ├── grades.ts               grade math, what-if solver, GPA
│   ├── spacedRepetition.ts     flashcard scheduling
│   └── focusStats.ts           focus totals and streaks
│
├── desktop/                    THE DOWNLOADABLE APP (Electron); see desktop/README.md
│   ├── main.ts                 starts the server, opens the window, quits cleanly
│   ├── serverProcess.ts        runs the server as a background process
│   ├── preload.ts              the one bridge into the page (restart)
│   ├── assemble.mjs            builds the slim app folder release/app/
│   └── electron-builder.yml    installer settings
│
├── scripts/                    build-kanji-font.py (rebuilds the kanji font subset)
│
└── docs/                       guides (you are here); docs/archive has old notes
```

## The API

Every URL starts with `/api`. `server/app.ts` is the index; each feature file
lists its own URLs in its header comment.

| Prefix | File | Does |
| --- | --- | --- |
| `/profile` | `profile/profile.routes.ts` | name, school, timer settings |
| `/courses` | `courses/courses.routes.ts` | courses, Canvas ZIP import |
| `/assignments` | `assignments/assignments.routes.ts` | assignments, paste from Canvas |
| `/quizzes` | `quizzes/quizzes.routes.ts` | quizzes |
| `/calendar` | `calendar/calendar.routes.ts` | exams, `.ics` export |
| `/todos` | `todos/todos.routes.ts` | to-dos |
| `/notebooks`, `/notes` | `notes/notes.routes.ts` | notebooks and notes |
| `/files` | `files/files.routes.ts` | upload, download |
| `/grades` | `grades/grades.routes.ts` | categories, scores, GPA summary |
| `/focus` | `focus/focus.routes.ts` | focus sessions |
| `/flashcards` | `flashcards/flashcards.routes.ts` | decks, cards, reviews |
| `/backup` | `backup/backup.routes.ts` | backup download, restore |

## Conventions

These rules hold everywhere, so once you know them you can predict any file.

**Server**
* One feature = one folder = one `*.routes.ts` file exporting one router.
* Every handler is wrapped in `route(...)` and **returns** its result; it
  never calls `res.json` itself (downloads are the exception).
* Errors are thrown as `new HttpError(status, "friendly message")`.
* Input is always read through a helper: `requireText`, `optionalText`,
  `optionalNumber`, `optionalId`, `requireNumber`, `toFlag`, `toIsoOrNull`.
* Updates use `PATCH` + `pickPatch()`: only fields that were sent change.
* Several inserts that belong together go in `db.transaction(...)`.

**Client**
* A page is `features/<name>/<Name>Page.tsx`; pieces only it uses sit next to it.
* Reading data: a hook from `lib/queries.ts` (`useTodos()` ...).
* Changing data: `api.post/patch/del`, then `refresh(keys.x)`.
* User-facing errors: `toast.error(error.message)`.
* Dates go to the server as ISO strings; helpers in `lib/dates.ts` convert.

**Shared**
* Pure functions only (no database, no React), each with a `.test.ts` beside it.

**Data**
* Single user: every row belongs to the local profile (id 1), so routes do
  not check ownership.
* Booleans are `0 / 1`. Dates are ISO strings. Files are stored as bytes
  inside the database so one backup holds everything.

## Privacy and safety

* The server listens on `127.0.0.1` only.
* `localOnlyGuard` rejects requests with a foreign `Host` header and any
  write without the `X-Student-Hub: 1` header, which other websites cannot add.
* Opened files are served with `Content-Security-Policy: sandbox`, so an
  uploaded file cannot run scripts against the app.
* No analytics, no external fonts, no network calls. The app works with
  Wi-Fi off.

## The look ("Haru" by day, "Yozakura" by night)

| Piece | Where |
| --- | --- |
| Colors for both modes, fonts, all animations | `client/src/index.css` (each section explained) |
| The painted landscape and its time-of-day palettes | `components/art/Landscape.tsx`, `components/art/timeOfDay.ts` |
| Background behind every page | `components/layout/Scenery.tsx` |
| Page kanji marks (今日, 課題, ...) | `kanji` + `reading` on each route in `app/routes.tsx`, drawn by `components/common/PageHeader.tsx` |
| Panels, cards, dialogs (one shared look) | `.surface` / `.surface-raised` in `index.css`; `components/ui/card.tsx`, `dialog.tsx` |
| "Are you sure?" and "Name this..." boxes | `components/common/Dialogs.tsx` (`useDialogs()`); never the browser's `confirm()` / `prompt()` |
| Empty pages, headline numbers | `components/common/EmptyState.tsx`, `components/common/StatStrip.tsx` |
| Desktop title bar (Windows / Mac) | `desktop/main.ts` (`titleBarOptions`), `.drag-region` / `.titlebar-*` in `index.css` |

Design rules the code follows:

- **Decoration stays behind the work.** Scenery is `pointer-events-none` at the back and never sits where content goes. The one detailed painting is the Today landscape (and zen mode).
- **The scene follows the theme.** Night mode always paints the night; day mode follows the clock, with a pale moonlit sky late at night (`sceneFor` in `timeOfDay.ts`).
- **One of everything.** One panel style, one empty state, one stat strip, one dialog. New pages reuse them.
- **Motion is slow and optional.** Petals can be turned off in Settings, and everything stops for "reduce motion".
- **Vermilion (`--shu`) is rare.** Seal, kanji marks, overdue items, exams within three days. Nothing else.
- **Numbers and titles use the Mincho serif**; everything else uses Zen Kaku Gothic.
- **New kanji?** Run `python scripts/build-kanji-font.py <ShipporiMincho-Medium.ttf>` so the font includes them.
