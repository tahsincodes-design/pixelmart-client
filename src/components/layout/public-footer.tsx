"use client";

import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { useAuthSession } from "@/components/providers/auth-provider";
import { ROLE_DASHBOARD } from "@/features/auth/role-links";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";

const linkClass = cn(
  "inline-flex min-h-10 items-center rounded-sm text-body-sm text-[var(--accent-blush)] underline-offset-4 transition-colors duration-(--pm-motion-fast) ease-standard hover:text-[var(--foreground)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring lg:min-h-0 lg:py-1",
);

export function PublicFooter() {
  const { session, isLoading } = useAuthSession();
  const hydrated = useHydrated();
  const sessionPending = !hydrated || isLoading;
  const user = hydrated ? (session?.user ?? null) : null;
  const dashboard = user !== null ? ROLE_DASHBOARD[user.role] : null;

  const canBrowseCatalog = user === null || user.role === "buyer";

  return (
    <footer className="pm-dark-chrome relative mt-8 overflow-hidden border-t border-[var(--border)] bg-[#102235]">
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-5 right-[-3%] select-none overflow-hidden whitespace-nowrap font-heading text-[clamp(4rem,14vw,12rem)] font-extrabold leading-none tracking-[-0.07em] text-[var(--foreground)] opacity-[0.04]">PIXELMART</div>
      <div className="container-page relative z-10 py-10 lg:py-12">
        <div className="grid gap-7 sm:grid-cols-[1.5fr_1fr_1fr] lg:gap-12">
          <div className="max-w-measure-deck">
            <Logo />
            <p className="mt-4 text-body-sm text-secondary">
              A marketplace for digital products from independent creators.
            </p>
          </div>

          <nav aria-label="Explore">
            <h2 className="text-label text-[var(--foreground)]">Explore</h2>
            <ul className="mt-2 flex flex-col">
              {canBrowseCatalog && <>
                <li>
                  <Link href="/products" className={linkClass}>
                    All products
                  </Link>
                </li>
                <li>
                  <Link href="/products?sort=newest" className={linkClass}>
                    Recently added
                  </Link>
                </li>
              </>}
              {user?.role === "buyer" && (
                <li>
                  <Link href="/cart" className={linkClass}>
                    Shopping cart
                  </Link>
                </li>
              )}
            </ul>
          </nav>

          <nav aria-label="Account">
            <h2 className="text-label text-[var(--foreground)]">Account</h2>
            <ul className="mt-2 flex flex-col">
              {sessionPending ? (
                <li aria-hidden="true">
                  <span className="pm-skeleton mt-1 block h-5 w-28 rounded-xs bg-raised" />
                </li>
              ) : user !== null && dashboard !== null ? (
                <>
                  <li>
                    <Link href={dashboard.href} className={linkClass}>
                      {dashboard.label}
                    </Link>
                  </li>
                  <li>
                    <Link href="/profile" className={linkClass}>
                      Your profile
                    </Link>
                  </li>
                  {user.role === "buyer" && (
                    <li>
                      <Link href="/orders" className={linkClass}>
                        Your orders
                      </Link>
                    </li>
                  )}
                </>
              ) : (
                <>
                  <li>
                    <Link href="/login" className={linkClass}>
                      Sign in
                    </Link>
                  </li>
                  <li>
                    <Link href="/register" className={linkClass}>
                      Create account
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-[var(--accent-blush)]/20 pt-5 text-meta text-[var(--muted-foreground)] sm:flex-row sm:items-center sm:justify-between">
          <p>© PixelMart. All rights reserved.</p>
          <p>Prices are shown in the currency listed on each product.</p>
        </div>
      </div>
    </footer>
  );
}
