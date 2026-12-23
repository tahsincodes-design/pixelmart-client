"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  LoaderCircle,
  PackageOpen,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorPanel } from "@/components/feedback/error-panel";
import { PreviewImage } from "@/components/catalog/preview-image";
import { useCart } from "@/components/providers/cart-provider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/errors";
import { describeApiError } from "@/features/catalog/error-message";
import { formatMoney } from "@/lib/format";
import type { CartItem } from "@/types/cart";

type CartViewProps = {
  buyProductId?: string;
};

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

function CartLineItem({
  item,
  removing,
  onRemove,
}: {
  item: CartItem;
  removing: boolean;
  onRemove: (productId: string) => void;
}) {
  const product = item.product;

  return (
    <li className="grid grid-cols-[72px_minmax(0,1fr)] gap-x-4 gap-y-3 py-5 sm:grid-cols-[112px_minmax(0,1fr)_auto] sm:items-center sm:gap-6">
      <div className="relative aspect-square w-full overflow-hidden rounded-sm bg-inset sm:aspect-[4/3] sm:w-28">
        {product?.cover !== null && product?.cover !== undefined ? (
          <PreviewImage
            media={product.cover}
            alt={product.cover.altText || `${product.title} preview`}
            fit="cover"
            fallback="icon"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <PackageOpen aria-hidden="true" className="size-7" />
          </div>
        )}
      </div>

      <div className="min-w-0">
        {product !== null ? (
          <>
            <p className="text-meta text-secondary">{product.category.name}</p>
            <h2 className="mt-1 break-words font-heading text-h4 font-semibold text-foreground">
              <Link
                href={`/products/${product.slug}`}
                className={`rounded-xs underline-offset-4 hover:underline ${focusRing}`}
              >
                {product.title}
              </Link>
            </h2>
            <p className="mt-1 text-body-sm text-secondary">
              by {product.seller.storeName.trim() || "Independent seller"}
            </p>
          </>
        ) : (
          <>
            <h2 className="font-heading text-h4 font-semibold text-foreground">
              Product unavailable
            </h2>
            <p className="mt-1 text-body-sm text-secondary">
              This listing is no longer available for purchase.
            </p>
          </>
        )}
        {item.owned && (
          <p className="mt-2 text-meta font-medium text-warning">
            Already in your library
          </p>
        )}
        {!item.owned && !item.purchasable && product !== null && (
          <p className="mt-2 text-meta text-warning">
            This product can’t be purchased right now.
          </p>
        )}
      </div>

      <div className="col-span-2 flex items-center justify-between gap-4 border-t border-subtle pt-3 sm:col-span-1 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
        <p className="font-heading text-price font-semibold tabular-nums text-foreground">
          {product === null
            ? "—"
            : formatMoney(product.priceMinor, product.currency)}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={removing}
          onClick={() => onRemove(item.productId)}
          aria-label={`Remove ${product?.title ?? "unavailable product"} from cart`}
          className="h-10 rounded-sm px-3 text-secondary hover:text-danger"
        >
          {removing ? (
            <LoaderCircle
              aria-hidden="true"
              className="size-4 animate-spin motion-reduce:animate-none"
            />
          ) : (
            <Trash2 aria-hidden="true" className="size-4" />
          )}
          Remove
        </Button>
      </div>
    </li>
  );
}

export function CartView({ buyProductId }: CartViewProps) {
  const {
    cart,
    isLoading,
    error,
    refreshCart,
    addProduct,
    removeProduct,
    clearProducts,
  } = useCart();
  const router = useRouter();
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [intentError, setIntentError] = useState<ApiError | null>(null);
  const [intentPending, setIntentPending] = useState(false);
  const intentKey = useRef<string | null>(null);
  const intentPendingRef = useRef(false);

  const addBuyIntent = useCallback(async () => {
    if (buyProductId === undefined || intentPendingRef.current) return;
    intentKey.current = buyProductId;
    intentPendingRef.current = true;
    setIntentPending(true);
    setIntentError(null);
    try {
      await addProduct(buyProductId);
      toast.success("Product added to your cart.");
      router.replace("/cart", { scroll: false });
    } catch (caught) {
      const apiError =
        caught instanceof ApiError
          ? caught
          : new ApiError({
              status: null,
              code: "NETWORK_ERROR",
              message: "We couldn’t add this product. Try again.",
              cause: caught,
            });
      setIntentError(apiError);
      if (apiError.code === "NOT_FOUND" || apiError.code === "ALREADY_OWNED") {
        router.replace("/cart", { scroll: false });
      }
    } finally {
      intentPendingRef.current = false;
      setIntentPending(false);
    }
  }, [addProduct, buyProductId, router]);

  useEffect(() => {
    if (
      buyProductId !== undefined &&
      !isLoading &&
      intentKey.current !== buyProductId
    ) {
      void addBuyIntent();
    }
  }, [addBuyIntent, buyProductId, isLoading]);

  async function handleRemove(productId: string) {
    setRemovingId(productId);
    try {
      await removeProduct(productId);
      toast.success("Removed from your cart.");
    } catch (caught) {
      toast.error(
        caught instanceof Error
          ? caught.message
          : "The product couldn’t be removed. Try again.",
      );
    } finally {
      setRemovingId(null);
    }
  }

  async function handleClear() {
    setClearing(true);
    try {
      await clearProducts();
      setClearDialogOpen(false);
      toast.success("Your cart is empty.");
    } catch (caught) {
      toast.error(
        caught instanceof Error
          ? caught.message
          : "Your cart couldn’t be cleared. Try again.",
      );
    } finally {
      setClearing(false);
    }
  }

  if (isLoading && cart === null) {
    return (
      <div id="main-content" className="container-page py-10 lg:py-14">
        <div role="status" aria-busy="true" className="max-w-3xl">
          <span className="sr-only">Loading your cart…</span>
          <div className="pm-skeleton h-12 w-56 rounded-sm bg-raised" />
          <div className="mt-8 space-y-4">
            {[0, 1, 2].map((row) => (
              <div
                key={row}
                className="pm-skeleton h-32 rounded-sm bg-raised"
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const errorInfo =
    error === null
      ? null
      : describeApiError(error, "We couldn’t load your cart. Try again.");

  if (errorInfo !== null && cart === null) {
    return (
      <div id="main-content" className="container-page py-10 lg:py-14">
        <ErrorPanel
          title="Your cart couldn’t be loaded"
          error={errorInfo}
          onRetry={() => void refreshCart().catch(() => undefined)}
          retrying={isLoading}
        />
      </div>
    );
  }

  const items = cart?.items ?? [];

  return (
    <div id="main-content" className="container-page py-8 lg:py-12">
      <nav aria-label="Breadcrumb">
        <Link
          href="/products"
          className={`inline-flex min-h-11 items-center gap-2 text-body-sm text-secondary hover:text-foreground ${focusRing}`}
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Continue browsing
        </Link>
      </nav>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-b border-default pb-5">
        <div>
          <h1 className="font-heading text-h1 font-bold tracking-[-0.035em] text-foreground">
            Your cart
          </h1>
          <p className="mt-2 text-body-sm text-secondary">
            {items.length} {items.length === 1 ? "digital product" : "digital products"}
          </p>
        </div>

        {items.length > 0 && (
          <Dialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                className="h-11 rounded-sm px-3 text-secondary hover:text-danger"
              >
                <Trash2 aria-hidden="true" className="size-4" />
                Clear cart
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Clear your cart?</DialogTitle>
                <DialogDescription>
                  All {items.length} {items.length === 1 ? "item" : "items"} will
                  be removed. You can add them again later.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  disabled={clearing}
                  onClick={() => setClearDialogOpen(false)}
                >
                  Keep items
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={clearing}
                  onClick={() => void handleClear()}
                >
                  {clearing ? "Clearing…" : "Clear cart"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {intentError !== null && (
        <ErrorPanel
          title="Product couldn’t be added"
          error={describeApiError(
            intentError,
            "We couldn’t add this product. Try again.",
          )}
          onRetry={() => {
            intentKey.current = null;
            void addBuyIntent();
          }}
          retrying={intentPending}
          className="mt-6"
        />
      )}

      {errorInfo !== null && cart !== null && (
        <ErrorPanel
          title="Cart updates may be out of date"
          error={errorInfo}
          onRetry={() => void refreshCart().catch(() => undefined)}
          retrying={isLoading}
          className="mt-6"
        />
      )}

      {items.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          heading="Your cart is empty"
          body="Find a digital product for your next project and it will be saved here."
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
          <section aria-label="Cart items" className="min-w-0">
            <ul className="divide-y divide-subtle border-y border-default">
              {items.map((item) => (
                <CartLineItem
                  key={item.productId}
                  item={item}
                  removing={removingId === item.productId}
                  onRemove={(id) => void handleRemove(id)}
                />
              ))}
            </ul>
          </section>

          <aside
            aria-labelledby="cart-summary-heading"
            className="h-fit rounded-xl border border-default border-l-2 border-l-action-primary bg-surface p-4"
          >
            <h2
              id="cart-summary-heading"
              className="font-heading text-h4 font-semibold text-foreground"
            >
              Summary
            </h2>
            <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-subtle pt-3">
              <span className="text-body-sm text-secondary">
                Indicative subtotal
              </span>
              <span className="text-right font-heading text-price font-semibold tabular-nums text-foreground">
                {formatMoney(cart?.subtotalMinor ?? 0, cart?.currency ?? "")}
              </span>
            </div>
            <p className="mt-3 text-meta leading-relaxed text-muted-foreground">
              Final prices and availability are checked again at checkout.
            </p>
            <Button
              asChild
              className="burgundy-btn mt-5 h-10 w-full rounded-lg border border-[var(--border-gold)] px-4 text-sm font-semibold"
            >
              <Link href="/checkout">Continue to checkout</Link>
            </Button>
            {items.some((item) => !item.purchasable) && (
              <p className="mt-3 text-meta text-warning">
                Remove unavailable or already-owned products before checkout.
              </p>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
