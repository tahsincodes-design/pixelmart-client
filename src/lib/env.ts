export const API_BASE_PATH = "/api/v1";
export const AUTH_BASE_PATH = "/api/auth";

export type PublicEnvInput = {
  apiUrl: string | undefined;
  siteUrl: string | undefined;
  googleAuthEnabled: string | undefined;
};

export type PublicEnv = {
  /** Same-origin path used by browser REST calls, e.g. `/api/v1`. */
  apiUrl: string;
  /** Public site origin when configured. */
  siteUrl: string | undefined;
  googleAuthEnabled: boolean;
  /** Same-origin Better Auth path, e.g. `/api/auth`. */
  authUrl: typeof AUTH_BASE_PATH;
};

function parseGoogleAuthSetting(
  rawValue: string | undefined,
): boolean {
  if (rawValue === undefined) return false;
  if (rawValue === "true") return true;
  if (rawValue === "false") return false;
  throw new Error(
    "NEXT_PUBLIC_GOOGLE_AUTH_ENABLED must be either true or false.",
  );
}

/**
 * Normalizes the configured API URL to a same-origin path.
 *
 * The browser must never call the API on a separate site: Better Auth's
 * session cookie is `SameSite=Lax`, so cross-site fetches would omit it.
 * Previous deployments configured an absolute URL here; its origin is
 * intentionally ignored and the path is preserved for backwards-compatible
 * configuration. Next.js proxies `/api/*` to `API_INTERNAL_URL` server-side.
 */
export function normalizeApiBasePath(
  rawValue: string | undefined,
): string {
  const value = rawValue?.trim() ?? "";
  if (value === "" || value === "/") return API_BASE_PATH;

  let pathname: string;
  if (value.startsWith("/")) {
    if (value.startsWith("//")) {
      throw new Error(
        "NEXT_PUBLIC_API_URL must be a same-origin path or an http(s) URL, not a protocol-relative URL.",
      );
    }

    let parsed: URL;
    try {
      parsed = new URL(value, "https://pixelmart.invalid");
    } catch {
      throw new Error(
        "NEXT_PUBLIC_API_URL must be an absolute http(s) URL or an absolute path.",
      );
    }
    pathname = parsed.pathname;
  } else {
    let parsed: URL;
    try {
      parsed = new URL(value);
    } catch {
      throw new Error(
        "NEXT_PUBLIC_API_URL must be an absolute http(s) URL or an absolute path.",
      );
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("NEXT_PUBLIC_API_URL must use http or https.");
    }

    if (parsed.username !== "" || parsed.password !== "") {
      throw new Error("NEXT_PUBLIC_API_URL must not include credentials.");
    }

    pathname = parsed.pathname;
  }

  const normalized = pathname.replace(/\/+$/, "");
  return normalized === "" ? API_BASE_PATH : normalized;
}

export function normalizeSiteUrl(
  rawValue: string | undefined,
): string | undefined {
  const value = rawValue?.trim() ?? "";
  if (value === "") return undefined;

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error("NEXT_PUBLIC_SITE_URL must be an absolute http(s) origin.");
  }

  if (
    (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
    parsed.username !== "" ||
    parsed.password !== "" ||
    (parsed.pathname !== "/" && parsed.pathname !== "") ||
    parsed.search !== "" ||
    parsed.hash !== ""
  ) {
    throw new Error("NEXT_PUBLIC_SITE_URL must be an absolute http(s) origin.");
  }

  return parsed.origin;
}

export function resolvePublicEnv(input: PublicEnvInput): PublicEnv {
  return {
    apiUrl: normalizeApiBasePath(input.apiUrl),
    siteUrl: normalizeSiteUrl(input.siteUrl),
    googleAuthEnabled: parseGoogleAuthSetting(input.googleAuthEnabled),
    authUrl: AUTH_BASE_PATH,
  };
}

/**
 * Next.js inlines `process.env.NEXT_PUBLIC_*` only for literal member
 * expressions, so keep the direct reads in this module.
 */
export const env = Object.freeze(
  resolvePublicEnv({
    apiUrl: process.env.NEXT_PUBLIC_API_URL,
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
    googleAuthEnabled: process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED,
  }),
);
