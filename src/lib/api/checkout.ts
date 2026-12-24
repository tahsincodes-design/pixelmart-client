import { api } from "@/lib/api/client";
import type { CheckoutItemInput, CheckoutSession } from "@/types/checkout";

export function createCheckoutSession(
  items: CheckoutItemInput[],
  idempotencyKey: string,
  source: 'cart' | 'direct' = 'cart',
): Promise<CheckoutSession> {
  return api.post<CheckoutSession>("/checkout/sessions", {
    authenticated: true,
    headers: { "Idempotency-Key": idempotencyKey },
    body: { items, source },
  });
}
