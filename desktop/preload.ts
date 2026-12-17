/**
 * PRELOAD (the bridge between the window and the desktop shell)
 * ==============================================================
 * The page runs with no Node.js access, for safety. This file exposes
 * exactly one small object to it:
 *
 *   window.studentHubDesktop.restart()   restart the server and reload
 *                                        (used to finish a backup restore)
 *
 * The page checks for this object to know it is running as a desktop app
 * (see client/src/lib/desktop.ts).
 */
import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("studentHubDesktop", {
  restart: () => ipcRenderer.invoke("student-hub:restart"),
});
