import type { Metadata } from "next";
import { Suspense } from "react";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { CheckoutView } from "@/components/checkout/checkout-view";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Review your digital product order before secure payment.",
};

function CheckoutLoading() {
  return (
    <main
      id="main-content"
      role="status"
      aria-busy="true"
      className="container-page py-10 lg:py-14"
    >
      <span className="sr-only">Checking your session and loading checkout…</span>
      <div className="pm-skeleton h-12 w-64 rounded-sm bg-raised" />
      <div className="mt-8 max-w-3xl space-y-4">
        <div className="pm-skeleton h-28 rounded-sm bg-raised" />
        <div className="pm-skeleton h-28 rounded-sm bg-raised" />
      </div>
    </main>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<CheckoutLoading />}>
      <ProtectedRoute
        pathname="/checkout"
        title="Checkout"
        allowedRoles={["buyer", "seller"]}
      >
        <CheckoutView />
      </ProtectedRoute>
    </Suspense>
  );
}
