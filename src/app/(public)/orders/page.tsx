import type { Metadata } from "next";
import { Suspense } from "react";
import { ProtectedRoute } from "@/components/auth/protected-route";
import {
  OrderHistory,
  OrderHistoryLoading,
} from "@/components/orders/order-history";

export const metadata: Metadata = {
  title: "Your orders",
  description: "Review your PixelMart purchases and payment status.",
};

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <main
          id="main-content"
          className="container-page py-10 sm:py-14 lg:py-16"
        >
          <div className="max-w-5xl">
            <div className="pm-skeleton h-12 w-64 rounded-sm bg-raised" />
            <OrderHistoryLoading />
          </div>
        </main>
      }
    >
      <ProtectedRoute
        pathname="/orders"
        title="Your orders"
        allowedRoles={["buyer", "seller"]}
      >
        <OrderHistory />
      </ProtectedRoute>
    </Suspense>
  );
}
