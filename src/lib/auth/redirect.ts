const LOCAL_ORIGIN = "https://pixelmart.invalid";

export function getSafeNextPath(next: string | null): string | null {
  if (next === null || !next.startsWith("/") || next.startsWith("//")) {
    return null;
  }

  try {
    const target = new URL(next, LOCAL_ORIGIN);
    if (target.origin !== LOCAL_ORIGIN) return null;
    if (target.pathname === "/login" || target.pathname === "/register") {
      return null;
    }
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return null;
  }
}

export function getAuthRedirect(next: string | null): string {
  return getSafeNextPath(next) ?? "/";
}

export function getLoginHref(next: string | null): string {
  return getAuthLinkHref("/login", next);
}

export function getRegisterHref(next: string | null): string {
  return getAuthLinkHref("/register", next);
}

function getAuthLinkHref(path: "/login" | "/register", next: string | null): string {
  const safeNext = getSafeNextPath(next);
  return safeNext === null
    ? path
    : `${path}?next=${encodeURIComponent(safeNext)}`;
}
