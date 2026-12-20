import Link from "next/link";
import { Button } from "@/components/ui/button";

/**
 * Public 404 state for unknown, inactive or non-public product slugs.
 * Wording follows the design-system 404/hidden-product state.
 */
export function ProductNotFound() {
  return (
    <main id="main-content" className="container-page py-16 sm:py-24">
      <div className="mx-auto grid max-w-[1120px] gap-6 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-10">
        <p
          aria-hidden="true"
          className="font-heading text-stat font-bold leading-none tracking-[-0.03em] text-muted-foreground lg:text-stat-lead"
        >
          404
        </p>

        <div className="border-t border-default pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-2">
          <h1 className="font-heading text-h1 font-bold text-foreground">
            Page not found
          </h1>
          <p className="mt-4 max-w-measure-deck text-lead text-secondary">
            The link may be outdated, or this product is no longer available.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button
              asChild
              className="h-12 rounded-sm bg-action-primary px-5 text-button text-action-foreground hover:bg-action-primary-hover active:bg-action-primary-active"
            >
              <Link href="/products">Browse products</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="h-12 rounded-sm border-strong bg-raised px-5 text-button text-foreground hover:bg-inset"
            >
              <Link href="/">Go home</Link>
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
