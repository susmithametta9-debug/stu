/**
 * PAGES
 * =====
 * Every page of the app, in sidebar order, grouped into sections.
 * To add a page: build it in features/<name>/, then add one line here.
 */
import AssignmentsPage from "@/features/assignments/AssignmentsPage";
import CalendarPage from "@/features/calendar/CalendarPage";
import CoursesPage from "@/features/courses/CoursesPage";
import FilesPage from "@/features/files/FilesPage";
import FlashcardsPage from "@/features/flashcards/FlashcardsPage";
import FocusPage from "@/features/focus/FocusPage";
import GradesPage from "@/features/grades/GradesPage";
import NotesPage from "@/features/notes/NotesPage";
import SettingsPage from "@/features/settings/SettingsPage";
import TodayPage from "@/features/today/TodayPage";
import TodosPage from "@/features/todos/TodosPage";
import {
  BookOpen,
  CalendarDays,
  CheckSquare,
  ClipboardList,
  FolderOpen,
  GraduationCap,
  Layers,
  type LucideIcon,
  NotebookPen,
  Settings,
  Sun,
  Timer,
} from "lucide-react";
import type { ComponentType } from "react";

export interface AppRoute {
  path: string;
  label: string;
  icon: LucideIcon;
  section: "Overview" | "Plan" | "Study" | "Track" | "Library" | "App";
  page: ComponentType;
  shortcut?: string; // number key shown in the sidebar (Alt+N)
  /** The page's Japanese name, shown as a small mark above its title. */
  kanji: string;
  /** How to read the kanji, in romaji. */
  reading: string;
}

export const ROUTES: AppRoute[] = [
  { path: "/", label: "Today", icon: Sun, section: "Overview", page: TodayPage, shortcut: "1", kanji: "今日", reading: "kyō" },
  { path: "/assignments", label: "Assignments", icon: ClipboardList, section: "Plan", page: AssignmentsPage, shortcut: "2", kanji: "課題", reading: "kadai" },
  { path: "/calendar", label: "Calendar", icon: CalendarDays, section: "Plan", page: CalendarPage, shortcut: "3", kanji: "暦", reading: "koyomi" },
  { path: "/todos", label: "To-dos", icon: CheckSquare, section: "Plan", page: TodosPage, shortcut: "4", kanji: "用事", reading: "yōji" },
  { path: "/notes", label: "Notes", icon: NotebookPen, section: "Study", page: NotesPage, shortcut: "5", kanji: "覚書", reading: "oboegaki" },
  { path: "/flashcards", label: "Flashcards", icon: Layers, section: "Study", page: FlashcardsPage, shortcut: "6", kanji: "単語帳", reading: "tangochō" },
  { path: "/focus", label: "Focus timer", icon: Timer, section: "Study", page: FocusPage, shortcut: "7", kanji: "集中", reading: "shūchū" },
  { path: "/grades", label: "Grades & GPA", icon: GraduationCap, section: "Track", page: GradesPage, shortcut: "8", kanji: "成績", reading: "seiseki" },
  { path: "/courses", label: "Courses", icon: BookOpen, section: "Library", page: CoursesPage, shortcut: "9", kanji: "講義", reading: "kōgi" },
  { path: "/files", label: "Files", icon: FolderOpen, section: "Library", page: FilesPage, kanji: "書類", reading: "shorui" },
  { path: "/settings", label: "Settings & backup", icon: Settings, section: "App", page: SettingsPage, kanji: "設定", reading: "settei" },
];
