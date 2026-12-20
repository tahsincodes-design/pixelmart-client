"use client";

import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { useAuthSession } from "@/components/providers/auth-provider";
import { ROLE_DASHBOARD } from "@/features/auth/role-links";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";

const linkClass = cn(
  "inline-flex min-h-11 items-center rounded-sm text-body-sm text-secondary underline-offset-4 transition-colors duration-(--pm-motion-fast) ease-standard hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring lg:min-h-0 lg:py-1",
);

export function PublicFooter() {
  const { session, isLoading } = useAuthSession();
  const hydrated = useHydrated();
  const sessionPending = !hydrated || isLoading;
  const user = hydrated ? (session?.user ?? null) : null;
  const dashboard = user !== null ? ROLE_DASHBOARD[user.role] : null;

  return (
    <footer className="border-t border-default bg-canvas">
      <div className="container-page py-12 lg:py-16">
        <div className="grid gap-10 md:grid-cols-[1.6fr_1fr_1fr] lg:gap-16">
          <div className="max-w-measure-deck">
            <Logo />
            <p className="mt-4 text-body-sm text-secondary">
              A marketplace for digital products from independent creators.
            </p>
          </div>

          <nav aria-label="Explore">
            <h2 className="text-label text-foreground">Explore</h2>
            <ul className="mt-2 flex flex-col">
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
              {(user?.role === "buyer" || user?.role === "seller") && (
                <li>
                  <Link href="/cart" className={linkClass}>
                    Shopping cart
                  </Link>
                </li>
              )}
            </ul>
          </nav>

          <nav aria-label="Account">
            <h2 className="text-label text-foreground">Account</h2>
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
                  {(user.role === "buyer" || user.role === "seller") && (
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

        <div className="mt-12 flex flex-col gap-2 border-t border-subtle pt-6 text-meta text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© PixelMart. All rights reserved.</p>
          <p>Prices are shown in the currency listed on each product.</p>
        </div>
      </div>
    </footer>
  );
}
