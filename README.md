# Student Hub

A private, offline study app for college students. Everything runs on your own
computer: no account, no subscription, no cloud, no tracking.

## What it does

| Page | What you get |
| --- | --- |
| **Today** | Your command center: what's due this week, what's overdue, exam countdowns, a 14-day workload chart, flashcards due, focus time and GPA at a glance. |
| **Assignments** | Every deadline from every course, grouped into Overdue / This week / Next week / Later. Paste a Canvas assignments page to add them all at once. |
| **Calendar** | A month view of deadlines and exams, colored by course. Export everything to Google, Apple or Outlook Calendar (.ics). |
| **To-dos** | Personal tasks with priority, due date and course. |
| **Notes** | Notebooks with rich-text notes that save as you type. Lines written as `term :: definition` turn into flashcards with one click. |
| **Flashcards** | Spaced repetition (like Anki): each card comes back right before you'd forget it. Paste many cards at once. |
| **Focus timer** | Pomodoro-style focus blocks with breaks, a daily goal, streaks and time spent per course. |
| **Grades & GPA** | Weighted categories from your syllabus, "drop lowest" rules, what-if scores, the exact score you need on the final for each letter grade, and a credit-weighted GPA. |
| **Courses** | Import a whole course from a Canvas export ZIP (assignments, quizzes, files) or add one by hand. |
| **Files** | Syllabi, slides and PDFs, stored inside your Student Hub data. |
| **Settings** | Profile, timer lengths, one-click backup and restore. |

Press **Ctrl+K** anywhere to search everything. **Alt+1..9** jumps between pages.

## Run it

You need [Node.js 20+](https://nodejs.org) and [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm dev        # http://localhost:3000, reloads as you edit
```

| Command | What it does |
| --- | --- |
| `pnpm dev` | Run in development mode with hot reload. |
| `pnpm build` | Build the UI and the server into `dist/`. |
| `pnpm start` | Run the built app. |
| `pnpm check` | Type-check everything. |
| `pnpm test` | Run the unit tests. |
| `pnpm desktop` | Open it as a desktop app. |
| `pnpm desktop:dist` | Build installers for this OS into `release/installers/`. |

Your data is one file: `data/student-hub.db` in development, or the folder in
`STUDENT_HUB_DATA_DIR` when that variable is set (the desktop app sets it to
the system's app-data folder).

## The desktop app

Student Hub ships as a normal downloadable app: a Windows `.exe` installer,
a macOS `.dmg`, and a Linux `.AppImage`/`.deb`. The **Desktop installers**
GitHub Action builds all of them; push a tag like `v1.0.0` and they're
attached to a draft release. See [desktop/README.md](desktop/README.md).

## Find your way around the code

```
client/   the screens (React)
server/   the local API and database (Express + SQLite)
shared/   logic both sides use: grade math, flashcard scheduling, focus stats
docs/     guides, starting with docs/HOW_TO_READ_THIS_CODE.md
```

**New to the code? Start with [docs/HOW_TO_READ_THIS_CODE.md](docs/HOW_TO_READ_THIS_CODE.md).**
It walks you through the app in a sensible order. After that,
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) is the reference, and
[docs/ADDING_A_FEATURE.md](docs/ADDING_A_FEATURE.md) shows how to add your own.
