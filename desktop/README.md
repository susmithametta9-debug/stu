# desktop/ — the downloadable app

This folder turns Student Hub into a normal desktop app (Windows, macOS,
Linux) using **Electron**. The app itself doesn't change: the same server
and the same UI run inside it. The desktop shell only:

1. starts the server in the background, storing data in the computer's
   app-data folder,
2. opens a window on it,
3. stops the server cleanly when you quit.

## Files

| File | What it does |
| --- | --- |
| `main.ts` | Entry point. Single-instance lock, window, safe navigation, quit. **Start reading here.** |
| `serverProcess.ts` | Starts/stops/restarts the server as a child process and learns its port. |
| `preload.ts` | The only bridge into the page: `window.studentHubDesktop.restart()`. |
| `windowState.ts` | Remembers window size and position. |
| `menu.ts` | App menu (copy/paste, zoom, "Open My Data Folder", "Show Server Log"). |
| `assemble.mjs` | Builds the slim app folder `release/app/` (bundled server + UI + SQLite driver). |
| `electron-builder.yml` | Installer settings (names, icons, targets). |
| `icons/icon.svg` | The app icon (ensō + blossom). `icon.png` is rendered from it at 1024×1024. |

## Commands

```bash
pnpm desktop          # build and open the desktop app (for trying it out)
pnpm desktop:dist     # build installers for THIS operating system → release/installers/
```

Installers are built per operating system. To get all of them, use the
**Desktop installers** GitHub Action (`.github/workflows/desktop.yml`): run
it by hand from the Actions tab, or push a tag like `v1.0.0` to get a draft
GitHub Release with every installer attached.

| OS | You get |
| --- | --- |
| Windows | `Student Hub Setup 1.0.0.exe` |
| macOS | `Student Hub-1.0.0-arm64.dmg` (Apple Silicon) and `-x64.dmg` (Intel) |
| Linux | `.AppImage` (runs anywhere) and `.deb` (Ubuntu/Debian) |

## Where user data lives

| OS | Folder |
| --- | --- |
| Windows | `%APPDATA%\Student Hub` |
| macOS | `~/Library/Application Support/Student Hub` |
| Linux | `~/.config/Student Hub` |

Uninstalling the app does **not** delete this folder, so reinstalling keeps
everything. Help → Open My Data Folder opens it.

## How the pieces fit

```
Electron main process (shell/main.cjs)
  ├─ child process: server/main.mjs   ← Electron running as Node (ELECTRON_RUN_AS_NODE)
  │     listens on 127.0.0.1:47615 (or the next free port)
  │     sends {type:"ready", port} when listening
  └─ window → http://127.0.0.1:<port>/
        page has NO Node.js access (contextIsolation + sandbox)
        only window.studentHubDesktop.restart() is exposed
```

The port is fixed on purpose: the browser keeps settings like the theme
per address, so a stable port keeps them between launches.

## Code signing (before selling it)

The installers work unsigned, but people will see warnings:

- **Windows** "Windows protected your PC" (SmartScreen). Fix: a code-signing
  certificate. Set `CSC_LINK` / `CSC_KEY_PASSWORD` secrets in the workflow.
- **macOS** "can't be opened because Apple cannot check it". Fix: an Apple
  Developer account ($99/year), then sign and notarize. Set `CSC_LINK`,
  `CSC_KEY_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`
  and remove `CSC_IDENTITY_AUTO_DISCOVERY: "false"` from the workflow.

electron-builder picks these up automatically.

## Upgrading Electron

The SQLite driver (`better-sqlite3`) is native code, compiled separately
for each Electron version. `assemble.mjs` downloads a prebuilt copy, which
the driver's maintainers publish a few weeks after each Electron release.
So upgrade them together:

1. `pnpm add better-sqlite3@latest`
2. Check which Electron versions it has prebuilt drivers for on its GitHub
   releases page (files named `electron-v<ABI>`).
3. `pnpm add -D electron@<that major>` and run `pnpm desktop:dist`.
   If no driver exists, `assemble.mjs` stops with a clear message.
