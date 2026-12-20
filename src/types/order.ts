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
  productId: string;
  productSlug: string;
  title: string;
  quantity: number;
  unitPriceMinor: number;
  lineTotalMinor: number;
  currency: string;
  downloadAvailable: boolean;
}

export interface OrderView extends Omit<OrderStatus, "amountMinor"> {
  items: OrderItemSnapshot[];
  subtotalMinor: number;
  totalMinor: number;
  createdAt: string;
}
