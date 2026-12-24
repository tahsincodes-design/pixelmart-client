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
    <main id="main-content" className="container-page py-8 sm:py-10 lg:py-12">
      <header className="max-w-measure">
        <p className="text-body-sm text-secondary">Your account</p>
        <h1 className="mt-2 font-heading text-3xl font-bold tracking-[-0.035em] sm:text-4xl">
          Buyer dashboard
        </h1>
        <p className="mt-3 text-sm text-secondary">
          Pick up where you left off with your cart, purchases, and account.
        </p>
      </header>

      <DashboardAnalytics role="buyer" />
      <div id="seller-application" className="scroll-mt-24">
        <SellerApplicationPanel />
      </div>

      <ul className="mt-7 grid gap-3 md:grid-cols-3">
        {sections.map(({ href, title, body, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="group flex h-full min-h-40 flex-col rounded-xl border border-[var(--border)] pm-dark-chrome bg-[#102235]/90 p-3.5 transition-[border-color,background-color,transform] duration-(--pm-motion-fast) hover:-translate-y-0.5 hover:border-[var(--border-gold)] hover:bg-[#162E47] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring sm:p-4"
            >
              <span className="flex size-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[#5C1E22] text-[#D7A89C]">
                <Icon aria-hidden="true" className="size-4" />
              </span>
              <span className="mt-4 flex items-center justify-between gap-3 font-heading text-sm font-semibold text-[#E4CCA0]">
                {title}
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-[#D7A89C] transition-[color,transform] duration-(--pm-motion-fast) group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#D4B67B] motion-reduce:transform-none"
                />
              </span>
              <span className="mt-1.5 text-xs leading-relaxed text-[#BA8F84]">{body}</span>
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
