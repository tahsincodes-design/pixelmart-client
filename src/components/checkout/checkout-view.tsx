"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ExternalLink,
  LoaderCircle,
  PackageOpen,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PreviewImage } from "@/components/catalog/preview-image";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorPanel } from "@/components/feedback/error-panel";
import { useCart } from "@/components/providers/cart-provider";
import { ApiError } from "@/lib/api/errors";
import { createCheckoutSession } from "@/lib/api/checkout";
import { redirectToStripeCheckout } from "@/lib/checkout/redirect";
import { describeApiError } from "@/features/catalog/error-message";
import { formatMoney } from "@/lib/format";
import type { CartItem } from "@/types/cart";

const CHECKOUT_KEY_STORAGE = "pixelmart.checkout.idempotency-key";

function getIdempotencyKey(): string {
  const existing = window.sessionStorage.getItem(CHECKOUT_KEY_STORAGE);
  if (existing !== null && /^[A-Za-z0-9._-]{16,128}$/.test(existing)) {
    return existing;
  }
  const key = window.crypto.randomUUID();
  window.sessionStorage.setItem(CHECKOUT_KEY_STORAGE, key);
  return key;
}

function CheckoutLine({ item }: { item: CartItem }) {
  const product = item.product;

  return (
    <li className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-4 py-4">
      <div className="relative aspect-square overflow-hidden rounded-sm bg-inset">
        {product?.cover !== null && product?.cover !== undefined ? (
          <PreviewImage
            media={product.cover}
            alt={product.cover.altText || `${product.title} preview`}
            fit="cover"
            fallback="icon"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <PackageOpen aria-hidden="true" className="size-6" />
          </div>
        )}
      </div>
      <div className="min-w-0">
        <h2 className="break-words font-heading text-label font-semibold text-foreground">
          {product?.title ?? "Product unavailable"}
        </h2>
        <p className="mt-1 text-body-sm text-secondary">
          {product === null
            ? "This listing is no longer available."
            : `by ${product.seller.storeName.trim() || "Independent seller"}`}
        </p>
        {item.owned && (
          <p className="mt-1 text-meta text-warning">Already in your library</p>
        )}
        {!item.purchasable && !item.owned && product !== null && (
          <p className="mt-1 text-meta text-warning">
            This product is no longer available for purchase.
          </p>
        )}
      </div>
      <p className="whitespace-nowrap text-right font-heading text-price font-semibold tabular-nums text-foreground">
        {product === null
          ? "—"
          : formatMoney(product.priceMinor, product.currency)}
      </p>
    </li>
  );
}

export function CheckoutView() {
  const { cart, isLoading, error, refreshCart } = useCart();
  const [starting, setStarting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<ApiError | null>(null);
  const pendingRef = useRef(false);

  async function handleCheckout() {
    if (pendingRef.current || cart === null) return;
    pendingRef.current = true;
    setStarting(true);
    setCheckoutError(null);
    try {
      const session = await createCheckoutSession(
        cart.items.map(({ productId, quantity }) => ({ productId, quantity })),
        getIdempotencyKey(),
      );
      redirectToStripeCheckout(session.checkoutUrl, (url) =>
        window.location.assign(url),
      );
    } catch (caught) {
      const apiError =
        caught instanceof ApiError
          ? caught
          : new ApiError({
              status: null,
              code: "NETWORK_ERROR",
              message: "We couldn’t start checkout. Try again.",
              cause: caught,
            });
      if (apiError.code === "IDEMPOTENCY_CONFLICT") {
        window.sessionStorage.removeItem(CHECKOUT_KEY_STORAGE);
      }
      setCheckoutError(apiError);
      if (
        apiError.code === "NOT_FOUND" ||
        apiError.code === "ALREADY_OWNED" ||
        apiError.code === "CHECKOUT_CONFLICT"
      ) {
        await refreshCart().catch(() => undefined);
      }
      pendingRef.current = false;
      setStarting(false);
    }
  }

  if (isLoading && cart === null) {
    return (
      <main id="main-content" className="container-page py-10 lg:py-14">
        <div role="status" aria-busy="true" className="max-w-3xl">
          <span className="sr-only">Loading your checkout…</span>
          <div className="pm-skeleton h-12 w-64 rounded-sm bg-raised" />
          <div className="mt-8 space-y-4">
            <div className="pm-skeleton h-28 rounded-sm bg-raised" />
            <div className="pm-skeleton h-28 rounded-sm bg-raised" />
          </div>
        </div>
      </main>
    );
  }

  if (cart === null && error !== null) {
    return (
      <main id="main-content" className="container-page py-10 lg:py-14">
        <ErrorPanel
          title="Checkout couldn’t load your cart"
          error={describeApiError(error, "We couldn’t load your cart.")}
          onRetry={() => void refreshCart().catch(() => undefined)}
          retrying={isLoading}
        />
      </main>
    );
  }

  const items = cart?.items ?? [];
  const unavailable = items.some((item) => !item.purchasable);

  return (
    <main id="main-content" className="container-page py-8 lg:py-12">
      <Link
        href="/cart"
        className="inline-flex min-h-11 items-center gap-2 text-body-sm text-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to cart
      </Link>

      <header className="mt-5 max-w-3xl border-b border-default pb-5">
        <h1 className="font-heading text-h1 font-bold tracking-[-0.035em] text-foreground">
          Review your order
        </h1>
        <p className="mt-2 text-body text-secondary">
          Prices and availability are checked again before Stripe opens.
        </p>
      </header>

      {checkoutError !== null && (
        <ErrorPanel
          title="Checkout couldn’t start"
          error={
            checkoutError.code === "PAYMENTS_NOT_CONFIGURED"
              ? {
                  message: "Secure checkout isn’t available yet. Try again later.",
                  reference: null,
                }
              : checkoutError.status !== null && checkoutError.status >= 500
                ? {
                    message: "Stripe couldn’t start checkout. Try again shortly.",
                    reference: checkoutError.requestId,
                  }
                : describeApiError(
                    checkoutError,
                    "We couldn’t start checkout. Try again.",
                  )
          }
          onRetry={() => void handleCheckout()}
          retrying={starting}
          className="mt-6 max-w-3xl"
        />
      )}

      {items.length === 0 ? (
        <EmptyState
          icon={PackageOpen}
          heading="Your cart is empty"
          body="Add a digital product to your cart before checking out."
          className="mt-8"
          actions={
            <Button
              asChild
              className="h-11 rounded-sm bg-action-primary px-4 text-button text-action-foreground hover:bg-action-primary-hover"
            >
              <Link href="/products">Browse products</Link>
            </Button>
          }
        />
      ) : (
        <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12">
          <section aria-label="Products in your order" className="min-w-0">
            <ul className="divide-y divide-subtle border-y border-default">
              {items.map((item) => (
                <CheckoutLine key={item.productId} item={item} />
              ))}
            </ul>
            {unavailable && (
              <div
                role="status"
                className="mt-5 border-l-2 border-warning-border bg-warning-bg px-4 py-3 text-body-sm text-warning"
              >
                Remove unavailable or already-owned products from your cart
                before continuing.
              </div>
            )}
          </section>

          <aside
            aria-labelledby="checkout-summary-heading"
            className="h-fit rounded-sm border-l-2 border-action-primary bg-surface p-5 sm:p-6"
          >
            <h2
              id="checkout-summary-heading"
              className="font-heading text-h4 font-semibold text-foreground"
            >
              Order total
            </h2>
            <div className="mt-5 flex items-baseline justify-between gap-4 border-t border-subtle pt-4">
              <span className="text-body-sm text-secondary">
                Server-priced subtotal
              </span>
              <span className="text-right font-heading text-price font-semibold tabular-nums text-foreground">
                {formatMoney(cart?.subtotalMinor ?? 0, cart?.currency ?? "")}
              </span>
            </div>
            <p className="mt-3 text-meta leading-relaxed text-muted-foreground">
              No additional fees are calculated by PixelMart. Stripe will show
              the final amount before you pay.
            </p>
            <Button
              type="button"
              aria-busy={starting}
              disabled={starting || unavailable || items.length === 0}
              onClick={() => void handleCheckout()}
              className="mt-6 h-12 w-full rounded-sm bg-action-primary px-4 text-button text-action-foreground hover:bg-action-primary-hover"
            >
              {starting ? (
                <>
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin motion-reduce:animate-none"
                  />
                  Opening secure checkout…
                </>
              ) : (
                <>
                  <ShieldCheck aria-hidden="true" className="size-4" />
                  Pay securely with Stripe
                  <ExternalLink aria-hidden="true" className="size-4" />
                </>
              )}
            </Button>
            <p className="mt-3 text-center text-meta text-secondary">
              Card details stay on Stripe. Payment is not confirmed by this page.
            </p>
          </aside>
        </div>
      )}
    </main>
  );
}
