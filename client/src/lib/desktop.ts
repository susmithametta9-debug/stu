/**
 * DESKTOP BRIDGE
 * ==============
 * When Student Hub runs as the desktop app, desktop/preload.ts gives the
 * page a tiny `window.studentHubDesktop` object. In a normal browser it is
 * missing, so always check `isDesktopApp` first.
 */
interface DesktopBridge {
  /** The computer's operating system, e.g. "win32" for Windows. */
  platform: string;
  /** Restart the background server and reload the window. */
  restart: () => Promise<void>;
  /** Recolor the window's title bar buttons to match the theme. */
  setTheme?: (theme: "light" | "dark") => void;
  /** Called when the global quick-add shortcut is pressed (even from another app). */
  onQuickAdd?: (callback: () => void) => void;
}

declare global {
  interface Window {
    studentHubDesktop?: DesktopBridge;
  }
}

export const desktop = typeof window !== "undefined" ? window.studentHubDesktop : undefined;
export const isDesktopApp = Boolean(desktop);

// Lets CSS adapt to the window frame, e.g. leave room for the Windows
// minimize/maximize/close buttons: html[data-platform="win32"] ...
if (desktop && typeof document !== "undefined") {
  document.documentElement.dataset.platform = desktop.platform;
}
