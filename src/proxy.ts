import { NextResponse, type NextRequest } from "next/server";
import { resolveCanonicalRedirect } from "@/lib/canonical-host";
import { env } from "@/lib/env";

export function proxy(request: NextRequest) {
  const destination = resolveCanonicalRedirect(
    env.siteUrl,
    request.headers.get("host"),
    request.nextUrl.pathname,
    request.nextUrl.search,
  );

  if (destination === null) return NextResponse.next();
  return NextResponse.redirect(destination, 308);
}

export const config = {
  // Leave /api/* and static assets untouched; the /api rewrite forwards the
  // browser Origin header unchanged to the API project for Better Auth checks.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
