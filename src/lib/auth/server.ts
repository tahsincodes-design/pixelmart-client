import "server-only";

import { headers } from "next/headers";
import type { UserRole } from "@/lib/auth/client";
import { isRecord } from "@/lib/api/errors";

export type ProtectedRouteAccess =
  | { status: "authenticated"; role: UserRole; authorized: boolean }
  | { status: "unauthenticated" }
  | { status: "expired" }
  | { status: "blocked" }
  | { status: "unavailable" };

function isUserRole(value: unknown): value is UserRole {
  return value === "buyer" || value === "seller" || value === "admin";
}

function getAuthOrigin(): URL | null {
  const configuredOrigin =
    process.env.API_INTERNAL_URL ??
    (process.env.NODE_ENV === "development" ? "http://localhost:4000" : null);
  if (configuredOrigin === null) return null;

  try {
    const origin = new URL(configuredOrigin);
    if (
      (origin.protocol !== "http:" && origin.protocol !== "https:") ||
      origin.username !== "" ||
      origin.password !== "" ||
      origin.pathname !== "/" ||
      origin.search !== "" ||
      origin.hash !== ""
    ) {
      return null;
    }
    return origin;
  } catch {
    return null;
  }
}

async function requestAuthEndpoint(
  origin: URL,
  path: string,
  cookie: string,
): Promise<Response> {
  return fetch(new URL(`/api/auth/${path}`, origin), {
    headers: {
      Accept: "application/json",
      Cookie: cookie,
    },
    cache: "no-store",
    redirect: "manual",
  });
}

export async function getProtectedRouteAccess(
  allowedRoles: readonly UserRole[],
): Promise<ProtectedRouteAccess> {
  const origin = getAuthOrigin();
  if (origin === null) return { status: "unavailable" };

  const requestHeaders = await headers();
  const cookie = requestHeaders.get("cookie") ?? "";
  if (cookie === "") return { status: "unauthenticated" };

  let tokenResponse: Response;
  try {
    tokenResponse = await requestAuthEndpoint(origin, "token", cookie);
  } catch {
    return { status: "unavailable" };
  }

  if (tokenResponse.status === 401) return { status: "expired" };
  if (tokenResponse.status === 403) return { status: "blocked" };
  if (!tokenResponse.ok) return { status: "unavailable" };

  let tokenPayload: unknown;
  try {
    tokenPayload = await tokenResponse.json();
  } catch {
    return { status: "unavailable" };
  }
  if (!isRecord(tokenPayload) || typeof tokenPayload.token !== "string") {
    return { status: "unavailable" };
  }

  let sessionResponse: Response;
  try {
    sessionResponse = await requestAuthEndpoint(
      origin,
      "get-session?disableCookieCache=true",
      cookie,
    );
  } catch {
    return { status: "unavailable" };
  }
  if (sessionResponse.status === 401) return { status: "expired" };
  if (sessionResponse.status === 403) return { status: "blocked" };
  if (!sessionResponse.ok) return { status: "unavailable" };

  let sessionPayload: unknown;
  try {
    sessionPayload = await sessionResponse.json();
  } catch {
    return { status: "unavailable" };
  }

  if (sessionPayload === null) return { status: "expired" };
  if (!isRecord(sessionPayload) || !isRecord(sessionPayload.user)) {
    return { status: "unavailable" };
  }

  const role = sessionPayload.user.role;
  if (!isUserRole(role)) return { status: "unavailable" };
  return {
    status: "authenticated",
    role,
    authorized: allowedRoles.includes(role),
  };
}
