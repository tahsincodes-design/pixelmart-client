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

export interface OrderItemSnapshot {
  productSlug: string;
  title: string;
  quantity: number;
  unitPriceMinor: number;
  lineTotalMinor: number;
  currency: string;
}

export interface OrderView extends Omit<OrderStatus, "amountMinor"> {
  items: OrderItemSnapshot[];
  subtotalMinor: number;
  totalMinor: number;
  createdAt: string;
}
