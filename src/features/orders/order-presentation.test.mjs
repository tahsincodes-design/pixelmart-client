import assert from "node:assert/strict";
import test from "node:test";
import { getOrderStatusPresentation } from "./order-presentation.ts";

test("only a paid and fulfilled order is presented as complete", () => {
  assert.deepEqual(
    getOrderStatusPresentation({
      status: "paid",
      paymentStatus: "paid",
      fulfilled: true,
    }),
    { label: "Paid", tone: "success", complete: true },
  );
  for (const [status, paymentStatus] of [
    ["pending", "pending"],
    ["failed", "failed"],
    ["expired", "expired"],
  ]) {
    assert.equal(
      getOrderStatusPresentation({
        status,
        paymentStatus,
        fulfilled: false,
      }).complete,
      false,
    );
  }
  assert.equal(
    getOrderStatusPresentation({
      status: "paid",
      paymentStatus: "paid",
      fulfilled: false,
    }).label,
    "Preparing access",
  );
});
