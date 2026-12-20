import assert from "node:assert/strict";
import test from "node:test";
import { redirectToStripeCheckout } from "./redirect.ts";

test("a mocked Stripe Checkout response redirects only to the hosted Stripe URL", () => {
  const stripeResponse = {
    checkoutUrl: "https://checkout.stripe.com/c/pay/cs_test_example",
  };
  const destinations = [];

  redirectToStripeCheckout(stripeResponse.checkoutUrl, (url) =>
    destinations.push(url),
  );

  assert.deepEqual(destinations, [stripeResponse.checkoutUrl]);
});

test("checkout redirect rejects non-Stripe and non-HTTPS destinations", () => {
  const destinations = [];

  assert.throws(
    () =>
      redirectToStripeCheckout("https://example.com/checkout", (url) =>
        destinations.push(url),
      ),
    /trusted Stripe URL/,
  );
  assert.throws(
    () =>
      redirectToStripeCheckout("http://checkout.stripe.com/session", (url) =>
        destinations.push(url),
      ),
    /trusted Stripe URL/,
  );
  assert.deepEqual(destinations, []);
});
