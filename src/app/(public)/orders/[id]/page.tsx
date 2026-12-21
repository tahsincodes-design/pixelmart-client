import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ProtectedRoute, ProtectedRouteLoading } from "@/components/auth/protected-route";
import { OrderDetail } from "@/components/orders/order-detail";

export const metadata: Metadata = {
  title: "Order details",
  description: "Review your PixelMart order and payment information.",
};

type OrderPageProps = {
  params: Promise<{ id: string }>;
};

async function OrderPageContent({ params }: OrderPageProps) {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  const orderId = id.toLowerCase();

  return (
    <ProtectedRoute
      pathname={`/orders/${orderId}`}
      title="Order details"
      allowedRoles={["buyer", "seller"]}
    >
      <OrderDetail orderId={orderId} />
    </ProtectedRoute>
  );
}

export default function OrderPage({ params }: OrderPageProps) {
  return (
    <Suspense fallback={<ProtectedRouteLoading />}>
      <OrderPageContent params={params} />
    </Suspense>
  );
}
