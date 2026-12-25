const CHECKOUT_SESSION_PATTERN = /^cs_[A-Za-z0-9_]+$/;

export const SUBSCRIPTION_RETURN_POLL_MS = 1_200;
export const MAX_SUBSCRIPTION_RETURN_POLLS = 8;

export interface SellerSubscriptionReturnState {
  returnedFromCheckout: boolean;
  cancelled: boolean;
  sessionId: string | null;
}

/**
 * Normalizes the seller subscription checkout return query. The Stripe session
 * id is only a lookup hint; the server verifies it against the stored checkout
 * session and Stripe before activating a plan.
 */
export function parseSellerSubscriptionReturn(
  search: string,
): SellerSubscriptionReturnState {
  const params = new URLSearchParams(search);
  const checkout = params.get("checkout");
  const rawSessionId = params.get("session_id");
  return {
    returnedFromCheckout: checkout === "returned",
    cancelled: checkout === "cancelled",
    sessionId:
      rawSessionId !== null && CHECKOUT_SESSION_PATTERN.test(rawSessionId)
        ? rawSessionId
        : null,
  };
}

/** Builds the seller dashboard redirect for Stripe subscription returns. */
export function sellerSubscriptionReturnPath(input: {
  outcome: "returned" | "cancelled";
  sessionId?: string | null;
}): string {
  const params = new URLSearchParams({ checkout: input.outcome });
  if (
    input.outcome === "returned" &&
    input.sessionId !== null &&
    input.sessionId !== undefined &&
    CHECKOUT_SESSION_PATTERN.test(input.sessionId)
  ) {
    params.set("session_id", input.sessionId);
  }
  return `/dashboard/seller/subscription?${params.toString()}`;
}

export function shouldPollSubscriptionReturn(
  status: string | null,
  attempts: number,
  maxAttempts = MAX_SUBSCRIPTION_RETURN_POLLS,
): boolean {
  return status !== "active" && attempts < maxAttempts;
}
