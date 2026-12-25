import assert from "node:assert/strict";
import test from "node:test";
import {
  getSubscriptionPlanCardState,
  isCancelActionLoading,
  isPurchasedActivePlan,
  subscriptionStatusNotice,
} from "./subscription-state.ts";

const activePro = { plan: "pro", status: "active", pendingPlan: null };

test("only the active subscribed plan shows Purchased · Active and is disabled", () => {
  assert.equal(isPurchasedActivePlan(activePro, "pro"), true);
  assert.equal(isPurchasedActivePlan(activePro, "premium"), false);
  assert.equal(isPurchasedActivePlan(activePro, "free"), false);

  const pro = getSubscriptionPlanCardState(activePro, "pro", null);
  assert.deepEqual(pro, {
    plan: "pro",
    current: true,
    purchasedActive: true,
    label: "Purchased · Active",
    disabled: true,
    loading: false,
  });

  const premium = getSubscriptionPlanCardState(activePro, "premium", null);
  assert.equal(premium.current, false);
  assert.equal(premium.purchasedActive, false);
  assert.equal(premium.label, "Upgrade to premium");
  assert.equal(premium.disabled, false);
  assert.equal(premium.loading, false);

  const free = getSubscriptionPlanCardState(activePro, "free", null);
  assert.equal(free.current, false);
  assert.equal(free.disabled, true);
});

test("checkout loading is scoped to the plan being purchased", () => {
  const action = { type: "checkout", plan: "pro" };
  const pro = getSubscriptionPlanCardState(
    { plan: "free", status: "pending", pendingPlan: "pro" },
    "pro",
    action,
  );
  const premium = getSubscriptionPlanCardState(
    { plan: "free", status: "pending", pendingPlan: "pro" },
    "premium",
    action,
  );

  assert.equal(pro.loading, true);
  assert.equal(pro.disabled, true);
  assert.equal(premium.loading, false);
  assert.equal(premium.disabled, false);
  assert.equal(premium.label, "Upgrade to premium");
  assert.equal(isCancelActionLoading(action), false);
});

test("premium checkout does not mark the pro plan as loading or repurchased", () => {
  const action = { type: "checkout", plan: "premium" };
  const pro = getSubscriptionPlanCardState(
    { plan: "pro", status: "active", pendingPlan: null },
    "pro",
    action,
  );
  const premium = getSubscriptionPlanCardState(
    { plan: "pro", status: "active", pendingPlan: null },
    "premium",
    action,
  );
  assert.equal(pro.loading, false);
  assert.equal(pro.purchasedActive, true);
  assert.equal(pro.label, "Purchased · Active");
  assert.equal(premium.loading, true);
  assert.equal(premium.disabled, true);
  assert.equal(premium.purchasedActive, false);
});

test("cancel loading never puts a spinner or checkout lock on plan cards", () => {
  const action = { type: "cancel" };
  assert.equal(isCancelActionLoading(action), true);
  assert.equal(isCancelActionLoading(null), false);
  assert.equal(isCancelActionLoading({ type: "checkout", plan: "pro" }), false);

  const pro = getSubscriptionPlanCardState(activePro, "pro", action);
  const premium = getSubscriptionPlanCardState(activePro, "premium", action);
  assert.equal(pro.loading, false);
  assert.equal(pro.disabled, true);
  assert.equal(premium.loading, false);
  assert.equal(premium.disabled, false);
});

test("pending, failed, cancelled and expired plans never render as purchased-active", () => {
  for (const status of ["pending", "failed", "cancelled", "expired"]) {
    const data = { plan: "free", status, pendingPlan: "pro" };
    assert.equal(isPurchasedActivePlan(data, "pro"), false);
    const pro = getSubscriptionPlanCardState(data, "pro", null);
    assert.equal(pro.purchasedActive, false);
    assert.equal(pro.label, "Upgrade to pro");
    assert.equal(pro.disabled, false);
    assert.equal(pro.loading, false);
    const notice = subscriptionStatusNotice(data);
    assert.ok(notice !== null && notice.includes("pro"));
  }
  assert.equal(
    subscriptionStatusNotice(activePro),
    null,
  );
  assert.equal(
    subscriptionStatusNotice({ plan: "free", status: "active", pendingPlan: null }),
    null,
  );
});
