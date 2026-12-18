# Roadmap

Student Hub should answer one question every time it opens:
**"What should I do right now, and am I going to be okay?"**

Other apps own one piece (notes, cards, tasks, focus, timetable). Student Hub
holds all of them, so it can connect them into one loop:

> Capture → Plan → Start → Learn → See where you stand → repeat

**Rule for every feature:** it must feed that loop. No accounts, no cloud
backend, no chat, no social feed, no paid AI. Everything is local arithmetic,
so it runs offline and costs nothing to operate.

## Phase 1: Set up in 5 minutes (capture)
- [x] Shared date/text parser (`shared/textDates.ts`), unit tested
- [x] Quick add in plain English: "calc hw 5 due fri 11:59pm" → course, kind, title, date
- [x] Syllabus import: paste a syllabus, review the dates found, add them all at once
- [x] Global shortcut (Ctrl/Cmd+Shift+Space) opens quick add from anywhere
- [ ] Syllabus from PDF / .docx files (pdf.js, mammoth)
- [ ] .ics import (Blackboard, Moodle, D2L, Google Classroom, Outlook)
- [ ] Course grade weights in course setup (feeds phase 3)
- [ ] Import flashcards from Anki / Quizlet exports

## Phase 2: The brain (plan + start)
- Effort estimate per assignment; templates by type (essay, lab report,
  problem set, presentation) that split work into steps with estimates
- Weekly class timetable (lectures, labs, office hours), "next class in 20 min"
- Recurring to-dos (every Monday: reading quiz)
- Auto-planned day: fit steps into free time, reshuffle when a block is missed,
  warn early ("at this pace the lab report won't be done by Thursday")
- "Start" button: opens the step's note, starts a 10-minute timer, hides the rest

## Phase 3: Where you stand
- Grade what-ifs ("you need 78% on the final for a B+") and alerts
- **Grade impact per hour**: rank work by weight × room to improve ÷ hours
- Exam readiness meter from real flashcard recall; exam mode with a review
  plan (avoiding crunch days) and practice tests built from your own cards

## Phase 4: The rhythm
- Morning: the 3 things that matter today
- Evening: 2-minute shutdown, ends with "You're on track" or "tomorrow, do X first"
- Sunday weekly review
- Desktop notifications for deadlines (the shell can show them with the window closed)
- Personal insights: estimate accuracy, best focus hours, starting early vs scores

## Phase 5: Growth without servers
- Semester recap card (shareable image)
- Share decks and note packs as files; friends import, no accounts
- Optional sync by choosing a OneDrive/Dropbox folder as the data folder
- Printable / PDF export of notes and grade reports

## Shipping
- Desktop shell, installers and Windows-from-Linux builds are done (`desktop/`).
- Still to do: auto-updates (`electron-updater` + GitHub Releases), code
  signing (Windows certificate, Apple Developer account), an app icon.

## Business
- Free: notes, tasks, calendar. Pro (~$19 one-time): planner, grade impact,
  readiness, insights, recap.
- Validate with 10 students for 2 weeks: do they open it daily, do the Sunday
  review, and trust "what to do next"?
