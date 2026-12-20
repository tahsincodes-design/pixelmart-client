import type { OrderView } from "@/types/order";

export type OrderStatusPresentation = {
  label: string;
  tone: "success" | "warning" | "danger" | "neutral";
  complete: boolean;
};

export function getOrderStatusPresentation(
  order: Pick<OrderView, "status" | "paymentStatus" | "fulfilled">,
): OrderStatusPresentation {
  if (order.status === "failed" || order.paymentStatus === "failed") {
    return { label: "Payment failed", tone: "danger", complete: false };
  }
  if (order.status === "expired" || order.paymentStatus === "expired") {
    return { label: "Checkout expired", tone: "neutral", complete: false };
  }
  if (order.status === "paid" && order.paymentStatus === "paid") {
    return order.fulfilled
      ? { label: "Paid", tone: "success", complete: true }
      : { label: "Preparing access", tone: "warning", complete: false };
  }
  return { label: "Payment pending", tone: "warning", complete: false };
}
