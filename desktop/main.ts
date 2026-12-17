/**
 * DESKTOP APP ENTRY (Electron main process)
 * ==========================================
 * What happens when someone double-clicks Student Hub:
 *
 *   1. Make sure only one copy runs (a second launch focuses the first).
 *   2. Start the server in the background (serverProcess.ts), pointing it
 *      at this computer's app-data folder:
 *        Windows  %APPDATA%\Student Hub
 *        macOS    ~/Library/Application Support/Student Hub
 *        Linux    ~/.config/Student Hub
 *   3. Open a window on http://127.0.0.1:<port>/ (the same UI as the browser).
 *   4. On quit, stop the server cleanly so the database is closed properly.
 *
 * Safety: the page has no Node.js access (contextIsolation + sandbox), links
 * to other websites open in the normal browser, and the window can't be
 * navigated away from the app.
 */
import { app, BrowserWindow, dialog, ipcMain, nativeTheme, shell } from "electron";
import path from "node:path";
import { buildMenu } from "./menu";
import { ServerProcess } from "./serverProcess";
import { loadWindowState, rememberWindowState } from "./windowState";

// Paths -------------------------------------------------------------------
// shell/main.cjs and server/main.mjs sit side by side inside the app.
const APP_ROOT = path.resolve(__dirname, "..");
const DATA_DIR = app.getPath("userData");
const PATHS = {
  serverEntry: path.join(APP_ROOT, "server", "main.mjs"),
  preload: path.join(__dirname, "preload.cjs"),
  dataDir: DATA_DIR,
  logFile: path.join(DATA_DIR, "logs", "server.log"),
  windowState: path.join(DATA_DIR, "window-state.json"),
};

// Washi paper / night sky, so the window never flashes white or black.
const BACKGROUND = { light: "#f8f5ef", dark: "#0f1219" };

const server = new ServerProcess({ entry: PATHS.serverEntry, dataDir: PATHS.dataDir, logFile: PATHS.logFile });
let mainWindow: BrowserWindow | null = null;
let appUrl = "";

// 1. One copy only --------------------------------------------------------
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });
  app.whenReady().then(launch);
}

async function launch() {
  buildMenu(PATHS);
  ipcMain.handle("student-hub:restart", restartServer);

  server.onUnexpectedExit = code => {
    dialog.showErrorBox(
      "Student Hub stopped",
      `The background server stopped unexpectedly (code ${code}). Your data is safe.\n\n` +
        `Please restart Student Hub. Details are in:\n${PATHS.logFile}`
    );
  };

  try {
    // 2. Start the server
    const port = await server.start();
    appUrl = `http://127.0.0.1:${port}/`;
    // 3. Open the window
    createWindow();
  } catch (error) {
    dialog.showErrorBox(
      "Student Hub couldn't start",
      `${(error as Error).message}\n\nDetails are in:\n${PATHS.logFile}`
    );
    app.quit();
  }
}

function createWindow() {
  const state = loadWindowState(PATHS.windowState);
  mainWindow = new BrowserWindow({
    ...state.bounds,
    minWidth: 900,
    minHeight: 600,
    show: false,
    title: "Student Hub",
    backgroundColor: nativeTheme.shouldUseDarkColors ? BACKGROUND.dark : BACKGROUND.light,
    autoHideMenuBar: process.platform !== "darwin",
    webPreferences: {
      preload: PATHS.preload,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: true,
    },
  });
  if (state.maximized) mainWindow.maximize();
  rememberWindowState(mainWindow, PATHS.windowState);

  mainWindow.once("ready-to-show", () => mainWindow?.show());
  mainWindow.on("closed", () => (mainWindow = null));
  keepNavigationInsideTheApp(mainWindow);
  mainWindow.loadURL(appUrl);
}

/**
 * Links to other sites open in the user's browser. Links inside the app
 * (like opening an uploaded PDF) open in a new app window.
 */
function keepNavigationInsideTheApp(window: BrowserWindow) {
  const isAppUrl = (url: string) => url.startsWith(appUrl);

  window.webContents.setWindowOpenHandler(({ url }) => {
    if (isAppUrl(url)) {
      return { action: "allow", overrideBrowserWindowOptions: { autoHideMenuBar: true } };
    }
    if (/^https?:|^mailto:/.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });

  window.webContents.on("will-navigate", (event, url) => {
    if (isAppUrl(url)) return;
    event.preventDefault();
    if (/^https?:|^mailto:/.test(url)) shell.openExternal(url);
  });
}

/** Used after a backup restore: a fresh server opens the restored database. */
async function restartServer() {
  const port = await server.restart();
  appUrl = `http://127.0.0.1:${port}/`;
  mainWindow?.loadURL(appUrl);
}

// 4. Quit cleanly ------------------------------------------------------------
let quitting = false;
app.on("before-quit", event => {
  if (quitting) return;
  event.preventDefault();
  quitting = true;
  server.stop().finally(() => app.quit());
});

app.on("window-all-closed", () => {
  // macOS apps stay open in the dock until you quit them.
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (!mainWindow && appUrl) createWindow();
});
