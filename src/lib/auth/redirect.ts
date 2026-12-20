import type { UserRole } from "@/lib/auth/client";

const LOCAL_ORIGIN = "https://pixelmart.invalid";
const ROLE_HOME_PATH: Record<UserRole, string> = {
  buyer: "/dashboard/buyer",
  seller: "/dashboard/seller",
  admin: "/dashboard/admin",
};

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

export function getAuthRedirectForRole(
  next: string | null,
  role: UserRole,
): string {
  const safeNext = getSafeNextPath(next);
  if (safeNext === null) return ROLE_HOME_PATH[role];

  const pathname = new URL(safeNext, LOCAL_ORIGIN).pathname;
  return isRoleAuthorizedForPath(pathname, role)
    ? safeNext
    : ROLE_HOME_PATH[role];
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

function isWithinRoute(pathname: string, route: string): boolean {
  return pathname === route || pathname.startsWith(`${route}/`);
}

export function isRoleAuthorizedForPath(
  pathname: string,
  role: UserRole,
): boolean {
  if (isWithinRoute(pathname, "/dashboard/admin")) return role === "admin";
  if (isWithinRoute(pathname, "/dashboard/seller")) return role === "seller";
  if (isWithinRoute(pathname, "/dashboard/buyer")) {
    return role === "buyer" || role === "seller";
  }
  if (isWithinRoute(pathname, "/profile")) return true;
  if (isWithinRoute(pathname, "/checkout")) {
    return role === "buyer" || role === "seller";
  }
  if (isWithinRoute(pathname, "/orders")) {
    return role === "buyer" || role === "seller";
  }
  if (isWithinRoute(pathname, "/cart")) {
    return role === "buyer" || role === "seller";
  }

  return true;
}
