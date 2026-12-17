# How to read this code

This is a reading order for learning Student Hub from its source. Each step
names a few files, says what to look for, and builds on the step before.
Every file starts with a comment block that explains what it does, so read
those first.

Plan on about two hours for the whole path. Do it with the app running
(`pnpm dev`), so you can click something and then find the code behind it.

---

## Step 1. The big picture (10 min)

Student Hub is two programs that talk to each other on your computer:

```
  ┌──────────────────────────┐        HTTP (JSON)        ┌──────────────────────────┐
  │  CLIENT  (client/)        │  ───────────────────────▶ │  SERVER  (server/)        │
  │  React screens in the     │   GET /api/todos          │  Express routes           │
  │  browser window           │  ◀─────────────────────── │  + one SQLite file        │
  └──────────────────────────┘        [ {...}, ... ]     └──────────────────────────┘
                     ▲                                               ▲
                     └───────────── shared/ (used by both) ──────────┘
```

* The **client** draws the screens. It never touches the database.
* The **server** owns the data. It answers requests like "give me all to-dos"
  or "mark to-do 7 as done".
* **shared/** holds the logic both sides need: grade math, flashcard scheduling,
  focus statistics and data types.

Read: `README.md`, then this diagram again.

## Step 2. Where the data lives (15 min)

1. `server/database/schema.ts`: the table map at the top lists every table.
   Look at `courses`, `assignments` and `todos`. Each column is one field.
2. `server/database/setup.ts`: the same tables as SQL `CREATE TABLE`
   statements. These run on every start, so a new user gets an empty database.
3. `server/database/connection.ts`: opens the file and decides where it lives.

Try it: answer "where does a to-do's due date get stored, and in what format?"
(Answer: `todos.dueDate`, as an ISO text string like `2026-02-03T23:59:00.000Z`.)

## Step 3. One full request, end to end (25 min)

Follow one click all the way through: **ticking a to-do as done**.

1. **The button.** `client/src/features/todos/TodosPage.tsx`, find `TodoRow`.
   The checkbox calls `update({ isCompleted: true })`.
2. **The API helper.** `client/src/lib/api.ts`. `api.patch` sends
   `PATCH /api/todos/7` with the JSON body `{ "isCompleted": true }`.
3. **The URL table.** `server/app.ts`. `/todos` is handled by `todosRouter`.
4. **The route.** `server/features/todos/todos.routes.ts`, find
   `todosRouter.patch("/:id", ...)`. It reads the id, converts the input, and
   updates the row.
5. **The helpers it uses.** `server/http/routeHelpers.ts`: `route()` sends
   back whatever the handler returns as JSON, and `pickPatch()` copies only
   the fields that were sent.
6. **Back in the browser.** `refresh(keys.todos)` (from `client/src/lib/queries.ts`)
   tells every screen showing to-dos to load them again, so the Today page
   updates too.

Every feature in the app works this exact way. Once this step makes sense,
the rest of the code is variations on it.

## Step 4. The frame around every page (15 min)

1. `client/src/main.tsx`: the entry point (5 lines).
2. `client/src/app/App.tsx`: the providers every page needs, then the page chosen by URL.
3. `client/src/app/routes.tsx`: **the list of pages.** The sidebar, the
   keyboard shortcuts and the search box all read this one list.
4. `client/src/components/layout/AppShell.tsx`: the sidebar and top bar.
5. `client/src/index.css`: the whole look. The "Haru" (spring day) and "Yozakura" (night blossoms) color palettes, fonts, paper grain and the gentle animations all live here, explained section by section. `components/layout/Scenery.tsx` draws the cherry branch and falling petals.
6. `client/src/components/common/`: small shared pieces (page header, empty
   state, stat tile, course tag, course picker).

Try it: change a page's `label` in `routes.tsx` and watch the sidebar change.

## Step 5. Pure logic, with tests (25 min)

These files have no database and no screens, just inputs and outputs. They are
the easiest to understand fully, and each has a test file next to it that shows
example inputs and the answers they should give.

| Logic | Tests |
| --- | --- |
| `shared/grades.ts`: weighted grades, drop-lowest, "what do I need?", GPA | `shared/grades.test.ts` |
| `shared/spacedRepetition.ts`: when a flashcard comes back | `shared/spacedRepetition.test.ts` |
| `shared/focusStats.ts`: today, week, streak | `shared/focusStats.test.ts` |
| `server/features/calendar/icsBuilder.ts`: calendar export file | `icsBuilder.test.ts` |
| `server/features/courses/canvas/canvasExportParser.ts`: reading Canvas exports | `canvasExportParser.test.ts` |

Try it: run `pnpm test`, then change a number in `LETTER_SCALE` in
`shared/grades.ts` and watch a test fail. Change it back.

## Step 6. Pick a feature and read it top to bottom (30 min)

Every feature has the same two halves:

```
server/features/<name>/<name>.routes.ts      the API: what URLs exist and what they do
client/src/features/<name>/<Name>Page.tsx    the screen
```

Good ones to read, from simplest to richest:

1. **To-dos**: plain create / list / update / delete.
2. **Focus timer**: a custom React hook (`useFocusTimer.ts`) that runs a clock.
3. **Flashcards**: three views in one page, plus keyboard shortcuts in `ReviewSession.tsx`.
4. **Grades**: the most logic, built on `shared/grades.ts`.
5. **Courses → Canvas import**: reading a ZIP file and saving it all in one database transaction.

## Step 7. Safety and privacy (10 min)

* `server/http/localOnlyGuard.ts`: why other websites in your browser can't
  read or change your Student Hub data.
* `server/main.ts`: the server only listens on `127.0.0.1`, so other computers
  on the network can't reach it.
* `server/features/backup/backup.routes.ts`: how backup and restore work with a
  single database file.

---

## Words you'll see

| Word | Meaning here |
| --- | --- |
| **route** | A URL the server answers, e.g. `GET /api/todos`. |
| **router** | A group of routes for one feature, e.g. `todosRouter`. |
| **API** | All the routes together: the "menu" of things the client can ask the server. |
| **schema** | The definition of the database tables and their columns. |
| **Drizzle** | The library that turns `db.select().from(todos)` into SQL. |
| **React Query** | The library that loads data for screens and caches it (`useQuery`). |
| **hook** | A React function starting with `use` that a component calls, e.g. `useTodos()`. |
| **component** | A function that returns part of the screen, e.g. `TodoRow`. |
| **ISO date** | The text date format used everywhere: `2026-02-03T23:59:00.000Z`. |
| **pure function** | Same input, same output, no side effects. Easy to test. |
