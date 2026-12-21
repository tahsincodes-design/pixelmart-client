import assert from "node:assert/strict";
import test from "node:test";
import { parseCheckoutReturnParams } from "./return-params.ts";

const ORDER_ID = "67a000000000000000000001";

test("success return params keep a valid order id and Stripe session id", () => {
  assert.deepEqual(
    parseCheckoutReturnParams({
      order_id: ORDER_ID.toUpperCase(),
      session_id: "cs_test_a1B2c3D4",
    }),
    { orderId: ORDER_ID, sessionId: "cs_test_a1B2c3D4" },
  );
});

test("duplicate query params use the first value", () => {
  assert.deepEqual(
    parseCheckoutReturnParams({
      order_id: [ORDER_ID, "ignored"],
      session_id: ["cs_live_abc_123", "cs_test_other"],
    }),
    { orderId: ORDER_ID, sessionId: "cs_live_abc_123" },
  );
});

test("malformed order and session references are dropped", () => {
  assert.deepEqual(
    parseCheckoutReturnParams({
      order_id: "not-an-object-id",
      session_id: "pi_test_not_a_session",
    }),
    { orderId: null, sessionId: null },
  );
  assert.deepEqual(parseCheckoutReturnParams({}), {
    orderId: null,
    sessionId: null,
  });
  assert.deepEqual(
    parseCheckoutReturnParams({ order_id: [ORDER_ID], session_id: "cs_" }),
    { orderId: ORDER_ID, sessionId: null },
  );
});
