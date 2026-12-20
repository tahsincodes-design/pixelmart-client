import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function CheckoutSuccessPage() {
  return (
    <main id="main-content" className="container-page py-14 lg:py-20">
      <section className="max-w-measure border-l-2 border-action-primary pl-5 sm:pl-7">
        <h1 className="font-heading text-h1 font-bold tracking-[-0.035em] text-foreground">
          Payment confirmation is pending
        </h1>
        <p className="mt-4 text-body text-secondary">
          Returning from Stripe does not confirm payment. Your order remains
          pending until PixelMart can verify Stripe’s signed payment event.
          Product access is not granted by this page.
        </p>
        <Button
          asChild
          variant="outline"
          className="mt-7 h-11 rounded-sm border-strong bg-surface px-4 text-button text-foreground hover:bg-raised"
        >
          <Link href="/cart">Return to your cart</Link>
        </Button>
      </section>
    </main>
  );
}
