# Client Vercel deployment

Deploy `pixelmart-client` and `pixelmart-server` as separate Vercel projects
while presenting one browser origin to visitors.

`next.config.ts` enables a validated `/api/:path*` rewrite in every environment.
Next.js proxies `/api/v1/*` and `/api/auth/*` from the client origin to
`API_INTERNAL_URL`, so the browser talks only to the client origin. The browser
client intentionally uses same-origin `/api/v1` and `/api/auth` paths regardless
of any origin in `NEXT_PUBLIC_API_URL`.

Keep this topology even when the projects have different hostnames: Better Auth
issues its session cookie with `SameSite=Lax`, so a cross-site API origin would
not receive the cookie on fetches, redirects or server-rendered session checks.

Set these variables in the client Vercel project:

| Variable | Required | Value |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public client origin, with no path, such as `https://pixelmart-ashen.vercel.app`. Used for metadata and Google sign-in return URLs. |
| `NEXT_PUBLIC_API_URL` | Recommended | `/api/v1`. An absolute URL is accepted for backwards compatibility, but only its path is used; browser calls stay on the client origin. |
| `API_INTERNAL_URL` | Yes | Express API origin only, without a path, such as `https://pixelmart-server-eight.vercel.app`. Used by the Next.js rewrite and server-rendered session checks. It is server-only; never prefix it with `NEXT_PUBLIC_`. |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | When Google sign-in is enabled | `true` only when the server project has both Google OAuth credentials; otherwise `false`. |

A production build fails fast if `API_INTERNAL_URL` is missing or is not a bare
http(s) origin. The rewrite runs at the routing layer and forwards request
headers, response status codes and `Set-Cookie` headers unchanged.

The client has no Stripe publishable-key integration: checkout is created by the
server and the browser redirects to the returned Stripe Checkout URL. Do not add
server credentials to this project or prefix them with `NEXT_PUBLIC_`.

## Canonical browser origin

Use the canonical `NEXT_PUBLIC_SITE_URL` origin for every browser session. Vercel
creates a new deployment hostname for each build, and Better Auth rejects those
origins because they are not in `TRUSTED_ORIGINS` (which must contain exact
origins only, never wildcards). `src/proxy.ts` redirects page requests from any
other host to `NEXT_PUBLIC_SITE_URL` with a 308, preserving path and query. It
does not modify `/api/*`, so the rewrite still forwards the browser `Origin`
header unchanged to Better Auth.

## Required server settings

Authentication cookies are set for the browser's origin, which is the client
origin. Therefore the server's public auth URL must also point at the client
origin, which the rewrite forwards to the server:

| Setting | Value |
| --- | --- |
| Server `BETTER_AUTH_URL` | `https://<client-origin>/api/auth` (for example `https://pixelmart-ashen.vercel.app/api/auth`) |
| Server `TRUSTED_ORIGINS` | `https://<client-origin>` (comma-separated allowlist; exact origin) |
| Server `COOKIE_DOMAIN` | Unset unless a deliberate parent-domain cookie jar is required. Leaving it unset keeps the session cookie host-only. |
| Google OAuth authorized redirect URI | `https://<client-origin>/api/auth/callback/google` |

Keep the client's `NEXT_PUBLIC_SITE_URL`, the server's `BETTER_AUTH_URL`, and the
Google redirect URI on the same client origin. Use HTTPS origins in Vercel
production. The server keeps `SameSite=Lax`, `HttpOnly`, `Secure` (in
production), and a host-only cookie; do not weaken the cookie to
`SameSite=None` to compensate for a cross-site topology.

After changing these values, redeploy the server and client, then verify the
full browser journey: register, sign in, reload, open a protected route, sign
out, reject a bad password, reject a duplicate registration, and repeat on a
mobile viewport.

## Local development

`.env.local` should contain:

```dotenv
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=/api/v1
API_INTERNAL_URL=http://localhost:4000
NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=false
```

Run the Express server on port 4000 and `npm run dev` on port 3000. Both auth and
REST requests go through `http://localhost:3000/api/*`.
