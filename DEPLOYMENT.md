# Client Vercel deployment

Create a Vercel project rooted at `pixelmart-client`. Next.js 16 is detected
automatically; the development-only rewrite in `next.config.ts` keeps
`npm run dev` working with a local server. Production requests use the configured
backend URL directly, including Better Auth requests and token refreshes.

Set these variables in the client Vercel project:

| Variable | Required | Value |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public client origin, with no path, such as the deployed client origin. Used to make Google sign-in return to the client deployment. |
| `NEXT_PUBLIC_API_URL` | Yes for separate projects | Backend origin plus `/api/v1`, such as `https://api.example.com/api/v1`. This is public and appears in browser requests. Same-origin deployments may use `/api/v1`. |
| `API_INTERNAL_URL` | Yes for protected server rendered routes | Backend origin only, without a path. This is a server-only variable used by Next.js to validate protected dashboard sessions. |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | When Google sign-in is enabled | `true` only when the server project also has both Google OAuth credentials; otherwise `false`. |

The client has no Stripe publishable-key integration: checkout is created by the
server and the browser redirects to the returned Stripe Checkout URL. Do not
add server credentials to this project or prefix them with `NEXT_PUBLIC_`.

For separate projects, configure the server’s `TRUSTED_ORIGINS` with the exact
client origin. Set `BETTER_AUTH_URL` on the server to its public origin followed
by `/api/auth`. Configure the Google OAuth authorized redirect URI at Google to
the server origin followed by `/api/auth/callback/google`. Use HTTPS origins in
Vercel production and keep the client URL, server auth URL, and Google callback
in sync. The API client sends credentials to the backend, so the server must
allow the client origin with credentialed CORS.
