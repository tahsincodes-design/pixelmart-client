"use client";

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useAnimationControls,
  useReducedMotion,
} from "motion/react";
import {
  ChevronDown,
  LoaderCircle,
  Menu,
  Search,
  ShoppingCart,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/layout/logo";
import { ProfileAvatar } from "@/components/profile/profile-avatar";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { ROLE_LINKS } from "@/components/dashboard/dashboard-sidebar";
import { useAuthSession } from "@/components/providers/auth-provider";
import { useCart } from "@/components/providers/cart-provider";
import { useShoppingAssistant } from "@/components/providers/shopping-assistant-provider";
import { Button } from "@/components/ui/button";
import { ROLE_DASHBOARD } from "@/features/auth/role-links";
import { HOME_REPLAY_EVENT } from "@/features/home/home-replay";
import { signOut } from "@/lib/auth/client";
import { motionEasings, motionTransitions } from "@/styles/motion";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";

type HeaderNavLink = {
  href: string;
  label: string;
  subLinks?: { href: string; label: string }[];
};

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
] as const;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

function isPathActive(pathname: string, href: string): boolean {
  const path = href.split(/[?#]/, 1)[0] ?? href;
  return pathname === path || (path !== "/" && pathname.startsWith(`${path}/`));
}

export function PublicHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { session, isLoading } = useAuthSession();
  const { cart } = useCart();
  const { openAssistant } = useShoppingAssistant();
  const hydrated = useHydrated();
  const reduceMotion = useReducedMotion() ?? false;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dashboardMenuOpen, setDashboardMenuOpen] = useState(false);
  const [mobileDashboardMenuOpen, setMobileDashboardMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const dashboardTriggerRef = useRef<HTMLAnchorElement>(null);
  const homeLinkAnimation = useAnimationControls();

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setMobileDashboardMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  useEffect(() => {
    if (!dashboardMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setDashboardMenuOpen(false);
      dashboardTriggerRef.current?.focus();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dashboardMenuOpen]);

  function closeNavigation() {
    setMobileOpen(false);
    setDashboardMenuOpen(false);
    setMobileDashboardMenuOpen(false);
  }

  function handleHomeClick(event: ReactMouseEvent<HTMLAnchorElement>) {
    closeNavigation();
    if (pathname !== "/") return;

    event.preventDefault();
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    window.dispatchEvent(new Event(HOME_REPLAY_EVENT));

    if (!reduceMotion) {
      void homeLinkAnimation.start({
        x: [0, -3, 3, -2, 0],
        y: [0, 4, -2, 0],
        rotate: [0, -4, 4, -3, 0],
        transition: { duration: 0.48, ease: motionEasings.standard },
      });
    }
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      closeNavigation();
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
  const navLinks: HeaderNavLink[] = [
    NAV_LINKS[0],
    ...(dashboard !== null && user !== null
      ? [
          {
            ...dashboard,
            subLinks: ROLE_LINKS[user.role]
              .filter(({ href }) => href !== dashboard.href)
              .map(({ href, label }) => ({ href, label })),
          },
        ]
      : []),
    NAV_LINKS[1],
    ...(user !== null && (user.role === "buyer" || user.role === "seller")
      ? [{ href: "/orders", label: "Orders" }]
      : []),
  ];
  const cartCount = cart?.itemCount ?? 0;
  const showCart = user?.role === "buyer" || user?.role === "seller";

  return (
    <header className="sticky top-0 z-header border-b border-default bg-canvas">
      <div className="container-page flex h-14 items-center justify-between gap-4 lg:h-16">
        <div className="flex min-w-0 items-center gap-6 xl:gap-8">
          <Link
            href="/"
            aria-label="PixelMart home"
            onClick={handleHomeClick}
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
                isPathActive(pathname, link.href) ||
                link.subLinks?.some((subLink) =>
                  isPathActive(pathname, subLink.href),
                ) === true;
              const linkClass = cn(
                "relative inline-flex h-16 items-center rounded-sm text-label transition-colors duration-(--pm-motion-fast) ease-standard after:absolute after:bottom-0 after:left-0 after:h-0.5 after:transition-[width] after:duration-(--pm-motion-base) after:ease-standard hover:text-foreground",
                active
                  ? "text-foreground after:w-full after:bg-action-primary"
                  : "text-secondary after:w-0 after:bg-transparent",
                focusRing,
              );

              if (link.subLinks !== undefined) {
                return (
                  <div
                    key={link.href}
                    className="relative h-16"
                    onMouseEnter={() => setDashboardMenuOpen(true)}
                    onMouseLeave={(event) => {
                      if (
                        !event.currentTarget.contains(document.activeElement)
                      ) {
                        setDashboardMenuOpen(false);
                      }
                    }}
                    onFocus={() => setDashboardMenuOpen(true)}
                    onBlur={(event) => {
                      const nextTarget = event.relatedTarget;
                      if (
                        !(nextTarget instanceof Node) ||
                        !event.currentTarget.contains(nextTarget)
                      ) {
                        setDashboardMenuOpen(false);
                      }
                    }}
                  >
                    <Link
                      ref={dashboardTriggerRef}
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      aria-expanded={dashboardMenuOpen}
                      aria-controls="dashboard-desktop-submenu"
                      onClick={closeNavigation}
                      className={cn(linkClass, "gap-1.5")}
                    >
                      {link.label}
                      <ChevronDown
                        aria-hidden="true"
                        className={cn(
                          "size-4 text-secondary transition-transform duration-(--pm-motion-fast)",
                          dashboardMenuOpen && "rotate-180",
                        )}
                      />
                    </Link>
                    <AnimatePresence>
                      {dashboardMenuOpen && (
                        <motion.div
                          id="dashboard-desktop-submenu"
                          initial={
                            reduceMotion ? false : { opacity: 0, y: -8 }
                          }
                          animate={{ opacity: 1, y: 0 }}
                          exit={
                            reduceMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: -6 }
                          }
                          transition={
                            reduceMotion
                              ? { duration: 0 }
                              : motionTransitions.fast
                          }
                          className="absolute left-0 top-full z-dropdown w-64 pt-2"
                        >
                          <div className="rounded-sm border border-default bg-surface p-2 shadow-md">
                            <nav aria-label={`${link.label} links`}>
                              {link.subLinks.map((subLink) => (
                                <Link
                                  key={subLink.href}
                                  href={subLink.href}
                                  aria-current={
                                    isPathActive(pathname, subLink.href)
                                      ? "page"
                                      : undefined
                                  }
                                  onClick={closeNavigation}
                                  className="flex min-h-11 items-center rounded-sm px-3 text-body-sm text-foreground hover:bg-raised focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus-ring"
                                >
                                  {subLink.label}
                                </Link>
                              ))}
                            </nav>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              }

              const item = (
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  onClick={
                    link.href === "/" ? handleHomeClick : closeNavigation
                  }
                  className={linkClass}
                >
                  {link.label}
                </Link>
              );

              return link.href === "/" ? (
                <motion.div
                  key={link.href}
                  animate={homeLinkAnimation}
                  className="flex h-16 items-center"
                >
                  {item}
                </motion.div>
              ) : (
                <div key={link.href} className="flex h-16 items-center">
                  {item}
                </div>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => openAssistant()}
            className={cn(
              "hidden h-11 items-center gap-2 rounded-sm border border-strong bg-raised px-3 text-label text-foreground transition-colors duration-(--pm-motion-fast) ease-standard hover:bg-inset md:inline-flex",
              focusRing,
            )}
          >
            <Sparkles
              aria-hidden="true"
              className="size-4 text-info"
              strokeWidth={1.75}
            />
            <span>Ask AI</span>
          </button>
          <Link
            href="/products"
            aria-label="Search products"
            onClick={closeNavigation}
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
              onClick={closeNavigation}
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
                  <ProfileAvatar
                    image={user.image}
                    name={accountName}
                    className="size-7 text-meta"
                  />
                  <span className="max-w-32 truncate">{accountName}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className="size-4 text-secondary transition-transform group-open:rotate-180"
                  />
                </summary>
                <div className="pm-dropdown-panel absolute right-0 top-full z-dropdown mt-2 w-64 rounded-sm border border-default bg-surface p-2 shadow-md">
                  <p className="truncate px-3 py-2 text-meta text-secondary">
                    {user.email}
                  </p>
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
            onClick={() => {
              if (mobileOpen) setMobileDashboardMenuOpen(false);
              setMobileOpen((open) => !open);
            }}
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
            <button
              type="button"
              onClick={() => {
                closeNavigation();
                openAssistant();
              }}
              className={cn(
                "mb-3 inline-flex min-h-12 w-full items-center gap-2.5 rounded-sm bg-action-primary px-4 text-button text-action-foreground transition-colors duration-(--pm-motion-fast) ease-standard hover:bg-action-primary-hover active:bg-action-primary-active",
                focusRing,
              )}
            >
              <Sparkles
                aria-hidden="true"
                className="size-4"
                strokeWidth={1.75}
              />
              Ask AI
            </button>
            {navLinks.map((link) => {
              const active =
                isPathActive(pathname, link.href) ||
                link.subLinks?.some((subLink) =>
                  isPathActive(pathname, subLink.href),
                ) === true;
              const linkClass = cn(
                "flex min-h-12 items-center rounded-sm border-l-2 px-3 text-label transition-colors duration-(--pm-motion-fast) hover:bg-raised",
                active
                  ? "border-action-primary bg-raised text-foreground"
                  : "border-transparent text-secondary",
                focusRing,
              );

              if (link.subLinks !== undefined) {
                return (
                  <div key={link.href}>
                    <div className="flex items-center">
                      <Link
                        href={link.href}
                        aria-current={active ? "page" : undefined}
                        onClick={closeNavigation}
                        className={cn(linkClass, "min-w-0 flex-1")}
                      >
                        {link.label}
                      </Link>
                      <button
                        type="button"
                        aria-label={`${mobileDashboardMenuOpen ? "Hide" : "Show"} ${link.label} links`}
                        aria-expanded={mobileDashboardMenuOpen}
                        aria-controls="dashboard-mobile-submenu"
                        onClick={() =>
                          setMobileDashboardMenuOpen((open) => !open)
                        }
                        className={cn(
                          "inline-flex size-11 shrink-0 items-center justify-center rounded-sm text-secondary hover:bg-raised hover:text-foreground",
                          focusRing,
                        )}
                      >
                        <ChevronDown
                          aria-hidden="true"
                          className={cn(
                            "size-4 transition-transform duration-(--pm-motion-fast)",
                            mobileDashboardMenuOpen && "rotate-180",
                          )}
                        />
                      </button>
                    </div>
                    <motion.div
                      id="dashboard-mobile-submenu"
                      initial={false}
                      animate={
                        mobileDashboardMenuOpen
                          ? { height: "auto", opacity: 1 }
                          : { height: 0, opacity: 0 }
                      }
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : motionTransitions.fast
                      }
                      aria-hidden={!mobileDashboardMenuOpen}
                      inert={!mobileDashboardMenuOpen}
                      className="overflow-hidden"
                    >
                      <nav
                        aria-label={`${link.label} links`}
                        className="ml-3 border-l border-subtle py-1 pl-2"
                      >
                        {link.subLinks.map((subLink) => (
                          <Link
                            key={subLink.href}
                            href={subLink.href}
                            aria-current={
                              isPathActive(pathname, subLink.href)
                                ? "page"
                                : undefined
                            }
                            onClick={closeNavigation}
                            className="flex min-h-11 items-center rounded-sm px-3 text-body-sm text-secondary hover:bg-raised hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus-ring"
                          >
                            {subLink.label}
                          </Link>
                        ))}
                      </nav>
                    </motion.div>
                  </div>
                );
              }

              const item = (
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  onClick={
                    link.href === "/" ? handleHomeClick : closeNavigation
                  }
                  className={linkClass}
                >
                  {link.label}
                </Link>
              );

              return link.href === "/" ? (
                <motion.div key={link.href} animate={homeLinkAnimation}>
                  {item}
                </motion.div>
              ) : (
                <div key={link.href}>{item}</div>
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
