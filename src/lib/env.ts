const DEFAULT_API_URL = "/api/v1";
const googleAuthSetting = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED;

if (
  googleAuthSetting !== undefined &&
  googleAuthSetting !== "true" &&
  googleAuthSetting !== "false"
) {
  throw new Error(
    "NEXT_PUBLIC_GOOGLE_AUTH_ENABLED must be either true or false.",
  );
}

/**
 * Accepts either an absolute API base URL or a same-origin absolute path.
 * An origin-only value is expanded to the versioned API path so local and
 * production configuration cannot silently target the wrong route.
 */
function normalizeApiUrl(rawValue: string | undefined): string {
  const value = rawValue?.trim() ?? "";
  if (value === "" || value === "/") return DEFAULT_API_URL;

  if (value.startsWith("/")) {
    return value.replace(/\/+$/, "");
  }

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

  const path = parsed.pathname.replace(/\/+$/, "");
  parsed.pathname = path === "" ? DEFAULT_API_URL : path;
  parsed.search = "";
  parsed.hash = "";

  return parsed.toString().replace(/\/+$/, "");
}

function normalizeSiteUrl(rawValue: string | undefined): string | undefined {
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

export const env = Object.freeze({
  apiUrl: normalizeApiUrl(process.env.NEXT_PUBLIC_API_URL),
  siteUrl: normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL),
  googleAuthEnabled: googleAuthSetting === "true",
  authUrl: (() => {
    const apiUrl = normalizeApiUrl(process.env.NEXT_PUBLIC_API_URL);
    if (!/^https?:\/\//i.test(apiUrl)) return undefined;
    return `${new URL(apiUrl).origin}/api/auth`;
  })(),
});
