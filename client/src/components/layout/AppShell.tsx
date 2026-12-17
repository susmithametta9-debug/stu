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
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { useProfile } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { Moon, Search, Sun } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import CommandPalette from "./CommandPalette";
import Enso from "@/components/art/Enso";
import Hanko from "@/components/art/Hanko";
import Scenery from "./Scenery";

export default function AppShell({ children }: { children: ReactNode }) {
  const [location, navigate] = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);

  useGlobalShortcuts({ onSearch: () => setSearchOpen(true), navigate });

  return (
    <div className="relative flex min-h-screen">
      <Scenery />
      <Sidebar location={location} />
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <TopBar onSearch={() => setSearchOpen(true)} />
        <MobileNav location={location} />
        {/* key={location} replays the fade-in each time you change page */}
        <main key={location} className="page-enter mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-10">
          {children}
        </main>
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
    <aside className="sticky top-0 z-10 hidden h-screen w-60 shrink-0 flex-col border-r border-sidebar-border/50 bg-sidebar/70 backdrop-blur-xl md:flex">
      <div className="flex items-center gap-3 px-5 py-6">
        <Enso className="h-9 w-9" />
        <div className="leading-tight">
          <p className="font-serif text-lg tracking-wide">Student Hub</p>
          <p className="text-xs text-muted-foreground">{profile?.name ?? "Student"}</p>
        </div>
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-6 pt-1">
        {sections.map(([section, routes]) => (
          <div key={section}>
            <p className="px-2.5 pb-1.5 text-[10px] font-medium uppercase tracking-[0.24em] text-muted-foreground/70">
              {section}
            </p>
            {routes.map(route => (
              <NavLink key={route.path} route={route} active={isActive(route.path, location)} />
            ))}
          </div>
        ))}
      </nav>
      <div className="flex items-center gap-3 px-5 pb-5">
        <Hanko className="h-8 w-8 shrink-0 opacity-90" />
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
      className={cn(
        "group flex items-center gap-2.5 rounded-xl px-2.5 py-[7px] text-[13.5px] transition-all duration-300",
        active
          ? "bg-card font-medium text-foreground shadow-[0_1px_2px_hsl(var(--foreground)/0.05),0_4px_14px_-8px_hsl(var(--foreground)/0.18)] ring-1 ring-border/70"
          : "text-sidebar-foreground/70 hover:bg-card/50 hover:text-sidebar-foreground"
      )}
    >
      <Icon className={cn("h-4 w-4", active ? "text-primary" : "opacity-70")} strokeWidth={1.75} />
      <span className="flex-1">{route.label}</span>
      {active ? (
        <span className="h-1.5 w-1.5 rounded-full bg-shu/80" />
      ) : (
        route.shortcut && (
          <span className="text-[10px] text-muted-foreground/0 transition-colors group-hover:text-muted-foreground/70">
            Alt {route.shortcut}
          </span>
        )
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
    <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border/50 bg-background/60 px-4 py-3 backdrop-blur-md sm:px-10">
      <button
        onClick={onSearch}
        className="flex w-full max-w-md items-center gap-2 rounded-full border border-border/70 bg-card/70 px-4 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-card"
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
