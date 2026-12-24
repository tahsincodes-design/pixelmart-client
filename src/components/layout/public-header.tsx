"use client";

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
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
import { useAuthSession } from "@/components/providers/auth-provider";
import { useCart } from "@/components/providers/cart-provider";
import { useShoppingAssistant } from "@/components/providers/shopping-assistant-provider";
import { Button } from "@/components/ui/button";
import { ROLE_DASHBOARD } from "@/features/auth/role-links";
import { HOME_REPLAY_EVENT } from "@/features/home/home-replay";
import { signOut } from "@/lib/auth/client";
import { motionEasings } from "@/styles/motion";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";

type HeaderNavLink = {
  href: string;
  label: string;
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
  const [signingOut, setSigningOut] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const accountMenuRef = useRef<HTMLDetailsElement>(null);
  const homeLinkAnimation = useAnimationControls();

  useEffect(() => {
    let frame = 0;
    let lastState = false;
    const updateScrollState = () => {
      if (frame !== 0) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const nextState = window.scrollY > 24;
        if (nextState !== lastState) {
          lastState = nextState;
          setScrolled(nextState);
        }
      });
    };
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateScrollState);
      if (frame !== 0) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      const menu = accountMenuRef.current;
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) {
        menu.open = false;
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      const menu = accountMenuRef.current;
      if (event.key === "Escape" && menu?.open) {
        menu.open = false;
        menu.querySelector("summary")?.focus();
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  function closeNavigation() {
    setMobileOpen(false);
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
            href: dashboard.href,
            label: "Dashboard",
          },
        ]
      : []),
    ...(user === null || user.role === "buyer" ? [NAV_LINKS[1]] : []),
    ...(user?.role === "buyer"
      ? [{ href: "/orders", label: "Orders" }]
      : []),
  ];
  const cartCount = cart?.itemCount ?? 0;
  const showCart = user?.role === "buyer";

  return (
    <div className="pointer-events-none sticky top-3 z-50 px-3 sm:px-4">
    <header className="pointer-events-auto mx-auto max-w-6xl rounded-2xl border border-[#26344A] bg-[#0B1426] shadow-[0_8px_24px_rgba(0,0,0,0.28)] transition-[height,border-radius] duration-200">
      <div className={cn("flex items-center justify-between gap-3 px-4 transition-[height] duration-200", scrolled ? "h-12" : "h-14")}>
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

          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            {navLinks.map((link) => {
              const active = isPathActive(pathname, link.href);
              const linkClass = cn(
                "relative isolate inline-flex h-12 items-center rounded-xl px-3 text-label transition-colors duration-(--pm-motion-fast) ease-standard hover:text-[var(--foreground)]",
                active
                  ? "text-[var(--foreground-bright)]"
                  : "text-[var(--accent-blush)]",
                focusRing,
              );

              const item = (
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  onClick={
                    link.href === "/" ? handleHomeClick : closeNavigation
                  }
                  className={linkClass}
                >
                  {active && <motion.div layoutId="nav-active-pill" className="absolute inset-1 z-0 rounded-lg border border-[var(--border-gold)] bg-[var(--primary)]" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
                  <span className="relative z-10">{link.label}</span>
                </Link>
              );

              return link.href === "/" ? (
                <motion.div
                  key={link.href}
                  animate={homeLinkAnimation}
                  className="flex h-12 items-center"
                >
                  {item}
                </motion.div>
              ) : (
                <div key={link.href} className="flex h-12 items-center">
                  {item}
                </div>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          {(user === null || user.role === "buyer") && (
            <button
              type="button"
              onClick={() => openAssistant()}
              className={`ask-ai-pill hidden h-9 items-center gap-2 rounded-full border border-[rgba(245,230,200,0.35)] bg-[#5C1E22] px-3 text-label text-[#F7E8CC] transition-colors duration-(--pm-motion-fast) ease-standard hover:bg-[#73252B] md:inline-flex ${focusRing}`}
            >
              <Sparkles
                aria-hidden="true"
                className="size-4 text-[#F7E8CC]"
                strokeWidth={1.75}
              />
              <span>Ask AI</span>
            </button>
          )}
          {(user === null || user.role === "buyer") && (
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
          )}
          {showCart && (
            <Link
              href="/cart"
              aria-current={pathname === "/cart" ? "page" : undefined}
              aria-label={`Shopping cart${cartCount > 0 ? `, ${cartCount} ${cartCount === 1 ? "item" : "items"}` : ""}`}
              onClick={closeNavigation}
              className={cn(
                "relative inline-flex h-9 min-w-9 items-center justify-center gap-2 rounded-xl px-2 text-[var(--accent-blush)] transition-colors duration-(--pm-motion-fast) hover:bg-[var(--card-elevated)] hover:text-[var(--foreground)] sm:px-3",
                focusRing,
              )}
            >
              <ShoppingCart aria-hidden="true" className="size-5" strokeWidth={1.75} />
              <span className="hidden text-label sm:inline">Cart</span>
              {user !== null && cartCount > 0 && (
                <span className="min-w-5 rounded-full border border-[var(--border-gold)] bg-[var(--primary)] px-1 text-center font-mono text-meta font-semibold leading-5 tabular-nums text-[var(--foreground-bright)]">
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
              <details ref={accountMenuRef} className="group relative">
                <summary
                  className={cn(
                    "flex h-9 cursor-pointer list-none items-center gap-2 rounded-xl px-3 text-label text-[var(--foreground)] transition-colors duration-(--pm-motion-fast) hover:bg-[var(--card-elevated)] [&::-webkit-details-marker]:hidden",
                    focusRing,
                  )}
                >
                  <ProfileAvatar
                    image={user.image}
                    name={accountName}
                    className="size-7 border-2 border-[#102235] text-meta"
                  />
                  <span className="max-w-32 truncate">{accountName}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className="size-4 text-secondary transition-transform group-open:rotate-180"
                  />
                </summary>
                <div className="pm-dropdown-panel absolute right-0 top-full z-[80] mt-2 w-64 rounded-xl border border-[#F5E6C8]/25 bg-[#0D1C2E] p-2 text-[#F5E6C8] shadow-2xl backdrop-blur-md [html[data-theme=light]_&]:border-[#163021]/[0.16] [html[data-theme=light]_&]:bg-white [html[data-theme=light]_&]:text-[#163021]">
                  <p className="mb-1 truncate border-b border-[#D7A89C]/15 px-3 py-2 text-xs text-[#D4B4A7]">
                    {user.email}
                  </p>
                  <Link
                    href="/profile"
                    className="flex min-h-11 items-center rounded-lg px-3 py-2 text-body-sm text-[#F5E6C8] hover:bg-[#5C1E22] hover:text-[#FFF1D6] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus-ring [html[data-theme=light]_&]:text-[#163021] [html[data-theme=light]_&]:hover:text-[#FFF1D6]"
                  >
                    Your profile
                  </Link>
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={() => void handleSignOut()}
                    className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-body-sm text-[#F5E6C8] hover:bg-[#5C1E22] hover:text-[#FFF1D6] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus-ring disabled:opacity-60 [html[data-theme=light]_&]:text-[#163021] [html[data-theme=light]_&]:hover:text-[#FFF1D6]"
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
          className="pm-mobile-navigation mt-2 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-2xl border border-[#26344A] bg-[#0B1426] shadow-[0_8px_24px_rgba(0,0,0,0.28)] lg:hidden"
        >
          <div className="container-page flex flex-col py-3">
            {(user === null || user.role === "buyer") && (
              <button
                type="button"
                onClick={() => {
                  closeNavigation();
                  openAssistant();
                }}
                className={`mb-3 inline-flex min-h-12 w-full items-center gap-2.5 rounded-sm bg-action-primary px-4 text-button text-action-foreground transition-colors duration-(--pm-motion-fast) ease-standard hover:bg-action-primary-hover active:bg-action-primary-active ${focusRing}`}
              >
                <Sparkles
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={1.75}
                />
                Ask AI
              </button>
            )}
            {navLinks.map((link) => {
              const active = isPathActive(pathname, link.href);
              const linkClass = cn(
                "flex min-h-12 items-center rounded-sm border-l-2 px-3 text-label transition-colors duration-(--pm-motion-fast) hover:bg-raised",
                active
                  ? "border-action-primary bg-raised text-foreground"
                  : "border-transparent text-secondary",
                focusRing,
              );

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
    </div>
  );
}
