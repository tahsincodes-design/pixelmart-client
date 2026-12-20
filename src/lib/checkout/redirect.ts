export function redirectToStripeCheckout(
  checkoutUrl: string,
  navigate: (url: string) => void,
): void {
  const parsedUrl = new URL(checkoutUrl);
  if (
    parsedUrl.protocol !== "https:" ||
    parsedUrl.hostname !== "checkout.stripe.com"
  ) {
    throw new Error("The checkout link was not a trusted Stripe URL.");
  }
  navigate(parsedUrl.toString());
}
