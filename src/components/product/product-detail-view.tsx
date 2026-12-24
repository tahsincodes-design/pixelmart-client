"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import {
  CircleCheck,
  Info,
  LoaderCircle,
  Lock,
} from "lucide-react";
import { useAuthSession } from "@/components/providers/auth-provider";
import { ErrorPanel } from "@/components/feedback/error-panel";
import { ProductDetailSkeleton } from "@/components/feedback/catalog-skeletons";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductRecommendations } from "@/components/product/product-recommendations";
import { ProductNotFound } from "@/components/product/product-not-found";
import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { Button } from "@/components/ui/button";
import { createCheckoutSession } from "@/lib/api/checkout";
import { redirectToStripeCheckout } from "@/lib/checkout/redirect";
import { toast } from "sonner";
import { ROLE_DASHBOARD } from "@/features/auth/role-links";
import {
  describeApiError,
  type ApiErrorInfo,
} from "@/features/catalog/error-message";
import { isProductSlug } from "@/features/catalog/url-state";
import { ApiError, getPublicProduct } from "@/lib/api";
import { getLoginHref } from "@/lib/auth/redirect";
import { formatDate, formatMoney } from "@/lib/format";
import { useHydrated } from "@/lib/use-hydrated";
import type { PublicProductDetail } from "@/types/catalog";

type ProductDetailViewProps = {
  slug: string;
};

type DetailResult =
  | { key: string; status: "success"; product: PublicProductDetail }
  | {
      key: string;
      status: "error";
      notFound: boolean;
      error: ApiErrorInfo | null;
    };

const primaryCtaClass =
  "h-12 w-full rounded-sm bg-action-primary px-5 text-button text-action-foreground hover:bg-action-primary-hover active:bg-action-primary-active";
const secondaryCtaClass =
  "h-12 w-full rounded-sm border-strong bg-raised px-5 text-button text-foreground hover:bg-inset";
const inlineLinkClass =
  "rounded-xs underline-offset-4 transition-colors duration-(--pm-motion-fast) ease-standard focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

/**
 * Public product detail: fetches `GET /api/v1/products/:slug` in the browser so
 * the optional session cookie resolves `viewer.owned`. Unknown, inactive or
 * non-public slugs render the 404 state instead of a partial page.
 */
export function ProductDetailView({ slug }: ProductDetailViewProps) {
  const { session, isLoading: authLoading } = useAuthSession();
  const hydrated = useHydrated();
  const authPending = !hydrated || authLoading;
  const role = session?.user.role ?? null;
  const sellerHeadingId = useId();

  const slugIsValid = isProductSlug(slug);
  const [reloadToken, setReloadToken] = useState(0);
  const [buyingNow, setBuyingNow] = useState(false);
  const buyNowLock = useRef(false);
  const [result, setResult] = useState<DetailResult | null>(null);
  const requestKey = `${slug}:${reloadToken}:${role ?? "guest"}:${session?.user.id ?? "anonymous"}`;

  useEffect(() => {
    if (!slugIsValid || authLoading) return;
    const controller = new AbortController();
    let active = true;

    getPublicProduct(slug, { signal: controller.signal, authenticated: role === "seller" })
      .then((product) => {
        if (!active) return;
        setResult({ key: requestKey, status: "success", product });
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.code === "REQUEST_ABORTED") {
          return;
        }
        if (
          error instanceof ApiError &&
          (error.code === "NOT_FOUND" || error.status === 404)
        ) {
          setResult({
            key: requestKey,
            status: "error",
            notFound: true,
            error: null,
          });
          return;
        }
        setResult({
          key: requestKey,
          status: "error",
          notFound: false,
          error: describeApiError(
            error,
            "We couldn’t load this product right now. Try again.",
          ),
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [authLoading, requestKey, role, session?.user.id, slug, slugIsValid]);

  const current = result !== null && result.key === requestKey ? result : null;
  const loadedProduct = current?.status === "success" ? current.product : null;
  const isNotFound =
    !slugIsValid || (current?.status === "error" && current.notFound);

  useEffect(() => {
    if (loadedProduct !== null) {
      document.title = `${loadedProduct.title} | PixelMart`;
    } else if (isNotFound) {
      document.title = "Page not found | PixelMart";
    } else if (current?.status === "error") {
      document.title = "Product unavailable | PixelMart";
    }
  }, [current, isNotFound, loadedProduct]);

  if (isNotFound) {
    return <ProductNotFound />;
  }

  if (current === null) {
    return <ProductDetailSkeleton />;
  }

  if (current.status === "error") {
    return (
      <main id="main-content" className="container-page py-8 lg:py-10">
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-2 text-body-sm text-secondary">
            <li>
              <Link
                href="/products"
                className={`${inlineLinkClass} hover:text-foreground hover:underline`}
              >
                Products
              </Link>
            </li>
            <li aria-hidden="true" className="text-muted-foreground">
              /
            </li>
            <li aria-current="page" className="text-foreground">
              Product
            </li>
          </ol>
        </nav>

        <h1 className="mt-6 font-heading text-h2 font-bold text-foreground">
          Product details
        </h1>

        <div className="mt-5 max-w-measure">
          <ErrorPanel
            title="We couldn’t load this product"
            error={
              current.error ?? {
                message:
                  "We couldn’t load this product right now. Try again.",
                reference: null,
              }
            }
            onRetry={() => setReloadToken((token) => token + 1)}
          />
          <p className="mt-5 text-body-sm text-secondary">
            <Link
              href="/products"
              className={`${inlineLinkClass} font-medium text-link hover:text-link-hover hover:underline`}
            >
              Browse all products
            </Link>
          </p>
        </div>
      </main>
    );
  }

  const product = current.product;
  const activeRole = hydrated ? role : null;
  const owned = product.viewer?.owned === true;
  const sellerName = product.seller.storeName.trim() || "Independent seller";
  const listed = formatDate(product.createdAt);
  const updated = formatDate(product.updatedAt);
  const hasDescription = product.description.trim() !== "";
  const categoryHref = `/products?category=${encodeURIComponent(product.category.slug)}`;
  const dashboardHref =
    activeRole !== null
      ? ROLE_DASHBOARD[activeRole].href
      : ROLE_DASHBOARD.buyer.href;
  const buyHref =
    activeRole === null ? getLoginHref(`/products/${product.slug}`) : "/checkout";

  return (
    <main id="main-content" className="container-page py-8 lg:py-10">
      <nav aria-label="Breadcrumb">
        <ol className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-body-sm text-secondary">
          <li className="flex items-center gap-2">
            <Link
              href="/products"
              className={`${inlineLinkClass} hover:text-foreground hover:underline`}
            >
              Products
            </Link>
            <span aria-hidden="true" className="text-muted-foreground">
              /
            </span>
          </li>
          <li className="flex min-w-0 items-center gap-2">
            <Link
              href={categoryHref}
              className={`${inlineLinkClass} hover:text-foreground hover:underline`}
            >
              {product.category.name}
            </Link>
            <span aria-hidden="true" className="text-muted-foreground">
              /
            </span>
          </li>
          <li className="min-w-0">
            <span
              aria-current="page"
              title={product.title}
              className="block max-w-[16rem] truncate text-foreground sm:max-w-xs"
            >
              {product.title}
            </span>
          </li>
        </ol>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="min-w-0 lg:col-span-7">
          <ProductGallery
            key={product.id}
            title={product.title}
            media={product.previewMedia}
          />
        </div>

        <div className="min-w-0 lg:col-span-5">
          <div className="lg:sticky lg:top-[88px] lg:max-h-[calc(100dvh-104px)] lg:overflow-y-auto lg:overscroll-contain lg:pr-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={categoryHref}
                className={`${inlineLinkClass} text-body-sm text-secondary hover:text-foreground hover:underline`}
              >
                {product.category.name}
              </Link>
              {owned && (
                <span className="inline-flex items-center gap-1 rounded-xs border border-success-border bg-success-bg px-2 py-0.5 text-meta font-medium text-success">
                  <CircleCheck
                    aria-hidden="true"
                    className="size-3.5"
                    strokeWidth={2}
                  />
                  Owned
                </span>
              )}
            </div>

            <h1 className="mt-2 break-words font-heading text-h2 font-bold text-foreground">
              {product.title}
            </h1>
            <p className="mt-2 break-words text-body-sm text-secondary">
              by {sellerName}
            </p>

            <p className="mt-5 font-heading text-price-lg font-bold text-foreground tabular-nums">
              <span className="sr-only">Price: </span>
              {formatMoney(product.priceMinor, product.currency)}
            </p>

            {owned ? (
              <div className="mt-6 rounded-sm border border-success-border bg-success-bg p-4 sm:p-5">
                <p className="flex items-center gap-2 font-heading text-h4 font-semibold text-success">
                  <CircleCheck
                    aria-hidden="true"
                    className="size-5 shrink-0"
                    strokeWidth={1.75}
                  />
                  You own this product
                </p>
                <p className="mt-2 text-body-sm text-secondary">
                  It’s already linked to your account. Downloads will appear in
                  your library once downloads are connected.
                </p>
                <Button
                  asChild
                  variant="outline"
                  className="mt-4 h-11 rounded-sm border-strong bg-surface px-4 text-button text-foreground hover:bg-raised"
                >
                  <Link href={dashboardHref}>Open your dashboard</Link>
                </Button>
              </div>
            ) : activeRole === "admin" ? (
              <div
                role="note"
                className="mt-6 flex items-start gap-2.5 rounded-sm border border-info-border bg-info-bg p-4 text-info"
              >
                <Info
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                  strokeWidth={1.75}
                />
                <p className="text-body-sm">
                  Admin accounts can’t purchase products. Use a buyer account
                  to buy this product.
                </p>
              </div>
            ) : activeRole === "seller" ? (
              <div role="note" className="mt-6 rounded-sm border border-info-border bg-info-bg p-4 text-info">
                <p className="text-body-sm">Seller accounts can manage their own listings but can’t purchase products.</p>
              </div>
            ) : (
              <>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {authPending ? (
                    <Button
                      type="button"
                      disabled
                      aria-busy="true"
                      className={primaryCtaClass}
                    >
                      <LoaderCircle
                        aria-hidden="true"
                        className="size-4 animate-spin motion-reduce:animate-none"
                      />
                      Buy now
                      <span className="sr-only">
                        {" "}
                        — checking your account
                      </span>
                    </Button>
                  ) : (
                    <Button type="button" disabled={buyingNow} aria-busy={buyingNow} className={primaryCtaClass} onClick={async () => {
                      if (activeRole === null) { window.location.assign(buyHref); return; }
                      if (buyNowLock.current) return;
                      buyNowLock.current = true; setBuyingNow(true);
                      try {
                        const key = window.crypto.randomUUID();
                        const checkout = await createCheckoutSession([{ productId: product.id, quantity: 1 }], key, "direct");
                        redirectToStripeCheckout(checkout.checkoutUrl, (url) => window.location.assign(url));
                      } catch (error) { toast.error(error instanceof Error ? error.message : "Could not start checkout."); }
                      finally { buyNowLock.current = false; setBuyingNow(false); }
                    }}>{buyingNow ? "Opening secure checkout…" : "Buy now"}</Button>
                  )}

                  <AddToCartButton
                    productId={product.id}
                    productTitle={product.title}
                    className={secondaryCtaClass}
                  />
                </div>

                <p className="mt-2.5 text-meta text-muted-foreground">
                  Prices are checked again before checkout.
                </p>
              </>
            )}

            {!owned && (
              <div className="mt-5 flex items-start gap-2.5 border-t border-subtle pt-5 text-body-sm text-secondary">
                <Lock
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                  strokeWidth={1.75}
                />
                <p>
                  Download unlocks as soon as payment is confirmed. Files are
                  delivered privately to your account.
                </p>
              </div>
            )}

            {(listed !== "" || updated !== "") && (
              <dl className="mt-6 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 border-t border-subtle pt-5 text-body-sm">
                {listed !== "" && (
                  <>
                    <dt className="text-secondary">Listed</dt>
                    <dd className="min-w-0 text-foreground">
                      <time dateTime={product.createdAt}>{listed}</time>
                    </dd>
                  </>
                )}
                {updated !== "" && (
                  <>
                    <dt className="text-secondary">Last updated</dt>
                    <dd className="min-w-0 text-foreground">
                      <time dateTime={product.updatedAt}>{updated}</time>
                    </dd>
                  </>
                )}
              </dl>
            )}
          </div>
        </div>
      </div>

      <div className="mt-12 grid gap-8 border-t border-subtle pt-10 lg:grid-cols-12 lg:gap-10">
        <section
          aria-labelledby="about-product-heading"
          className="min-w-0 lg:col-span-7"
        >
          <h2
            id="about-product-heading"
            className="font-heading text-h3 font-semibold text-foreground"
          >
            About this product
          </h2>
          {hasDescription ? (
            <p className="mt-4 max-w-measure whitespace-pre-line break-words text-body text-secondary">
              {product.description}
            </p>
          ) : (
            <p className="mt-4 max-w-measure text-body text-secondary">
              The seller hasn’t added a description for this product.
            </p>
          )}
        </section>

        <aside aria-labelledby={sellerHeadingId} className="min-w-0 lg:col-span-5">
          <div className="rounded-xl border border-default bg-surface p-4">
            <h2 className="text-label font-medium text-secondary">Seller</h2>
            <h3
              id={sellerHeadingId}
              className="mt-1.5 break-words font-heading text-h3 font-semibold text-foreground"
            >
              {sellerName}
            </h3>
            <p className="mt-3 text-body-sm text-secondary">
              No public store description is available.
            </p>
          </div>
        </aside>
      </div>
      {product.tags.length > 0 && (
        <section aria-labelledby="product-details-heading" className="mt-10 border-t border-subtle pt-8">
          <h2 id="product-details-heading" className="font-heading text-h3 font-semibold text-foreground">Product details</h2>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Product tags">
            {product.tags.map((tag) => (
              <li key={tag} className="rounded-sm border border-default bg-raised px-3 py-1.5 text-body-sm text-secondary">{tag}</li>
            ))}
          </ul>
        </section>
      )}
      <ProductRecommendations key={product.slug} slug={product.slug} />
    </main>
  );
}
