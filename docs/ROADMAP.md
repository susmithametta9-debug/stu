# Roadmap

## Next: ship it as a desktop app

The app is already built the way a desktop app needs to be: one local server,
one data file, no network. What's left:

1. **Desktop shell.** Wrap it in Electron. The shell starts `dist/main.js` with
   `STUDENT_HUB_DATA_DIR` set to the OS app-data folder, waits for its
   `{ type: "ready", port }` message (already sent by `server/main.ts`), and
   opens a window at that port. `better-sqlite3` is a native module, so it must
   be rebuilt for Electron (`electron-builder` does this).
2. **Installers.** `electron-builder` makes `.exe` (Windows), `.dmg` (macOS)
   and `.AppImage` (Linux). Publish them on GitHub Releases and link them from
   the website.
3. **Updates.** `electron-updater` checks GitHub Releases on launch.
4. **Code signing.** Without it, Windows SmartScreen and macOS Gatekeeper warn
   people. An Apple Developer account and a Windows signing certificate remove
   the warnings.
5. **Restart after restore.** The shell can relaunch the app automatically
   after a backup restore instead of asking the user to.

## Feature ideas

* Class schedule (weekly timetable) with "next class in 20 minutes".
* Recurring to-dos (every Monday: weekly reading quiz).
* Desktop notifications for deadlines tomorrow (the shell can show these even
  when the window is closed).
* Import flashcards from Anki / Quizlet exports.
* Study plan generator: spread review sessions for an exam across the days
  before it, using the workload chart to avoid crunch days.
* Printable / PDF export of notes and grade reports.
