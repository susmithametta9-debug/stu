/**
 * PRELOAD (the bridge between the window and the desktop shell)
 * ==============================================================
 * The page runs with no Node.js access, for safety. This file exposes
 * exactly one small object to it:
 *
 *   window.studentHubDesktop.platform          "win32" | "darwin" | "linux"
 *   window.studentHubDesktop.restart()         restart the server and reload
 *                                              (used to finish a backup restore)
 *   window.studentHubDesktop.setTheme(theme)   recolor the window's title bar
 *                                              to match light / night mode
 *
 * The page checks for this object to know it is running as a desktop app
 * (see client/src/lib/desktop.ts).
 */
import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("studentHubDesktop", {
  platform: process.platform,
  restart: () => ipcRenderer.invoke("student-hub:restart"),
  setTheme: (theme: "light" | "dark") => ipcRenderer.send("student-hub:theme", theme),
  onQuickAdd: (callback: () => void) => {
    ipcRenderer.on("student-hub:quick-add", () => callback());
  },
});
