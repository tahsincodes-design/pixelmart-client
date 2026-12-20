import { ProtectedRoute } from "@/components/auth/protected-route";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function CheckoutPage() {
  return (
    <ProtectedRoute
      pathname="/checkout"
      title="Checkout"
      allowedRoles={["buyer", "seller"]}
    >
      <div id="main-content" className="container-page py-14 lg:py-20">
        <div className="max-w-measure border-l-2 border-action-primary pl-5 sm:pl-7">
          <h1 className="font-heading text-h1 font-bold tracking-[-0.035em] text-foreground">
            Checkout comes next
          </h1>
          <p className="mt-4 text-body text-secondary">
            Your cart is saved. Payment isn’t available yet, and nothing will be
            charged in this step.
          </p>
          <Button
            asChild
            variant="outline"
            className="mt-7 h-11 rounded-sm border-strong bg-surface px-4 text-button text-foreground hover:bg-raised"
          >
            <Link href="/cart">Return to your cart</Link>
          </Button>
        </div>
      </div>
    </ProtectedRoute>
  );
}
