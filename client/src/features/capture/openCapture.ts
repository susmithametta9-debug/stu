/**
 * Open quick add or syllabus import from anywhere (a page button, the command
 * palette, the desktop's global shortcut). AppShell listens for these events.
 */
import { desktop } from "@/lib/desktop";

export const QUICK_ADD_EVENT = "student-hub:quick-add";
export const SYLLABUS_EVENT = "student-hub:syllabus-import";

export const openQuickAdd = () => window.dispatchEvent(new Event(QUICK_ADD_EVENT));

// The desktop app's system-wide shortcut lands here.
desktop?.onQuickAdd?.(openQuickAdd);
export const openSyllabusImport = () => window.dispatchEvent(new Event(SYLLABUS_EVENT));
