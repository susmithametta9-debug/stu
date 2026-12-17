/**
 * THEME & AMBIENCE
 * ================
 * Two preferences, remembered on this computer:
 *   theme    "light" (Haru, spring day) or "dark" (Yozakura, night blossoms)
 *   petals   whether cherry petals drift across the background
 *
 *   const { theme, toggleTheme, petals, setPetals } = useTheme();
 */
import { desktop } from "@/lib/desktop";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type Theme = "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  petals: boolean;
  setPetals: (on: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function readStored<T extends string>(key: string, fallback: T): T {
  try {
    return (localStorage.getItem(key) as T) || fallback;
  } catch {
    return fallback;
  }
}

function store(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage unavailable; the choice just won't be remembered */
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => readStored<Theme>("theme", "light"));
  const [petals, setPetals] = useState(() => readStored("petals", "on") === "on");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    desktop?.setTheme?.(theme); // the desktop app's title bar follows along
    store("theme", theme);
  }, [theme]);

  useEffect(() => store("petals", petals ? "on" : "off"), [petals]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme: () => setTheme(t => (t === "light" ? "dark" : "light")),
        petals,
        setPetals,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
}
