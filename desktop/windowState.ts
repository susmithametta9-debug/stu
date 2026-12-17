/**
 * WINDOW STATE
 * ============
 * Remembers the window's size, position and maximized state between
 * launches, in window-state.json inside the app-data folder.
 */
import { screen, type BrowserWindow, type Rectangle } from "electron";
import fs from "node:fs";

interface SavedState {
  bounds: Rectangle;
  maximized: boolean;
}

const DEFAULT_BOUNDS = { width: 1320, height: 860 };

export function loadWindowState(file: string): { bounds: Partial<Rectangle>; maximized: boolean } {
  try {
    const saved = JSON.parse(fs.readFileSync(file, "utf-8")) as SavedState;
    // Only reuse the position if it is still on a connected screen.
    const visible = screen.getAllDisplays().some(display => overlaps(display.workArea, saved.bounds));
    return {
      bounds: visible ? saved.bounds : { width: saved.bounds.width, height: saved.bounds.height },
      maximized: saved.maximized,
    };
  } catch {
    return { bounds: DEFAULT_BOUNDS, maximized: false };
  }
}

export function rememberWindowState(window: BrowserWindow, file: string) {
  const save = () => {
    if (window.isDestroyed() || window.isMinimized()) return;
    const state: SavedState = { bounds: window.getNormalBounds(), maximized: window.isMaximized() };
    try {
      fs.writeFileSync(file, JSON.stringify(state));
    } catch {
      /* not worth bothering the user about */
    }
  };
  window.on("close", save);
}

function overlaps(a: Rectangle, b: Rectangle) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}
