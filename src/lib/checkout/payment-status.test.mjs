import assert from "node:assert/strict";
import test from "node:test";
import { getPaymentReturnState } from "./payment-status.ts";

function order(overrides = {}) {
  return {
    orderId: "67a000000000000000000001",
    orderNumber: "PM-20261221-A1B2C3",
    status: "pending",
    paymentStatus: "pending",
    fulfillmentStatus: "pending",
    fulfilled: false,
    amountMinor: 1200,
    currency: "USD",
    paidAt: null,
    ...overrides,
  };
}

test("return pages stay pending until backend confirms payment and fulfillment", () => {
  assert.equal(getPaymentReturnState(null), "pending");
  assert.equal(getPaymentReturnState(order()), "pending");
  assert.equal(
    getPaymentReturnState(
      order({
        status: "paid",
        paymentStatus: "paid",
        fulfillmentStatus: "pending",
      }),
    ),
    "pending",
  );
});

test("success requires both paid states and completed fulfillment", () => {
  assert.equal(
    getPaymentReturnState(
      order({
        status: "paid",
        paymentStatus: "paid",
        fulfillmentStatus: "fulfilled",
        fulfilled: true,
      }),
    ),
    "success",
  );
});

test("failed and expired backend states are displayed distinctly", () => {
  assert.equal(
    getPaymentReturnState(
      order({ status: "failed", paymentStatus: "failed" }),
    ),
    "failed",
  );
  assert.equal(
    getPaymentReturnState(
      order({ status: "expired", paymentStatus: "expired" }),
    ),
    "expired",
  );
});
