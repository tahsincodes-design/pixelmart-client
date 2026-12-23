import Link from "next/link";
import { ArrowUpRight, CircleUserRound, Package, ShoppingCart } from "lucide-react";
import { DashboardAnalytics } from "@/components/dashboard/analytics-charts";
import { SellerApplicationPanel } from "@/features/seller/seller-application-panel";

const sections = [
  {
    href: "/cart",
    title: "Shopping cart",
    body: "Review products before checkout.",
    icon: ShoppingCart,
  },
  {
    href: "/orders",
    title: "Your orders",
    body: "View payment status and purchased downloads.",
    icon: Package,
  },
  {
    href: "/profile",
    title: "Your profile",
    body: "Review the account details you signed up with.",
    icon: CircleUserRound,
  },
] as const;

export function BuyerDashboard() {
  return (
    <main id="main-content" className="container-page py-10 sm:py-14 lg:py-16">
      <header className="max-w-measure">
        <p className="text-body-sm text-secondary">Your account</p>
        <h1 className="mt-2 font-heading text-display-l font-bold tracking-[-0.035em]">
          Buyer dashboard
        </h1>
        <p className="mt-4 text-body text-secondary">
          Pick up where you left off with your cart, purchases, and account.
        </p>
      </header>

      <DashboardAnalytics role="buyer" />
      <div id="seller-application" className="scroll-mt-24">
        <SellerApplicationPanel />
      </div>

      <ul className="mt-9 grid gap-4 md:grid-cols-3">
        {sections.map(({ href, title, body, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="group flex h-full min-h-48 flex-col rounded-sm border border-default bg-surface p-5 transition-colors duration-(--pm-motion-fast) hover:border-strong hover:bg-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring sm:p-6"
            >
              <span className="flex size-10 items-center justify-center border border-default bg-canvas text-secondary">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <span className="mt-5 flex items-center justify-between gap-3 font-heading text-h4 font-semibold text-foreground">
                {title}
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-secondary transition-transform duration-(--pm-motion-fast) group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transform-none"
                />
              </span>
              <span className="mt-2 text-body-sm text-secondary">{body}</span>
            </Link>
          </li>
        ))}
      </ul>

      <Link
        href="/products"
        className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-sm text-label text-link underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
      >
        Browse products
        <ArrowUpRight aria-hidden="true" className="size-4" />
      </Link>
    </main>
  );
}
