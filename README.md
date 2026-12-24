# PixelMart Client

Next.js App Router frontend for PixelMart, an AI-powered, multi-vendor digital product marketplace. The client is the presentation layer; Express (`pixelmart-server`) is the single authority for authentication, authorization, pricing, payments and data.

## Features

- Responsive storefront, product discovery, search, filters and product details.
- Buyer cart, checkout, library and secure download experiences.
- Seller product publishing and business workspace; admin operations workspace.
- Email/password and optional Google sign-in, role-aware navigation and account pages.
- Optional AI shopping assistant and listing support.
- Emerald, velvet burgundy and midnight default palette with an accessible botanical light theme.

## Frequently asked questions

1. **What does this app sell?** Digital products published by independent sellers.
2. **Where does product and account data live?** In the Express API and MongoDB; the browser is not the source of truth.
3. **How do I start locally?** Install dependencies, configure `.env.local`, start the API, then run `npm run dev` here.
4. **Can visitors use the light theme?** Yes. The theme toggle saves the preference in the browser; first visits use the emerald dark theme.
5. **How do I run frontend checks?** Use `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`.

## Stack

- Next.js 16 (App Router, Turbopack) with React 19
- Strict TypeScript
- Tailwind CSS v4
- shadcn/ui (Radix, owned primitives in `src/components/ui`)
- Lucide React
- Motion (`motion/react`)
- Sonner

## Setup

Requires Node.js 22 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

Only `NEXT_PUBLIC_*` values reach the browser. Never put secrets, database URLs, auth secrets, Stripe keys or storage credentials in this repository.

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical public origin used for metadata and URLs |
| `NEXT_PUBLIC_API_URL` | Public | Same-origin base path for browser requests to the Express `/api/v1` API; default is `/api/v1` |
| `API_INTERNAL_URL` | Server-only | Express origin for the `/api/*` rewrite and server-side requests; must not be prefixed `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | Public | `true` to show Google sign-in when the server also has Google OAuth credentials; otherwise `false` |

Every environment, including production and local development, sends
`/api/auth/*` and `/api/v1/*` through the Next.js rewrite to `API_INTERNAL_URL`.
The browser client always uses same-origin paths, even if `NEXT_PUBLIC_API_URL`
contains an absolute URL (its origin is ignored and only its path is used). In
production, set the server's `BETTER_AUTH_URL` to the client origin plus
`/api/auth` and the Google OAuth redirect URI to the client origin plus
`/api/auth/callback/google`. This keeps Better Auth session cookies first-party
and host-only; see `DEPLOYMENT.md` for the full checklist.

The Better Auth client persists sessions only through the HttpOnly cookie. For protected REST requests it obtains a short-lived JWT through `/api/auth/token`, keeps it in memory only, and refreshes it from the cookie session when needed. It never uses local or session storage for tokens.

The shopping cart is also server-persisted for authenticated Buyers and Sellers through `/api/v1/cart`; the browser keeps only its current display state in memory. Guest add-to-cart links carry a temporary `?buy=<productId>` redirect hint through sign-in, but no guest cart is stored. Cart totals are indicative and checkout must revalidate product availability, ownership and database prices.

Private frontend routes are checked on the server against the current Better Auth session and role. Buyers and Sellers may open `/dashboard/buyer`; only Sellers may open `/dashboard/seller`; only Admins may open `/dashboard/admin`; `/profile` is available to every role; `/checkout` is available to Buyers and Sellers, not Admins. The server check rejects blocked accounts and expired sessions, and does not replace authorization on protected API routes.

See `.env.example` for local placeholders.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run strict TypeScript checks (`tsc --noEmit`) |

## Project structure

```text
pixelmart-client/
├─ src/
│  ├─ app/                  # App Router: layout, page, globals.css (tokens)
│  ├─ components/
│  │  ├─ ui/                # shadcn/ui primitives only
│  │  ├─ providers/         # Client providers (MotionConfig, Toaster)
│  │  ├─ layout/            # Header, footer, navigation, logo
│  │  ├─ feedback/          # Empty, loading, error, status states
│  │  └─ <domain>/          # Domain components composing primitives
│  ├─ features/             # Feature logic: auth, cart, catalog, checkout,
│  │                        # library, seller, admin, ai (hooks/state/mappers)
│  ├─ lib/
│  │  ├─ api/               # Fetch wrappers and error-envelope parsing
│  │  ├─ auth/              # Auth client and UX-only route guards
│  │  ├─ validation/        # Client-side form schemas (UX only)
│  │  └─ utils.ts           # shadcn/ui class utility
│  ├─ styles/               # Motion presets and style helpers
│  └─ types/                # UI-only shared types
├─ public/                  # Static assets only; never private deliverables
├─ components.json          # shadcn/ui configuration
├─ .env.example
└─ next.config.ts
```

## Conventions

- Server Components by default; add `"use client"` only for interactivity.
- Use the `@/` alias for imports from `src/`.
- Design tokens live in `src/styles/tokens.css` (`--pm-*` variables) and are bridged to Tailwind/shadcn in `src/app/globals.css`; use semantic utilities (`bg-surface`, `text-secondary`, `border-strong`, etc.) instead of raw hex values.
- Fonts: Space Grotesk for headings (`font-heading`), Inter for body (`font-sans`), loaded with `next/font`.
- Emerald, velvet burgundy and midnight dark theme is the default (`<html data-theme="dark">`); `ThemeProvider` switches `data-theme` and persists `pixelmart-theme-v2` in `localStorage` with a pre-paint inline script.
- Respect reduced motion: `AppProviders` sets `MotionConfig reducedMotion="user"` and `globals.css` disables non-essential animation.
- Client UI never enforces security rules; authorization, pricing and ownership are validated by the API.

Architecture reference: `../docs/architecture.md` (§8.1 client structure). Brand reference: `../docs/design-system.md`.
