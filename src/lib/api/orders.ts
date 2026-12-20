import { api } from "@/lib/api/client";
import type { OrderStatus } from "@/types/order";

export function getOrderStatus(orderId: string): Promise<OrderStatus> {
  return api.get<OrderStatus>(
    `/orders/${encodeURIComponent(orderId)}/payment-status`,
    { authenticated: true },
  );
}
