import { api } from "@/lib/api/client";
import type { ApiRequestOptions } from "@/lib/api/client";

export type PaidSubscriptionPlan = "pro" | "premium";
export type SubscriptionPlanKey = "free" | PaidSubscriptionPlan;

export interface SellerSubscriptionOverview {
  plan: SubscriptionPlanKey | string;
  status: string;
  pendingPlan?: PaidSubscriptionPlan | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  usage: { month: string; used: number; limit: number; remaining: number };
  plans: {
    free: { monthlyListingLimit: number };
    pro: {
      monthlyListingLimit: number;
      monthlyPriceMinor: number;
      currency: string;
      benefits: readonly string[];
    };
    premium: {
      monthlyListingLimit: number;
      monthlyPriceMinor: number;
      currency: string;
      benefits: readonly string[];
    };
  };
  billingHistory: Array<{
    stripeInvoiceId?: string;
    amountPaid?: number;
    currency?: string;
    status?: string;
    createdAt?: string;
  }>;
}

export interface SubscriptionsApi {
  get<T>(path: string, options?: ApiRequestOptions): Promise<T>;
  post<T>(
    path: string,
    options?: Omit<ApiRequestOptions, "method">,
  ): Promise<T>;
}

/**
 * Seller subscription API helpers. These endpoints only read or mutate the
 * seller's plan/billing state; they never read, add to or clear the buyer cart.
 */
export function getSellerSubscription(
  client: SubscriptionsApi = api,
): Promise<SellerSubscriptionOverview> {
  return client.get<SellerSubscriptionOverview>("/seller/subscription/me", {
    authenticated: true,
  });
}

export function confirmSellerSubscription(
  sessionId: string | null | undefined,
  client: SubscriptionsApi = api,
): Promise<SellerSubscriptionOverview> {
  return client.post<SellerSubscriptionOverview>(
    "/seller/subscription/confirm",
    {
      body: sessionId ? { sessionId } : {},
      authenticated: true,
    },
  );
}

export function createSellerSubscriptionCheckout(
  plan: PaidSubscriptionPlan,
  client: SubscriptionsApi = api,
): Promise<{ checkoutUrl: string | null }> {
  return client.post<{ checkoutUrl: string | null }>(
    "/seller/subscription/checkout",
    {
      body: { plan },
      authenticated: true,
    },
  );
}

export function cancelSellerSubscription(
  client: SubscriptionsApi = api,
): Promise<{ cancelAtPeriodEnd: boolean }> {
  return client.post<{ cancelAtPeriodEnd: boolean }>(
    "/seller/subscription/cancel",
    {
      body: {},
      authenticated: true,
    },
  );
}
