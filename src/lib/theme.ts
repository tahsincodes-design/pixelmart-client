export type Theme = "dark" | "light";

export const THEME_STORAGE_KEY = "pixelmart-theme";
export const DEFAULT_THEME: Theme = "light";

export function isTheme(value: unknown): value is Theme {
  return value === "dark" || value === "light";
}

/**
 * Inline script for <head> that applies the saved or system theme before paint.
 */
export const themeInitScript = `(function(){var t;try{t=window.localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});}catch(e){}if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}document.documentElement.setAttribute("data-theme",t);var m=document.querySelector('meta[name="theme-color"]');if(m){m.content=t==="dark"?"#151B2E":"#8DB9FD";}})();`;
