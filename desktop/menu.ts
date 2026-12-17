/**
 * APPLICATION MENU
 * ================
 * Standard menus (so copy/paste and zoom shortcuts work everywhere), plus a
 * Help menu with shortcuts to the data folder and the log file.
 */
import { app, Menu, shell, type MenuItemConstructorOptions } from "electron";

export function buildMenu(paths: { dataDir: string; logFile: string }) {
  const isMac = process.platform === "darwin";

  const template: MenuItemConstructorOptions[] = [
    ...(isMac ? [{ role: "appMenu" as const }] : [{ role: "fileMenu" as const }]),
    { role: "editMenu" },
    {
      label: "View",
      submenu: [
        { role: "reload" },
        { type: "separator" },
        { role: "resetZoom" },
        { role: "zoomIn" },
        { role: "zoomOut" },
        { type: "separator" },
        { role: "togglefullscreen" },
        ...(app.isPackaged ? [] : [{ role: "toggleDevTools" as const }]),
      ],
    },
    { role: "windowMenu" },
    {
      role: "help",
      submenu: [
        { label: "Open My Data Folder", click: () => shell.openPath(paths.dataDir) },
        { label: "Show Server Log", click: () => shell.showItemInFolder(paths.logFile) },
        { type: "separator" },
        { label: `Student Hub ${app.getVersion()}`, enabled: false },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}
