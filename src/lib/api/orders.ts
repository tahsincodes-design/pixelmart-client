import { api } from "@/lib/api/client";
import type { PaginationMeta } from "@/lib/api/client";
import type { OrderStatus, OrderView } from "@/types/order";

export function getOrderStatus(orderId: string): Promise<OrderStatus> {
  return api.get<OrderStatus>(
    `/orders/${encodeURIComponent(orderId)}/payment-status`,
    { authenticated: true },
  );
}

/**
 * `POST /api/v1/orders/:id/reconcile` — asks the server to verify the stored
 * Stripe Checkout Session and idempotently fulfill the order. The browser
 * `sessionId` from the return URL is only a hint checked against the stored id.
 */
export function reconcileOrderPayment(
  orderId: string,
  sessionId?: string | null,
): Promise<OrderStatus> {
  return api.post<OrderStatus>(
    `/orders/${encodeURIComponent(orderId)}/reconcile`,
    {
      body: sessionId ? { sessionId } : {},
      authenticated: true,
    },
  );
}

export type OrderListQuery = {
  page: number;
  limit: number;
  status?: OrderStatus["status"];
};

export function getOrders(
  query: OrderListQuery,
  options: { signal?: AbortSignal } = {},
): Promise<{ data: OrderView[]; meta: PaginationMeta }> {
  return api.getCollection<OrderView[]>(
    "/orders",
    { authenticated: true, query, signal: options.signal },
  );
}

export function getOrder(
  orderId: string,
  options: { signal?: AbortSignal } = {},
): Promise<OrderView> {
  return api.get<OrderView>(`/orders/${encodeURIComponent(orderId)}`, {
    authenticated: true,
    signal: options.signal,
  });
}
