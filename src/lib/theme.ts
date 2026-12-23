export type Theme = "dark" | "light";

export const THEME_STORAGE_KEY = "pixelmart-theme-v2";
export const DEFAULT_THEME: Theme = "dark";

export function isTheme(value: unknown): value is Theme {
  return value === "dark" || value === "light";
}

/**
 * Inline script for <head> that applies the saved or system theme before paint.
 */
export const themeInitScript = `(function(){var t;try{t=window.localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});}catch(e){}if(t!=="light"&&t!=="dark"){t="dark";}document.documentElement.setAttribute("data-theme",t);var m=document.querySelector('meta[name="theme-color"]');if(m){m.content=t==="dark"?"#163021":"#F8F5F0";}})();`;
