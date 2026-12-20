"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  DEFAULT_THEME,
  isTheme,
  THEME_STORAGE_KEY,
  type Theme,
} from "@/lib/theme";

const THEME_CHANGE_EVENT = "pixelmart:theme-change";

type ThemeContextValue = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredTheme(): Theme | null {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(stored) ? stored : null;
  } catch {
    return null;
  }
}

function getSystemTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function getSnapshot(): Theme {
  const stored = readStoredTheme();
  if (stored) return stored;

  const attribute = document.documentElement.getAttribute("data-theme");
  return isTheme(attribute) ? attribute : getSystemTheme();
}

function getServerSnapshot(): Theme {
  return DEFAULT_THEME;
}

function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const themeColor = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]',
  );
  if (themeColor !== null) {
    themeColor.content = theme === "dark" ? "#151B2E" : "#8DB9FD";
  }
}

function subscribe(onStoreChange: () => void): () => void {
  const handleLocalChange = () => onStoreChange();
  const handleStorage = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY) return;

    const nextTheme: Theme = isTheme(event.newValue)
      ? event.newValue
      : getSystemTheme();
    applyTheme(nextTheme);
    onStoreChange();
  };
  const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
  const handleSystemChange = () => {
    if (readStoredTheme() !== null) return;
    applyTheme(getSystemTheme());
    onStoreChange();
  };

  window.addEventListener(THEME_CHANGE_EVENT, handleLocalChange);
  window.addEventListener("storage", handleStorage);
  mediaQuery.addEventListener("change", handleSystemChange);

  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, handleLocalChange);
    window.removeEventListener("storage", handleStorage);
    mediaQuery.removeEventListener("change", handleSystemChange);
  };
}

let transitionTimeout: number | undefined;

function commitTheme(theme: Theme) {
  const root = document.documentElement;
  if (
    root.getAttribute("data-theme") !== theme &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    root.setAttribute("data-theme-transition", "");
    if (transitionTimeout !== undefined) {
      window.clearTimeout(transitionTimeout);
    }
    transitionTimeout = window.setTimeout(() => {
      root.removeAttribute("data-theme-transition");
      transitionTimeout = undefined;
    }, 260);
  }
  applyTheme(theme);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage can be unavailable (private mode); the DOM attribute still applies.
  }
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

type ThemeProviderProps = {
  children: ReactNode;
};

export function ThemeProvider({ children }: ThemeProviderProps) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setTheme = useCallback((nextTheme: Theme) => {
    commitTheme(nextTheme);
  }, []);

  const toggleTheme = useCallback(() => {
    commitTheme(getSnapshot() === "dark" ? "light" : "dark");
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }

  return context;
}
