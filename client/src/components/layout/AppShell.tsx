/**
 * APP SHELL
 * =========
 * The frame around every page: the quiet scenery in the background, sidebar
 * navigation on the left, a top bar with search (Ctrl+K) and the
 * light/dark toggle, and the page itself (which fades in gently).
 *
 * Keyboard
 *   Ctrl/Cmd + K   open search
 *   Alt + 1..9     jump to a page (numbers shown in the sidebar)
 */
import { useTheme } from "@/app/ThemeContext";
import { ROUTES, type AppRoute } from "@/app/routes";
import { Kbd } from "@/components/ui/kbd";
import { useProfile } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { Moon, Plus, Search, Sun } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import CommandPalette from "./CommandPalette";
import QuickAdd from "@/features/capture/QuickAdd";
import SyllabusImport from "@/features/capture/SyllabusImport";
import { openQuickAdd, QUICK_ADD_EVENT, SYLLABUS_EVENT } from "@/features/capture/openCapture";
import Enso from "@/components/art/Enso";
import Hanko from "@/components/art/Hanko";
import Scenery from "./Scenery";

export default function AppShell({ children }: { children: ReactNode }) {
  const [location, navigate] = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [syllabusOpen, setSyllabusOpen] = useState(false);

  useGlobalShortcuts({ onSearch: () => setSearchOpen(true), navigate });
  useEffect(() => {
    const quick = () => setQuickAddOpen(true);
    const syllabus = () => setSyllabusOpen(true);
    window.addEventListener(QUICK_ADD_EVENT, quick);
    window.addEventListener(SYLLABUS_EVENT, syllabus);
    return () => {
      window.removeEventListener(QUICK_ADD_EVENT, quick);
      window.removeEventListener(SYLLABUS_EVENT, syllabus);
    };
  }, []);

  return (
    <div className="relative flex min-h-screen">
      <Scenery />
      <Sidebar location={location} />
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <TopBar onSearch={() => setSearchOpen(true)} />
        <MobileNav location={location} />
        {/* key={location} replays the fade-in each time you change page */}
        <main key={location} className="page-enter mx-auto w-full max-w-[1120px] flex-1 px-4 pb-16 pt-9 sm:px-10">
          {children}
        </main>
      </div>
      <CommandPalette open={searchOpen} onOpenChange={setSearchOpen} />
      <QuickAdd open={quickAddOpen} onOpenChange={setQuickAddOpen} />
      <SyllabusImport open={syllabusOpen} onOpenChange={setSyllabusOpen} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sidebar (desktop)
// ---------------------------------------------------------------------------

function Sidebar({ location }: { location: string }) {
  const { data: profile } = useProfile();
  const sections = groupBySection(ROUTES);

  return (
    <aside className="sticky top-0 z-20 hidden h-screen w-[232px] shrink-0 flex-col border-r border-sidebar-border/60 bg-sidebar/80 backdrop-blur-xl md:flex">
      <Link href="/" className="drag-region titlebar-start flex h-14 shrink-0 items-center gap-3 px-5 pt-1">
        <Enso className="h-[30px] w-[30px] shrink-0" />
        <div className="min-w-0 leading-none">
          <p className="font-serif text-[17px] font-medium tracking-[0.02em]">Student Hub</p>
          {profile?.name && <p className="mt-1 truncate text-[11px] text-muted-foreground">{profile.name}</p>}
        </div>
      </Link>

      <nav className="no-scrollbar flex-1 space-y-5 overflow-y-auto px-3 pb-4 pt-5">
        {sections.map(([section, routes]) => (
          <div key={section}>
            <p className="eyebrow px-3 pb-1.5 text-[9.5px]">{section}</p>
            <div className="space-y-px">
              {routes.map(route => (
                <NavLink key={route.path} route={route} active={isActive(route.path, location)} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="flex shrink-0 items-center gap-3 border-t border-sidebar-border/50 px-5 py-4">
        <Hanko className="h-7 w-7 shrink-0 opacity-90" />
        <p className="text-[11px] leading-snug text-muted-foreground/80">
          Private and offline.
          <br />
          Your data stays here.
        </p>
      </div>
    </aside>
  );
}

function NavLink({ route, active }: { route: AppRoute; active: boolean }) {
  const Icon = route.icon;
  return (
    <Link
      href={route.path}
      aria-current={active ? "page" : undefined}
      className={cn(
        "nav-item group relative flex items-center gap-3 rounded-[10px] px-3 py-[7px] text-[13.5px] transition-colors duration-200",
        active
          ? "nav-active nav-glow text-foreground"
          : "text-sidebar-foreground/80 hover:bg-foreground/[0.035] hover:text-sidebar-foreground"
      )}
    >
      {/* a short vermilion brush mark beside the page you're on */}
      <span
        className={cn(
          "absolute -left-3 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-shu transition-opacity duration-300",
          active ? "opacity-100 shadow-[0_0_10px_hsl(var(--glow))]" : "opacity-0"
        )}
      />
      <Icon className={cn("h-[17px] w-[17px] shrink-0", active ? "icon-glow text-primary" : "opacity-85")} strokeWidth={1.6} />
      <span className={cn("flex-1", active && "font-medium")}>{route.label}</span>
      {route.shortcut && (
        <span className="text-[10px] tabular-nums text-muted-foreground/0 transition-colors duration-300 group-hover:text-muted-foreground/60">
          Alt {route.shortcut}
        </span>
      )}
    </Link>
  );
}

// ---------------------------------------------------------------------------
// Top bar and small-screen navigation
// ---------------------------------------------------------------------------

function TopBar({ onSearch }: { onSearch: () => void }) {
  const { theme, toggleTheme } = useTheme();
  return (
    <header className="drag-region titlebar-end sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-border/50 bg-[hsl(var(--topbar)/0.88)] px-4 backdrop-blur-xl sm:px-8">
      <button
        onClick={onSearch}
        className="group flex h-9 w-full max-w-[420px] items-center gap-2.5 rounded-full border border-border/70 bg-card/60 px-4 text-[13px] text-muted-foreground transition-colors duration-200 hover:border-border hover:bg-card"
      >
        <Search className="h-[15px] w-[15px] opacity-70" />
        <span className="flex-1 text-left">Search notes, assignments, cards...</span>
        <Kbd className="bg-transparent text-[10.5px] text-muted-foreground/80">Ctrl K</Kbd>
      </button>
      <div className="flex-1" />
      <button
        onClick={openQuickAdd}
        title="Quick add (Ctrl+Shift+Space)"
        className="glow-soft flex h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98]"
      >
        <Plus className="h-4 w-4" strokeWidth={2.2} />
        <span className="hidden sm:inline">Quick add</span>
      </button>
      <button
        onClick={toggleTheme}
        aria-label={theme === "dark" ? "Switch to day mode" : "Switch to night mode"}
        title={theme === "dark" ? "Day mode" : "Night mode"}
        className="grid h-9 w-9 place-items-center rounded-full text-muted-foreground transition-colors duration-200 hover:bg-foreground/[0.06] hover:text-foreground"
      >
        {theme === "dark" ? <Sun className="h-[17px] w-[17px]" strokeWidth={1.6} /> : <Moon className="h-[17px] w-[17px]" strokeWidth={1.6} />}
      </button>
    </header>
  );
}

function MobileNav({ location }: { location: string }) {
  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-border/50 bg-background/60 px-2 py-2 backdrop-blur-md md:hidden">
      {ROUTES.map(route => (
        <Link
          key={route.path}
          href={route.path}
          className={cn(
            "whitespace-nowrap rounded-full px-3 py-1 text-sm",
            isActive(route.path, location) ? "bg-accent font-medium" : "text-muted-foreground"
          )}
        >
          {route.label}
        </Link>
      ))}
    </nav>
  );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function isActive(path: string, location: string) {
  return path === "/" ? location === "/" : location.startsWith(path);
}

function groupBySection(routes: AppRoute[]) {
  const groups = new Map<string, AppRoute[]>();
  for (const route of routes) groups.set(route.section, [...(groups.get(route.section) ?? []), route]);
  return [...groups.entries()];
}

function useGlobalShortcuts({ onSearch, navigate }: { onSearch: () => void; navigate: (to: string) => void }) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.code === "Space") {
        event.preventDefault();
        openQuickAdd();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onSearch();
        return;
      }
      if (event.altKey && /^[1-9]$/.test(event.key)) {
        const route = ROUTES.find(r => r.shortcut === event.key);
        if (route) {
          event.preventDefault();
          navigate(route.path);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onSearch, navigate]);
}
