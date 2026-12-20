export interface CheckoutSession {
  orderId: string;
  orderNumber: string;
  status: "pending";
  amountMinor: number;
  currency: string;
  checkoutUrl: string;
  expiresAt: string;
}

export interface CheckoutItemInput {
  productId: string;
  quantity: 1;
}
