import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { isRecord } from "@/lib/api/errors";
import { AUTH_BASE_PATH, env } from "@/lib/env";

const ACCESS_TOKEN_PATH = `${AUTH_BASE_PATH}/token`;
const ACCESS_TOKEN_TIMEOUT_MS = 15_000;
const TOKEN_EXPIRY_BUFFER_MS = 30_000;

export const AUTH_SESSION_CHANGE_EVENT = "pixelmart:auth-session-change";

export type UserRole = "buyer" | "seller" | "admin";

/**
 * `basePath` (rather than an absolute `baseURL`) keeps every request on the
 * current origin. Passing a relative `baseURL` is rejected by Better Auth, and
 * an absolute cross-origin URL would turn the session cookie into a
 * third-party cookie that browsers and `SameSite=Lax` both drop.
 */
export const authClient = createAuthClient({
  basePath: AUTH_BASE_PATH,
  plugins: [
    inferAdditionalFields({
      user: {
        role: {
          type: "string",
          required: true,
          input: false,
        },
      },
    }),
  ],
});

type BetterAuthSession = typeof authClient.$Infer.Session;
type BetterAuthUser = BetterAuthSession["user"];

export type AuthUser = BetterAuthUser & { role: UserRole };
export type AuthSession = Omit<BetterAuthSession, "user"> & {
  user: AuthUser;
};

export type SignUpInput = {
  name: string;
  email: string;
  password: string;
  image?: string;
};

export type SignInInput = {
  email: string;
  password: string;
};

export type AuthClientErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NETWORK_ERROR"
  | "INVALID_RESPONSE"
  | "SERVICE_UNAVAILABLE";

export class AuthClientError extends Error {
  constructor(
    message: string,
    readonly code: AuthClientErrorCode,
    readonly status: number | null = null,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "AuthClientError";
  }
}

type AuthResult<T> = {
  data: T | null;
  error: { message?: string; status: number } | null;
};

type AccessTokenCache = {
  token: string;
  expiresAt: number;
};

const accessTokenCache = new WeakMap<Window, AccessTokenCache>();
const accessTokenRequests = new WeakMap<Window, Promise<string>>();
const accessTokenVersions = new WeakMap<Window, number>();

function isUserRole(value: unknown): value is UserRole {
  return value === "buyer" || value === "seller" || value === "admin";
}

function mapUser(user: BetterAuthUser): AuthUser {
  if (!isUserRole(user.role)) {
    throw new AuthClientError(
      "The authentication server returned an invalid user role.",
      "INVALID_RESPONSE",
    );
  }

  return { ...user, role: user.role };
}

export function mapSession(
  session: BetterAuthSession | null,
): AuthSession | null {
  return session === null
    ? null
    : { ...session, user: mapUser(session.user) };
}

function authError(result: NonNullable<AuthResult<unknown>["error"]>) {
  const code: AuthClientErrorCode =
    result.status === 401
      ? "UNAUTHENTICATED"
      : result.status === 403
        ? "FORBIDDEN"
        : result.status >= 500
          ? "SERVICE_UNAVAILABLE"
          : "INVALID_RESPONSE";

  return new AuthClientError(
    result.message ?? "The authentication request failed.",
    code,
    result.status,
  );
}

function requireData<T>(result: AuthResult<T>): T {
  if (result.error !== null) throw authError(result.error);
  if (result.data === null) {
    throw new AuthClientError(
      "The authentication server returned an empty response.",
      "INVALID_RESPONSE",
    );
  }
  return result.data;
}

function clearAccessToken() {
  if (typeof window === "undefined") return;

  accessTokenCache.delete(window);
  accessTokenRequests.delete(window);
  accessTokenVersions.set(
    window,
    (accessTokenVersions.get(window) ?? 0) + 1,
  );
}

export function clearAuthAccessToken() {
  clearAccessToken();
}

function announceSessionChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_SESSION_CHANGE_EVENT));
  }
}

function tokenExpiry(token: string): number {
  const payloadSegment = token.split(".")[1];
  if (payloadSegment === undefined) {
    throw new AuthClientError(
      "The authentication server returned an invalid access token.",
      "INVALID_RESPONSE",
    );
  }

  const base64 = payloadSegment.replace(/-/g, "+").replace(/_/g, "/");
  let decoded: string;
  try {
    decoded = window.atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
  } catch (error) {
    throw new AuthClientError(
      "The authentication server returned an invalid access token.",
      "INVALID_RESPONSE",
      null,
      { cause: error },
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(decoded) as unknown;
  } catch (error) {
    throw new AuthClientError(
      "The authentication server returned an invalid access token.",
      "INVALID_RESPONSE",
      null,
      { cause: error },
    );
  }

  if (!isRecord(payload) || typeof payload.exp !== "number") {
    throw new AuthClientError(
      "The authentication server returned an access token without an expiry.",
      "INVALID_RESPONSE",
    );
  }

  return payload.exp * 1000;
}

async function requestAccessToken(
  browserWindow: Window,
  version: number,
): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    ACCESS_TOKEN_TIMEOUT_MS,
  );

  let response: Response;
  try {
    response = await fetch(ACCESS_TOKEN_PATH, {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "AbortError";
    throw new AuthClientError(
      timedOut
        ? "The authentication request timed out. Please try again."
        : "Unable to reach the authentication server.",
      timedOut ? "SERVICE_UNAVAILABLE" : "NETWORK_ERROR",
      null,
      { cause: error },
    );
  } finally {
    clearTimeout(timeoutId);
  }

  if (response.status === 401) {
    clearAccessToken();
    announceSessionChange();
    throw new AuthClientError(
      "Your session has expired. Sign in again to continue.",
      "UNAUTHENTICATED",
      401,
    );
  }

  if (!response.ok) {
    throw new AuthClientError(
      response.status === 403
        ? "This account cannot request an access token."
        : "The authentication server could not issue an access token.",
      response.status === 403 ? "FORBIDDEN" : "SERVICE_UNAVAILABLE",
      response.status,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    throw new AuthClientError(
      "The authentication server returned an unreadable access-token response.",
      "INVALID_RESPONSE",
      response.status,
      { cause: error },
    );
  }

  if (!isRecord(payload) || typeof payload.token !== "string") {
    throw new AuthClientError(
      "The authentication server returned an invalid access-token response.",
      "INVALID_RESPONSE",
      response.status,
    );
  }

  const expiresAt = tokenExpiry(payload.token);
  if (expiresAt <= Date.now()) {
    throw new AuthClientError(
      "The authentication server returned an expired access token.",
      "INVALID_RESPONSE",
      response.status,
    );
  }

  if ((accessTokenVersions.get(browserWindow) ?? 0) !== version) {
    throw new AuthClientError(
      "The session changed while requesting an access token.",
      "UNAUTHENTICATED",
      401,
    );
  }

  accessTokenCache.set(browserWindow, { token: payload.token, expiresAt });
  return payload.token;
}

export async function getAccessToken(forceRefresh = false): Promise<string> {
  if (typeof window === "undefined") {
    throw new AuthClientError(
      "Access tokens are available only in the browser.",
      "UNAUTHENTICATED",
      401,
    );
  }

  const cached = accessTokenCache.get(window);
  if (
    !forceRefresh &&
    cached !== undefined &&
    cached.expiresAt > Date.now() + TOKEN_EXPIRY_BUFFER_MS
  ) {
    return cached.token;
  }

  const pendingRequest = accessTokenRequests.get(window);
  if (pendingRequest !== undefined) return pendingRequest;

  const version = accessTokenVersions.get(window) ?? 0;
  const request = requestAccessToken(window, version);
  accessTokenRequests.set(window, request);

  try {
    return await request;
  } finally {
    if (accessTokenRequests.get(window) === request) {
      accessTokenRequests.delete(window);
    }
  }
}

export async function getCurrentSession(): Promise<AuthSession | null> {
  const result = await authClient.getSession({
    query: { disableCookieCache: true },
  });
  if (result.error !== null) throw authError(result.error);
  return mapSession(result.data);
}

export async function signUp(input: SignUpInput): Promise<AuthUser> {
  const result = await authClient.signUp.email(input);
  const data = requireData(result);
  clearAccessToken();
  announceSessionChange();
  return mapUser(data.user);
}

export async function updateProfile(input: {
  name: string;
  image: string | null;
}): Promise<void> {
  const result = await authClient.updateUser(input);
  requireData(result);
  clearAccessToken();
  announceSessionChange();
}

export async function signIn(input: SignInInput): Promise<AuthUser> {
  const result = await authClient.signIn.email(input);
  const data = requireData(result);
  clearAccessToken();
  announceSessionChange();
  return mapUser(data.user);
}

export async function signInWithGoogle(
  callbackURL?: string,
): Promise<void> {
  const safeCallbackURL =
    callbackURL === undefined || env.siteUrl === undefined
      ? callbackURL
      : new URL(callbackURL, env.siteUrl).toString();
  const result = await authClient.signIn.social({
    provider: "google",
    ...(safeCallbackURL !== undefined ? { callbackURL: safeCallbackURL } : {}),
  });
  if (result.error !== null) throw authError(result.error);
  clearAccessToken();
  announceSessionChange();
}

export async function signOut(): Promise<void> {
  const result = await authClient.signOut();
  if (result.error !== null) throw authError(result.error);
  clearAccessToken();
  announceSessionChange();
}
