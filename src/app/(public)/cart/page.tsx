import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ProtectedRouteStatus } from "@/components/auth/protected-page";
import { CartView } from "@/components/cart/cart-view";
import { getProtectedRouteAccess } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Your cart",
  description: "Review digital products saved to your PixelMart cart.",
};

type CartPageProps = {
  searchParams: Promise<{ buy?: string | string[] }>;
};

function CartPageLoading() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="container-page py-10 lg:py-14"
    >
      <span className="sr-only">Checking your session and loading your cart…</span>
      <div className="pm-skeleton h-12 w-56 rounded-sm bg-raised" />
      <div className="mt-8 max-w-3xl space-y-4">
        <div className="pm-skeleton h-32 rounded-sm bg-raised" />
        <div className="pm-skeleton h-32 rounded-sm bg-raised" />
      </div>
    </div>
  );
}

async function CartPageContent({ searchParams }: CartPageProps) {
  const params = await searchParams;
  const buyValue = Array.isArray(params.buy) ? params.buy[0] : params.buy;
  const buyProductId =
    buyValue !== undefined && /^[0-9a-f]{24}$/i.test(buyValue)
      ? buyValue.toLowerCase()
      : undefined;
  const nextPath =
    buyProductId === undefined
      ? "/cart"
      : `/cart?buy=${encodeURIComponent(buyProductId)}`;

  const access = await getProtectedRouteAccess(["buyer", "seller"]);
  if (access.status === "unauthenticated" || access.status === "expired") {
    const query = new URLSearchParams({ next: nextPath });
    if (access.status === "expired") query.set("expired", "1");
    redirect(`/login?${query.toString()}`);
  }
  if (access.status === "blocked" || access.status === "unavailable") {
    return <ProtectedRouteStatus status={access.status} />;
  }
  if (!access.authorized) {
    return (
      <main id="main-content" className="container-page py-16 sm:py-24">
        <section className="max-w-measure border-l-2 border-danger-border pl-5">
          <h1 className="font-heading text-h2 font-bold tracking-[-0.03em]">
            You don’t have access to this page.
          </h1>
          <p className="mt-4 text-body text-secondary">
            Admin accounts don’t have shopping or checkout access.
          </p>
          <Link
            href="/dashboard/admin"
            className="mt-6 inline-flex min-h-11 items-center text-label text-link underline-offset-4 hover:underline"
          >
            Go to your dashboard
          </Link>
        </section>
      </main>
    );
  }

  return <CartView buyProductId={buyProductId} />;
}

export default function CartPage(props: CartPageProps) {
  return (
    <Suspense fallback={<CartPageLoading />}>
      <CartPageContent {...props} />
    </Suspense>
  );
}
