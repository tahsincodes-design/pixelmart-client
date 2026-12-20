import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function CheckoutCancelPage() {
  return (
    <main id="main-content" className="container-page py-14 lg:py-20">
      <section className="max-w-measure border-l-2 border-warning-border pl-5 sm:pl-7">
        <h1 className="font-heading text-h1 font-bold tracking-[-0.035em] text-foreground">
          Checkout wasn’t completed
        </h1>
        <p className="mt-4 text-body text-secondary">
          No product access has been granted. You can return to your cart and
          reopen the pending Stripe checkout.
        </p>
        <Button
          asChild
          className="mt-7 h-11 rounded-sm bg-action-primary px-4 text-button text-action-foreground hover:bg-action-primary-hover"
        >
          <Link href="/checkout">Return to checkout</Link>
        </Button>
      </section>
    </main>
  );
}
