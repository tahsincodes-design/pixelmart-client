import { normalizeSiteUrl } from "./env";

/**
 * Builds a redirect from an alias/deployment hostname to the configured public
 * site origin. Better Auth only trusts the canonical browser origin, and Vercel
 * generates a new deployment hostname for every build, so auth requests must
 * never originate from those aliases.
 */
export function resolveCanonicalRedirect(
  rawSiteUrl: string | undefined,
  hostHeader: string | null | undefined,
  pathname: string,
  search: string,
): string | null {
  let siteOrigin: string | undefined;
  try {
    siteOrigin = normalizeSiteUrl(rawSiteUrl);
  } catch {
    return null;
  }
  if (siteOrigin === undefined) return null;

  const canonical = new URL(siteOrigin);
  const requestHost = hostHeader?.trim().toLowerCase();
  if (requestHost === undefined || requestHost === "" || requestHost === canonical.host.toLowerCase()) {
    return null;
  }

  const destination = new URL(canonical.origin);
  destination.pathname = pathname.startsWith("/") ? pathname : "/";
  destination.search = search.startsWith("?") ? search : "";
  return destination.toString();
}
