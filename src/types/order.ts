export type OrderPaymentState = "pending" | "paid" | "failed" | "expired";

export interface OrderStatus {
  orderId: string;
  orderNumber: string;
  status: OrderPaymentState;
  paymentStatus: OrderPaymentState | null;
  fulfillmentStatus: "pending" | "fulfilled";
  fulfilled: boolean;
  amountMinor: number;
  currency: string;
  paidAt: string | null;
}
