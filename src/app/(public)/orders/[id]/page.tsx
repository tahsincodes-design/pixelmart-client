import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { OrderDetail } from "@/components/orders/order-detail";

export const metadata: Metadata = {
  title: "Order details",
  description: "Review your PixelMart order and payment information.",
};

type OrderPageProps = {
  params: Promise<{ id: string }>;
};

export default async function OrderPage({ params }: OrderPageProps) {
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
