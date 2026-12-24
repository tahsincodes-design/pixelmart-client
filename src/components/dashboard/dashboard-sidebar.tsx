"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  Boxes,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Download,
  FileLock2,
  Home,
  LogOut,
  Menu,
  Package,
  Plus,
  ShieldCheck,
  ShoppingCart,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuthSession } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { signOut, type UserRole } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

type DashboardLink = {
  href: string;
  label: string;
  icon: typeof Home;
};

export const ROLE_LINKS: Record<UserRole, DashboardLink[]> = {
  buyer: [
    { href: "/dashboard/buyer", label: "Overview", icon: Home },
    { href: "/cart", label: "Shopping Cart", icon: ShoppingCart },
    { href: "/orders", label: "My Orders", icon: Package },
    { href: "/orders#orders-results", label: "My Downloads", icon: Download },
    { href: "/dashboard/buyer#seller-application", label: "Become a Seller", icon: Plus },
    { href: "/profile", label: "Profile", icon: UserRound },
  ],
  seller: [
    { href: "/dashboard/seller", label: "Overview", icon: Home },
    { href: "/dashboard/seller#seller-products", label: "My Products", icon: Boxes },
    { href: "/dashboard/seller#add-product", label: "Add Product", icon: Plus },
    { href: "/dashboard/seller#seller-status", label: "Product Status", icon: BadgeCheck },
    { href: "/dashboard/seller#deliverables", label: "Deliverables", icon: FileLock2 },
    { href: "/dashboard/seller/subscription", label: "Plan and listings", icon: BadgeCheck },
    { href: "/profile", label: "Profile", icon: UserRound },
  ],
  admin: [
    { href: "/dashboard/admin", label: "Overview", icon: Home },
    { href: "/dashboard/admin?status=all#review-queue", label: "Product Moderation", icon: ShieldCheck },
    {
      href: "/dashboard/admin?status=pending_review#review-queue",
      label: "Pending Reviews",
      icon: ClipboardCheck,
    },
    { href: "/dashboard/admin#seller-applications", label: "Seller Applications", icon: UserRound },
    { href: "/dashboard/admin/categories", label: "Categories", icon: Boxes },
    { href: "/profile", label: "Profile", icon: UserRound },
  ],
};

function isLinkActive(
  href: string,
  pathname: string,
  search: string,
  hash: string,
): boolean {
  const target = new URL(href, "https://pixelmart.invalid");
  if (target.pathname !== pathname) return false;
  if (target.searchParams.toString() !== search) return false;
  if (target.hash !== "") return target.hash === hash;
  return hash === "";
}

function SidebarLinks({
  role,
  pathname,
  search,
  hash,
  collapsed,
  onNavigate,
}: {
  role: UserRole;
  pathname: string;
  search: string;
  hash: string;
  collapsed: boolean;
  onNavigate: () => void;
}) {
  return (
    <nav aria-label="Dashboard" className="grid gap-1">
      {ROLE_LINKS[role].map(({ href, label, icon: Icon }) => {
        const active = isLinkActive(href, pathname, search, hash);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            title={collapsed ? label : undefined}
            onClick={onNavigate}
            className={cn(
              "flex min-h-9 items-center gap-3 border-l-2 px-3 text-xs transition-colors duration-(--pm-motion-fast) focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus-ring sm:text-[13px]",
              active
                ? "border-[#D4B67B] bg-[#5C1E22] font-medium text-[#E4CCA0] hover:bg-[#5C1E22]"
                : "border-transparent text-[#D7A89C] hover:bg-[#5C1E22]/70 hover:text-[#E4CCA0]",
              collapsed && "justify-center px-2",
            )}
          >
            <Icon aria-hidden="true" className="size-4 shrink-0" />
            {!collapsed && <span>{label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function DashboardSidebar({ role }: { role: UserRole }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const router = useRouter();
  const { user } = useAuthSession();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hash, setHash] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const roleLabel = role.charAt(0).toUpperCase() + role.slice(1);
  const userName = user?.name.trim() || "Account";
  const seller = role === "seller";
  const initials = userName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "S";

  useEffect(() => {
    const updateHash = () => setHash(window.location.hash);
    updateHash();
    window.addEventListener("hashchange", updateHash);
    return () => window.removeEventListener("hashchange", updateHash);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileOpen]);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      toast.success("You’re signed out.");
      router.replace("/login");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "We couldn’t sign you out. Try again.",
      );
      setSigningOut(false);
    }
  }

  return (
    <>
      <div className="pm-dark-chrome flex items-center justify-between border-b border-[var(--border-gold)]/25 bg-[#3E1418]/95 px-gutter py-3 lg:hidden">
        <div className="min-w-0">
          <p className="truncate text-label font-medium text-foreground">{userName}</p>
          <p className="text-meta text-secondary">{roleLabel} account</p>
        </div>
        <Button
          type="button"
          variant="outline"
          aria-expanded={mobileOpen}
          aria-controls="dashboard-mobile-navigation"
          aria-label={mobileOpen ? "Close dashboard navigation" : "Open dashboard navigation"}
          onClick={() => setMobileOpen((open) => !open)}
          className="size-11 shrink-0 p-0"
        >
          {mobileOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </Button>
      </div>

      {mobileOpen && (
        <div className="pm-dark-chrome pm-dashboard-overlay fixed inset-0 z-overlay bg-overlay lg:hidden">
          <button
            type="button"
            className="absolute inset-0 size-full cursor-default"
            aria-label="Close dashboard navigation"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            id="dashboard-mobile-navigation"
            aria-label="Dashboard navigation"
            className="pm-dashboard-drawer relative flex h-full w-[min(20rem,85vw)] flex-col border-r border-[var(--border-gold)]/25 bg-[#3E1418]/95 p-4 shadow-md"
          >
            <div className="mb-5 flex items-center gap-3 border-b border-[var(--border-gold)]/20 pb-4 pr-12">
              <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#102235] bg-[#5C1E22] text-xs font-bold text-[#E4CCA0]">{seller ? initials : role === "admin" ? <ShieldCheck className="size-4" /> : <UserRound className="size-4" />}</span>
              <div className="min-w-0">
                <p className="truncate font-heading text-h4 font-semibold text-[var(--foreground)]">{userName}</p>
                <p className="mt-1 text-body-sm text-secondary">{roleLabel} account</p>
              </div>
            </div>
            <SidebarLinks
              role={role}
              pathname={pathname}
              search={search}
              hash={hash}
              collapsed={false}
              onNavigate={() => setMobileOpen(false)}
            />
            <div className="mt-auto border-t border-subtle pt-3">
              <button
                type="button"
                disabled={signingOut}
                onClick={() => void handleSignOut()}
                className="flex min-h-11 w-full items-center gap-3 px-3 text-left text-body-sm text-secondary hover:bg-raised hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus-ring disabled:opacity-60"
              >
                <LogOut aria-hidden="true" className="size-4" />
                {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
          </aside>
        </div>
      )}

      <aside
        aria-label="Dashboard navigation"
        className={cn(
          "pm-dark-chrome sticky top-[var(--pm-header-height)] hidden h-[calc(100svh-var(--pm-header-height))] shrink-0 flex-col border-r transition-[width] duration-(--pm-motion-base) ease-standard lg:flex",
          "border-[var(--border-gold)]/25 bg-[#3E1418]/95",
          collapsed ? "w-20" : seller ? "w-[220px]" : "w-sidebar",
        )}
      >
        <div
          className={cn(
            "flex min-h-[68px] items-center gap-3 border-b px-3",
            "border-[var(--border-gold)]/20 bg-[linear-gradient(120deg,rgba(16,34,53,0.72),rgba(92,30,34,0.55))]",
            collapsed && "justify-center px-2",
          )}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#102235] bg-[#5C1E22] text-xs font-bold text-[#E4CCA0]">
            {seller ? initials : role === "admin" ? (
              <ShieldCheck aria-hidden="true" className="size-4" />
            ) : (
              <UserRound aria-hidden="true" className="size-4" />
            )}
          </span>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-label font-medium text-foreground">{userName}</p>
              <p className="text-meta text-secondary">{roleLabel} account</p>
            </div>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <SidebarLinks
            role={role}
            pathname={pathname}
            search={search}
            hash={hash}
            collapsed={collapsed}
            onNavigate={() => undefined}
          />
        </div>
        <div className="border-t border-subtle p-3">
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Expand dashboard sidebar" : "Collapse dashboard sidebar"}
            className={cn(
              "mb-2 flex min-h-10 w-full items-center gap-3 px-3 text-body-sm text-secondary hover:bg-raised hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus-ring",
              collapsed && "justify-center px-2",
            )}
          >
            {collapsed ? (
              <ChevronRight aria-hidden="true" className="size-4" />
            ) : (
              <>
                <ChevronLeft aria-hidden="true" className="size-4" />
                <span>Collapse</span>
              </>
            )}
          </button>
          <button
            type="button"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
            title={collapsed ? "Sign out" : undefined}
            className={cn(
              "flex min-h-11 w-full items-center gap-3 px-3 text-left text-body-sm text-secondary hover:bg-raised hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus-ring disabled:opacity-60",
              collapsed && "justify-center px-2",
            )}
          >
            <LogOut aria-hidden="true" className="size-4 shrink-0" />
            {!collapsed && <span>{signingOut ? "Signing out…" : "Sign out"}</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
