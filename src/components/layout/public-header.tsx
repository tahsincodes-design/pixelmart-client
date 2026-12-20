"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  CircleUserRound,
  LoaderCircle,
  Menu,
  Search,
  ShoppingCart,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { useAuthSession } from "@/components/providers/auth-provider";
import { useCart } from "@/components/providers/cart-provider";
import { Button } from "@/components/ui/button";
import { ROLE_DASHBOARD } from "@/features/auth/role-links";
import { signOut } from "@/lib/auth/client";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";

const NAV_LINKS = [{ href: "/products", label: "Products" }] as const;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

export function PublicHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { session, isLoading } = useAuthSession();
  const { cart } = useCart();
  const hydrated = useHydrated();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      setMobileOpen(false);
      toast.success("You’re signed out.");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "We couldn’t sign you out. Try again.",
      );
    } finally {
      setSigningOut(false);
    }
  }

  const user = hydrated ? (session?.user ?? null) : null;
  const sessionPending = !hydrated || isLoading;
  const dashboard = user !== null ? ROLE_DASHBOARD[user.role] : null;
  const accountName = user?.name.trim() || "Account";
  const navLinks =
    user !== null && (user.role === "buyer" || user.role === "seller")
      ? [...NAV_LINKS, { href: "/orders", label: "Orders" }]
      : NAV_LINKS;
  const cartCount = cart?.itemCount ?? 0;
  const showCart = user?.role === "buyer" || user?.role === "seller";

  return (
    <header className="sticky top-0 z-header border-b border-default bg-canvas">
      <div className="container-page flex h-14 items-center justify-between gap-4 lg:h-16">
        <div className="flex min-w-0 items-center gap-6 xl:gap-8">
          <Link
            href="/"
            aria-label="PixelMart home"
            onClick={() => setMobileOpen(false)}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center rounded-sm",
              focusRing,
            )}
          >
            <Logo />
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
            {navLinks.map((link) => {
              const active =
                pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "relative inline-flex h-16 items-center rounded-sm text-label transition-colors duration-(--pm-motion-fast) ease-standard after:absolute after:bottom-0 after:left-0 after:h-0.5 after:transition-[width] after:duration-(--pm-motion-base) after:ease-standard hover:text-foreground",
                    active
                      ? "text-foreground after:w-full after:bg-action-primary"
                      : "text-secondary after:w-0 after:bg-transparent",
                    focusRing,
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/products"
            aria-label="Search products"
            onClick={() => setMobileOpen(false)}
            className={cn(
              "inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-sm px-2 text-secondary transition-colors duration-(--pm-motion-fast) hover:bg-raised hover:text-foreground sm:px-3",
              focusRing,
            )}
          >
            <Search aria-hidden="true" className="size-5" strokeWidth={1.75} />
            <span className="hidden text-label sm:inline">Search</span>
          </Link>
          {showCart && (
            <Link
              href="/cart"
              aria-current={pathname === "/cart" ? "page" : undefined}
              aria-label={`Shopping cart${cartCount > 0 ? `, ${cartCount} ${cartCount === 1 ? "item" : "items"}` : ""}`}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "relative inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-sm px-2 text-secondary transition-colors duration-(--pm-motion-fast) hover:bg-raised hover:text-foreground sm:px-3",
                focusRing,
              )}
            >
              <ShoppingCart aria-hidden="true" className="size-5" strokeWidth={1.75} />
              <span className="hidden text-label sm:inline">Cart</span>
              {user !== null && cartCount > 0 && (
                <span className="min-w-5 rounded-full bg-action-primary px-1 text-center text-meta font-semibold leading-5 text-action-foreground">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </Link>
          )}
          <ThemeToggle className="hidden lg:inline-flex" />

          <div className="hidden items-center gap-2 lg:flex">
            {sessionPending ? (
              <span
                aria-hidden="true"
                className="pm-skeleton inline-block h-9 w-36 rounded-sm bg-raised"
              />
            ) : user !== null && dashboard !== null ? (
              <details className="group relative">
                <summary
                  className={cn(
                    "flex h-11 cursor-pointer list-none items-center gap-2 rounded-sm px-3 text-label text-foreground transition-colors duration-(--pm-motion-fast) hover:bg-raised [&::-webkit-details-marker]:hidden",
                    focusRing,
                  )}
                >
                  <CircleUserRound aria-hidden="true" className="size-4 text-secondary" />
                  <span className="max-w-32 truncate">{accountName}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className="size-4 text-secondary transition-transform group-open:rotate-180"
                  />
                </summary>
                <div className="pm-dropdown-panel absolute right-0 top-full z-dropdown mt-2 w-64 border border-default bg-surface p-2 shadow-md">
                  <p className="truncate px-3 py-2 text-meta text-secondary">
                    {user.email}
                  </p>
                  <Link
                    href={dashboard.href}
                    className="flex min-h-11 items-center rounded-sm px-3 text-body-sm text-foreground hover:bg-raised focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus-ring"
                  >
                    {dashboard.label}
                  </Link>
                  <Link
                    href="/profile"
                    className="flex min-h-11 items-center rounded-sm px-3 text-body-sm text-foreground hover:bg-raised focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus-ring"
                  >
                    Your profile
                  </Link>
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={() => void handleSignOut()}
                    className="flex min-h-11 w-full items-center gap-2 rounded-sm px-3 text-left text-body-sm text-secondary hover:bg-raised hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus-ring disabled:opacity-60"
                  >
                    {signingOut && (
                      <LoaderCircle
                        aria-hidden="true"
                        className="size-4 animate-spin motion-reduce:animate-none"
                      />
                    )}
                    {signingOut ? "Signing out…" : "Sign out"}
                  </button>
                </div>
              </details>
            ) : (
              <>
                <Button
                  asChild
                  variant="ghost"
                  className="h-10 rounded-sm px-3 text-button text-secondary hover:bg-raised hover:text-foreground"
                >
                  <Link href="/login">Sign in</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-10 rounded-sm border-strong bg-raised px-3.5 text-button text-foreground hover:bg-inset"
                >
                  <Link href="/register">Create account</Link>
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-controls="public-mobile-nav"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setMobileOpen((open) => !open)}
            className={cn(
              "inline-flex size-11 items-center justify-center rounded-sm text-secondary transition-colors duration-(--pm-motion-fast) ease-standard hover:bg-raised hover:text-foreground lg:hidden",
              focusRing,
            )}
          >
            {mobileOpen ? (
              <X aria-hidden="true" className="size-5" strokeWidth={1.75} />
            ) : (
              <Menu aria-hidden="true" className="size-5" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          id="public-mobile-nav"
          aria-label="Mobile"
          className="pm-mobile-navigation border-t border-default bg-surface lg:hidden"
        >
          <div className="container-page flex flex-col py-3">
            {navLinks.map((link) => {
              const active =
                pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex min-h-12 items-center rounded-sm border-l-2 px-3 text-label transition-colors duration-(--pm-motion-fast) hover:bg-raised",
                    active
                      ? "border-action-primary bg-raised text-foreground"
                      : "border-transparent text-secondary",
                    focusRing,
                  )}
                >
                  {link.label}
                </Link>
              );
            })}

            <div className="mt-3 flex flex-col gap-2 border-t border-subtle pt-3">
              {sessionPending ? (
                <span
                  aria-hidden="true"
                  className="pm-skeleton block h-11 w-full rounded-sm bg-raised"
                />
              ) : user !== null && dashboard !== null ? (
                <>
                  <Button
                    asChild
                    variant="outline"
                    className="h-12 w-full justify-start rounded-sm border-strong bg-raised px-3 text-button text-foreground hover:bg-inset"
                  >
                    <Link
                      href={dashboard.href}
                      onClick={() => setMobileOpen(false)}
                    >
                      {dashboard.label}
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="ghost"
                    className="h-12 w-full justify-start rounded-sm px-3 text-button text-secondary hover:bg-raised hover:text-foreground"
                  >
                    <Link
                      href="/profile"
                      onClick={() => setMobileOpen(false)}
                    >
                      Your profile
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={signingOut}
                    onClick={() => void handleSignOut()}
                    className="h-12 w-full justify-start rounded-sm px-3 text-button text-secondary hover:bg-raised hover:text-foreground"
                  >
                    {signingOut ? "Signing out…" : "Sign out"}
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    asChild
                    variant="outline"
                    className="h-12 w-full justify-start rounded-sm border-strong bg-raised px-3 text-button text-foreground hover:bg-inset"
                  >
                    <Link href="/login" onClick={() => setMobileOpen(false)}>
                      Sign in
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="ghost"
                    className="h-12 w-full justify-start rounded-sm px-3 text-button text-secondary hover:bg-raised hover:text-foreground"
                  >
                    <Link href="/register" onClick={() => setMobileOpen(false)}>
                      Create account
                    </Link>
                  </Button>
                </>
              )}

              <div className="mt-2 flex items-center justify-between border-t border-subtle pt-2">
                <span className="pl-3 text-body-sm text-secondary">
                  Appearance
                </span>
                <ThemeToggle />
              </div>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
