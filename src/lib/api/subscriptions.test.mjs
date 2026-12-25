import assert from "node:assert/strict";
import test from "node:test";
import {
  cancelSellerSubscription,
  confirmSellerSubscription,
  createSellerSubscriptionCheckout,
  getSellerSubscription,
} from "./subscriptions.ts";

function fakeApi() {
  const calls = [];
  const overview = {
    plan: "free",
    status: "pending",
    pendingPlan: "pro",
    currentPeriodEnd: null,
    cancelAtPeriodEnd: false,
    usage: { month: "2026-12", used: 0, limit: 15, remaining: 15 },
    plans: {
      free: { monthlyListingLimit: 15 },
      pro: {
        monthlyListingLimit: 100,
        monthlyPriceMinor: 499,
        currency: "USD",
        benefits: [],
      },
      premium: {
        monthlyListingLimit: 500,
        monthlyPriceMinor: 1499,
        currency: "USD",
        benefits: [],
      },
    },
    billingHistory: [],
  };
  return {
    calls,
    client: {
      async get(path, options) {
        calls.push({ method: "GET", path, options });
        return overview;
      },
      async post(path, options) {
        calls.push({ method: "POST", path, options });
        if (path.endsWith("/checkout")) {
          return { checkoutUrl: "https://checkout.stripe.test/session" };
        }
        if (path.endsWith("/cancel")) return { cancelAtPeriodEnd: true };
        return overview;
      },
    },
  };
}

test("seller subscription API helpers only call seller subscription endpoints", async () => {
  const { client, calls } = fakeApi();

  assert.equal((await getSellerSubscription(client)).plan, "free");
  await getSellerSubscription(client);
  await confirmSellerSubscription("cs_test_session", client);
  await confirmSellerSubscription(null, client);
  assert.deepEqual(await createSellerSubscriptionCheckout("premium", client), {
    checkoutUrl: "https://checkout.stripe.test/session",
  });
  assert.deepEqual(await cancelSellerSubscription(client), {
    cancelAtPeriodEnd: true,
  });

  const methods = calls.map((call) => `${call.method} ${call.path}`);
  assert.deepEqual(methods, [
    "GET /seller/subscription/me",
    "GET /seller/subscription/me",
    "POST /seller/subscription/confirm",
    "POST /seller/subscription/confirm",
    "POST /seller/subscription/checkout",
    "POST /seller/subscription/cancel",
  ]);
  for (const call of calls) {
    assert.equal(call.path.startsWith("/seller/subscription/"), true);
    assert.equal(call.path.includes("/cart"), false);
    assert.equal(call.options.authenticated, true);
  }
  assert.deepEqual(calls[2].options.body, { sessionId: "cs_test_session" });
  assert.deepEqual(calls[3].options.body, {});
  assert.deepEqual(calls[4].options.body, { plan: "premium" });
  assert.deepEqual(calls[5].options.body, {});
});

test("subscription helper failures propagate without any cart fallback request", async () => {
  const calls = [];
  const client = {
    async get(path, options) {
      calls.push({ method: "GET", path, options });
      throw new Error("API unavailable");
    },
    async post(path, options) {
      calls.push({ method: "POST", path, options });
      throw new Error("API unavailable");
    },
  };
  await assert.rejects(confirmSellerSubscription("cs_test_session", client), {
    message: "API unavailable",
  });
  await assert.rejects(createSellerSubscriptionCheckout("pro", client), {
    message: "API unavailable",
  });
  assert.deepEqual(
    calls.map((call) => call.path),
    ["/seller/subscription/confirm", "/seller/subscription/checkout"],
  );
});
