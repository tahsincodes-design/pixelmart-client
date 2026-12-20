"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  LockKeyhole,
  PackageSearch,
  Search,
  Store,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCardSkeleton } from "@/components/catalog/product-card-skeleton";
import { ProductGrid } from "@/components/catalog/product-grid";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorPanel } from "@/components/feedback/error-panel";
import { LogoMark } from "@/components/layout/logo";
import { useAuthSession } from "@/components/providers/auth-provider";
import { describeApiError } from "@/features/catalog/error-message";
import { getCategoryCatalogHref } from "@/features/catalog/url-state";
import { ApiError, getPublicCategories, getPublicProducts } from "@/lib/api";
import { useHydrated } from "@/lib/use-hydrated";
import type { CategoryPublic, PublicProductCard } from "@/types/catalog";

type ProductsState =
  | { status: "success"; products: PublicProductCard[] }
  | { status: "error"; message: string; reference: string | null };

type CategoriesState =
  | { status: "success"; categories: CategoryPublic[] }
  | { status: "error"; message: string; reference: string | null };

const buttonPrimary =
  "h-12 rounded-sm bg-action-primary px-5 text-button text-action-foreground hover:bg-action-primary-hover active:bg-action-primary-active";
const buttonSecondary =
  "h-12 rounded-sm border border-strong bg-raised px-5 text-button text-foreground hover:bg-inset";

function ProductSectionSkeleton() {
  return (
    <ul
      aria-label="Loading recently added products"
      className="grid grid-cols-1 gap-grid-gap sm:grid-cols-2 lg:grid-cols-4"
    >
      {Array.from({ length: 4 }, (_, index) => (
        <li key={index} className="min-w-0">
          <ProductCardSkeleton />
        </li>
      ))}
    </ul>
  );
}

export function Homepage() {
  const { session } = useAuthSession();
  const hydrated = useHydrated();
  const [productsReload, setProductsReload] = useState(0);
  const [categoriesReload, setCategoriesReload] = useState(0);
  const [productsResult, setProductsResult] = useState<{
    key: number;
    result: ProductsState;
  } | null>(null);
  const [categoriesResult, setCategoriesResult] = useState<{
    key: number;
    result: CategoriesState;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getPublicProducts(
      { sort: "newest", page: 1, limit: 4 },
      { signal: controller.signal },
    )
      .then(({ data }) => {
        if (active) {
          setProductsResult({
            key: productsReload,
            result: { status: "success", products: data },
          });
        }
      })
      .catch((error: unknown) => {
        if (!active || (error instanceof ApiError && error.code === "REQUEST_ABORTED")) {
          return;
        }
        const info = describeApiError(
          error,
          "We couldn’t load products right now. Try again.",
        );
        setProductsResult({
          key: productsReload,
          result: {
            status: "error",
            message: info.message,
            reference: info.reference,
          },
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [productsReload]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getPublicCategories({ signal: controller.signal })
      .then(({ data }) => {
        if (active) {
          setCategoriesResult({
            key: categoriesReload,
            result: { status: "success", categories: data },
          });
        }
      })
      .catch((error: unknown) => {
        if (!active || (error instanceof ApiError && error.code === "REQUEST_ABORTED")) {
          return;
        }
        const info = describeApiError(
          error,
          "We couldn’t load categories right now.",
        );
        setCategoriesResult({
          key: categoriesReload,
          result: {
            status: "error",
            message: info.message,
            reference: info.reference,
          },
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [categoriesReload]);

  const products: ProductsState | { status: "loading" } =
    productsResult?.key === productsReload
      ? productsResult.result
      : { status: "loading" };
  const categories: CategoriesState | { status: "loading" } =
    categoriesResult?.key === categoriesReload
      ? categoriesResult.result
      : { status: "loading" };
  const user = hydrated ? session?.user ?? null : null;

  return (
    <main id="main-content">
      <section className="relative isolate overflow-hidden border-b border-default bg-surface">
        <div className="container-page grid min-h-[32rem] items-center gap-8 py-hero-pt pb-hero-pb lg:min-h-[38rem] lg:grid-cols-[minmax(0,1.1fr)_minmax(20rem,0.9fr)] lg:gap-16">
          <div className="relative z-10 max-w-3xl">
            <p className="mb-5 text-label text-secondary">
              Digital goods from independent creators
            </p>
            <h1 className="max-w-[13ch] font-heading text-display-xl font-bold tracking-[-0.045em]">
              Find your next good idea.
            </h1>
            <p className="mt-6 max-w-measure-deck text-lead text-secondary">
              Browse useful digital work made by independent creators. Buy
              securely and keep purchased downloads in your account.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild className={buttonPrimary}>
                <Link href="/products">
                  <Search aria-hidden="true" className="size-4" />
                  Search products
                </Link>
              </Button>
              <Button asChild variant="outline" className={buttonSecondary}>
                <Link href="/products?sort=newest">Browse latest</Link>
              </Button>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="relative mx-auto flex aspect-square w-full max-w-[25rem] items-center justify-center lg:max-w-[31rem]"
          >
            <div className="absolute inset-[8%] border border-default bg-canvas" />
            <div className="absolute inset-[18%] grid grid-cols-2 grid-rows-2 gap-2 sm:gap-3">
              <span className="bg-raised" />
              <span className="bg-raised" />
              <span className="bg-raised" />
              <span className="relative bg-action-primary">
                <span className="absolute inset-0 rotate-45 scale-75 bg-action-primary" />
              </span>
            </div>
            <LogoMark className="absolute right-[5%] top-[7%] size-12 opacity-70" />
            <span className="absolute bottom-[8%] left-[8%] h-1 w-20 bg-action-primary" />
          </div>
        </div>
      </section>

      <section
        aria-labelledby="recent-products-heading"
        className="container-page py-section"
      >
        <div className="mb-section-head flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="recent-products-heading"
              className="font-heading text-h2 font-bold"
            >
              Recently added
            </h2>
            <p className="mt-3 max-w-measure-deck text-body text-secondary">
              The latest approved listings from the PixelMart catalog.
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex min-h-11 w-fit items-center gap-2 rounded-sm text-label text-link underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
          >
            View all products
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        </div>

        {products.status === "loading" ? (
          <ProductSectionSkeleton />
        ) : products.status === "error" ? (
          <ErrorPanel
            title="Recently added products are unavailable"
            error={products}
            onRetry={() => setProductsReload((reload) => reload + 1)}
          />
        ) : products.products.length === 0 ? (
          <EmptyState
            icon={PackageSearch}
            heading="No products published yet"
            body="Approved digital products will appear here when creators publish their listings."
            actions={
              <Button asChild variant="outline" className={buttonSecondary}>
                <Link href="/products">Browse the catalog</Link>
              </Button>
            }
          />
        ) : (
          <ProductGrid products={products.products} />
        )}
      </section>

      <section
        aria-labelledby="categories-heading"
        className="border-y border-default bg-surface"
      >
        <div className="container-page py-section">
          <div className="mb-section-head flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="categories-heading"
                className="font-heading text-h2 font-bold"
              >
                Browse by category
              </h2>
              <p className="mt-3 max-w-measure-deck text-body text-secondary">
                Find work that fits what you’re making.
              </p>
            </div>
            <Link
              href="/products"
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-sm text-label text-link underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              All categories
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </div>

          {categories.status === "loading" ? (
            <ul
              aria-label="Loading categories"
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
            >
              {Array.from({ length: 6 }, (_, index) => (
                <li
                  key={index}
                  aria-hidden="true"
                  className="pm-skeleton h-24 border border-default bg-canvas"
                />
              ))}
            </ul>
          ) : categories.status === "error" ? (
            <ErrorPanel
              title="Categories are unavailable"
              error={categories}
              onRetry={() => setCategoriesReload((reload) => reload + 1)}
            />
          ) : categories.categories.length === 0 ? (
            <p role="status" className="border-l-2 border-action-primary pl-4 text-body text-secondary">
              No categories are published yet.
            </p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {categories.categories.map((category) => (
                <li key={category.id}>
                  <Link
                    href={getCategoryCatalogHref(category.slug)}
                    className="group flex min-h-24 items-center justify-between gap-5 border border-default bg-canvas px-5 py-4 transition-colors duration-(--pm-motion-fast) hover:border-strong hover:bg-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                  >
                    <span className="min-w-0">
                      <span className="block font-heading text-h4 font-semibold text-foreground">
                        {category.name}
                      </span>
                      {category.description.trim() !== "" && (
                        <span className="mt-1 line-clamp-2 block text-body-sm text-secondary">
                          {category.description}
                        </span>
                      )}
                    </span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="size-5 shrink-0 text-secondary transition-transform duration-(--pm-motion-fast) group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transform-none"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="container-page py-section">
        <div className="grid gap-10 border border-default bg-surface p-6 sm:p-8 lg:grid-cols-2 lg:gap-16 lg:p-12">
          <div>
            <div className="flex size-11 items-center justify-center border border-default bg-raised text-secondary">
              <Store aria-hidden="true" className="size-5" />
            </div>
            <h2 className="mt-5 font-heading text-h2 font-bold">
              Make room for your work.
            </h2>
            <p className="mt-4 max-w-measure text-body text-secondary">
              PixelMart is built for independent creators. New accounts start
              as Buyers; selling requires an approved Seller account.
            </p>
            {hydrated && user === null && (
              <Button asChild className={`mt-6 ${buttonPrimary}`}>
                <Link href="/register">
                  Create an account
                  <ArrowUpRight aria-hidden="true" className="size-4" />
                </Link>
              </Button>
            )}
            {hydrated && user?.role === "seller" && (
              <Button asChild className={`mt-6 ${buttonPrimary}`}>
                <Link href="/dashboard/seller">
                  Open seller dashboard
                  <ArrowUpRight aria-hidden="true" className="size-4" />
                </Link>
              </Button>
            )}
          </div>

          <div className="grid content-center gap-5 border-t border-default pt-7 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            <div className="flex items-start gap-4">
              <span className="flex size-9 shrink-0 items-center justify-center border border-default bg-canvas text-secondary">
                <LockKeyhole aria-hidden="true" className="size-4" />
              </span>
              <div>
                <h3 className="font-heading text-h4 font-semibold">
                  Secure checkout
                </h3>
                <p className="mt-1 text-body-sm text-secondary">
                  Payments are handled through the marketplace checkout.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <span className="flex size-9 shrink-0 items-center justify-center border border-default bg-canvas text-secondary">
                <Check aria-hidden="true" className="size-4" />
              </span>
              <div>
                <h3 className="font-heading text-h4 font-semibold">
                  Your orders and downloads
                </h3>
                <p className="mt-1 text-body-sm text-secondary">
                  Sign in to revisit orders and access purchased downloads.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
