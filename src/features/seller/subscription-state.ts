import type { PaidSubscriptionPlan, SellerSubscriptionOverview, SubscriptionPlanKey } from "@/lib/api/subscriptions";

export type SubscriptionAction =
  | { type: "checkout"; plan: PaidSubscriptionPlan }
  | { type: "cancel" }
  | null;

export interface SubscriptionPlanCardState {
  plan: SubscriptionPlanKey;
  current: boolean;
  purchasedActive: boolean;
  label: string;
  disabled: boolean;
  loading: boolean;
}

type PlanSnapshot = Pick<
  SellerSubscriptionOverview,
  "plan" | "status" | "pendingPlan"
>;

/**
 * A paid plan is only "Purchased · Active" when the backend confirms it is
 * both the active plan and currently entitled. Pending/failed/cancelled or
 * expired plans must never render as purchased-active.
 */
export function isPurchasedActivePlan(
  data: Pick<SellerSubscriptionOverview, "plan" | "status">,
  plan: string,
): boolean {
  return (
    plan !== "free" &&
    data.plan.toLowerCase() === plan &&
    data.status === "active"
  );
}

/**
 * Derives each plan card's button and loading state from the active action so
 * only the plan currently being purchased shows a spinner or is disabled by
 * that action. Cancel loading is tracked independently from plan cards.
 */
export function getSubscriptionPlanCardState(
  data: PlanSnapshot,
  plan: SubscriptionPlanKey,
  action: SubscriptionAction,
): SubscriptionPlanCardState {
  const current = data.plan.toLowerCase() === plan;
  const purchasedActive = isPurchasedActivePlan(data, plan);
  const loading = action?.type === "checkout" && action.plan === plan;
  const disabled = plan === "free" || purchasedActive || loading;
  const label = purchasedActive
    ? "Purchased · Active"
    : plan === "free"
      ? "Free plan"
      : `Upgrade to ${plan}`;
  return { plan, current, purchasedActive, label, disabled, loading };
}

export function isCancelActionLoading(action: SubscriptionAction): boolean {
  return action?.type === "cancel";
}

export function subscriptionStatusNotice(
  data: PlanSnapshot,
): string | null {
  if (data.pendingPlan === null || data.pendingPlan === undefined) return null;
  if (data.status === "pending") {
    return `Confirming your ${data.pendingPlan} payment with Stripe. This page updates automatically.`;
  }
  if (data.status === "failed") {
    return `Your last ${data.pendingPlan} payment failed. No paid benefits were applied; you can try checkout again.`;
  }
  if (data.status === "expired") {
    return `Your last ${data.pendingPlan} checkout expired. No paid benefits were applied; you can try checkout again.`;
  }
  if (data.status === "cancelled") {
    return `Your ${data.pendingPlan} subscription was cancelled. Paid benefits ended with the cancellation.`;
  }
  return null;
}
