import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_SUBSCRIPTION_RETURN_POLLS,
  parseSellerSubscriptionReturn,
  sellerSubscriptionReturnPath,
  shouldPollSubscriptionReturn,
} from "./seller-subscription-return.ts";

test("builds seller subscription return redirects with a validated Stripe session hint", () => {
  assert.equal(
    sellerSubscriptionReturnPath({
      outcome: "returned",
      sessionId: "cs_test_a1B2c3D4",
    }),
    "/dashboard/seller/subscription?checkout=returned&session_id=cs_test_a1B2c3D4",
  );
  assert.equal(
    sellerSubscriptionReturnPath({
      outcome: "returned",
      sessionId: "not-a-session",
    }),
    "/dashboard/seller/subscription?checkout=returned",
  );
  assert.equal(
    sellerSubscriptionReturnPath({
      outcome: "cancelled",
      sessionId: "cs_test_should_be_ignored",
    }),
    "/dashboard/seller/subscription?checkout=cancelled",
  );
});

test("parses checkout return state and drops malformed session hints", () => {
  assert.deepEqual(
    parseSellerSubscriptionReturn(
      "?checkout=returned&session_id=cs_test_a1B2c3D4",
    ),
    {
      returnedFromCheckout: true,
      cancelled: false,
      sessionId: "cs_test_a1B2c3D4",
    },
  );
  assert.deepEqual(
    parseSellerSubscriptionReturn("?checkout=returned&session_id=bad%20value"),
    { returnedFromCheckout: true, cancelled: false, sessionId: null },
  );
  assert.deepEqual(parseSellerSubscriptionReturn("?checkout=cancelled"), {
    returnedFromCheckout: false,
    cancelled: true,
    sessionId: null,
  });
  assert.deepEqual(parseSellerSubscriptionReturn(""), {
    returnedFromCheckout: false,
    cancelled: false,
    sessionId: null,
  });
});

test("return polling stops on active status or after the bounded attempt count", () => {
  assert.equal(shouldPollSubscriptionReturn("pending", 1), true);
  assert.equal(shouldPollSubscriptionReturn("failed", 2), true);
  assert.equal(shouldPollSubscriptionReturn("active", 1), false);
  assert.equal(
    shouldPollSubscriptionReturn("pending", MAX_SUBSCRIPTION_RETURN_POLLS),
    false,
  );
  assert.equal(shouldPollSubscriptionReturn("pending", 99, 8), false);
  assert.equal(shouldPollSubscriptionReturn(null, 1), true);
});
