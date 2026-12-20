import type { OrderStatus } from "@/types/order";

export type PaymentReturnState =
  | "pending"
  | "success"
  | "failed"
  | "expired";

export function getPaymentReturnState(
  order: OrderStatus | null,
): PaymentReturnState {
  if (order === null) return "pending";
  if (
    order.status === "paid" &&
    order.paymentStatus === "paid" &&
    order.fulfilled &&
    order.fulfillmentStatus === "fulfilled"
  ) {
    return "success";
  }
  if (order.status === "failed" && order.paymentStatus === "failed") {
    return "failed";
  }
  if (order.status === "expired" && order.paymentStatus === "expired") {
    return "expired";
  }
  return "pending";
}
