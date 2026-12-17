/**
 * APP SHELL
 * =========
 * The frame around every page: sidebar navigation on the left, a top bar
 * with search (Ctrl+K) and the light/dark toggle, and the page itself.
 *
 * Keyboard
 *   Ctrl/Cmd + K   open search
 *   Alt + 1..9     jump to a page (numbers shown in the sidebar)
 */
import { useTheme } from "@/app/ThemeContext";
import { ROUTES, type AppRoute } from "@/app/routes";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { useProfile } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { GraduationCap, Moon, Search, Sun } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import CommandPalette from "./CommandPalette";

export default function AppShell({ children }: { children: ReactNode }) {
  const [location, navigate] = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);

  useGlobalShortcuts({ onSearch: () => setSearchOpen(true), navigate });

  return (
    <div className="flex min-h-screen">
      <Sidebar location={location} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onSearch={() => setSearchOpen(true)} />
        <MobileNav location={location} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8">{children}</main>
      </div>
      <CommandPalette open={searchOpen} onOpenChange={setSearchOpen} />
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
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-sidebar md:flex">
      <div className="flex items-center gap-2 px-5 py-5">
        <GraduationCap className="h-6 w-6 text-primary" />
        <div className="leading-tight">
          <p className="font-semibold">Student Hub</p>
          <p className="text-xs text-muted-foreground">{profile?.name ?? "Student"}</p>
        </div>
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-6">
        {sections.map(([section, routes]) => (
          <div key={section}>
            <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {section}
            </p>
            {routes.map(route => (
              <NavLink key={route.path} route={route} active={isActive(route.path, location)} />
            ))}
          </div>
        ))}
      </nav>
      <p className="px-5 pb-4 text-[11px] text-muted-foreground">Your data stays on this computer.</p>
    </aside>
  );
}

function NavLink({ route, active }: { route: AppRoute; active: boolean }) {
  const Icon = route.icon;
  return (
    <Link
      href={route.path}
      className={cn(
        "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors",
        active
          ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
          : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60"
      )}
    >
      <Icon className="h-4 w-4" />
      <span className="flex-1">{route.label}</span>
      {route.shortcut && <span className="text-[10px] text-muted-foreground">Alt {route.shortcut}</span>}
    </Link>
  );
}

// ---------------------------------------------------------------------------
// Top bar and small-screen navigation
// ---------------------------------------------------------------------------

function TopBar({ onSearch }: { onSearch: () => void }) {
  const { theme, toggleTheme } = useTheme();
  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 border-b bg-background/85 px-4 py-2.5 backdrop-blur sm:px-8">
      <button
        onClick={onSearch}
        className="flex w-full max-w-md items-center gap-2 rounded-md border bg-card px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted"
      >
        <Search className="h-4 w-4" />
        <span className="flex-1 text-left">Search everything...</span>
        <Kbd>Ctrl K</Kbd>
      </button>
      <div className="flex-1" />
      <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle dark mode">
        {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </Button>
    </header>
  );
}

function MobileNav({ location }: { location: string }) {
  return (
    <nav className="flex gap-1 overflow-x-auto border-b px-2 py-2 md:hidden">
      {ROUTES.map(route => (
        <Link
          key={route.path}
          href={route.path}
          className={cn(
            "whitespace-nowrap rounded-md px-2.5 py-1 text-sm",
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
