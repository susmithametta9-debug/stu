/**
 * DESKTOP BRIDGE
 * ==============
 * When Student Hub runs as the desktop app, desktop/preload.ts gives the
 * page a tiny `window.studentHubDesktop` object. In a normal browser it is
 * missing, so always check `isDesktopApp` first.
 */
interface DesktopBridge {
  /** Restart the background server and reload the window. */
  restart: () => Promise<void>;
}

declare global {
  interface Window {
    studentHubDesktop?: DesktopBridge;
  }
}

export const desktop = typeof window !== "undefined" ? window.studentHubDesktop : undefined;
export const isDesktopApp = Boolean(desktop);
