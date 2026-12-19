export type Theme = "dark" | "light";

export const THEME_STORAGE_KEY = "pixelmart-theme";
export const DEFAULT_THEME: Theme = "dark";

export function isTheme(value: unknown): value is Theme {
  return value === "dark" || value === "light";
}

/**
 * Inline script for <head> that applies the saved theme before first paint.
 * Dark is the default and is already present on <html data-theme="dark">.
 */
export const themeInitScript = `(function(){try{var t=window.localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t==="light"||t==="dark"){document.documentElement.setAttribute("data-theme",t);}}catch(e){}})();`;
