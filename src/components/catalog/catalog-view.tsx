"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Info, PackageSearch, SlidersHorizontal } from "lucide-react";
import {
  ActiveFilterChips,
  type ActiveFilterChip,
} from "@/components/catalog/active-filter-chips";
import {
  CatalogFiltersRail,
  CatalogFiltersSheet,
  type CategoriesState,
} from "@/components/catalog/catalog-filters";
import { CatalogPagination } from "@/components/catalog/catalog-pagination";
import { ProductGrid } from "@/components/catalog/product-grid";
import { SearchForm } from "@/components/catalog/search-form";
import { useShoppingAssistant } from "@/components/providers/shopping-assistant-provider";
import { useAuthSession } from "@/components/providers/auth-provider";
import { SortSelect } from "@/components/catalog/sort-select";
import { CatalogResultsSkeleton } from "@/components/feedback/catalog-skeletons";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorPanel } from "@/components/feedback/error-panel";
import { Button } from "@/components/ui/button";
import {
  describeApiError,
  type ApiErrorInfo,
} from "@/features/catalog/error-message";
import {
  buildCatalogHref,
  buildCatalogListParams,
  countRailFilters,
  hasActiveCatalogFilters,
  parseCatalogSearchParams,
  type CatalogHrefState,
} from "@/features/catalog/url-state";
import {
  ApiError,
  getPublicCategories,
  getPublicProducts,
  type PaginationMeta,
} from "@/lib/api";
import type {
  CatalogSort,
  CategoryPublic,
  PublicProductCard,
} from "@/types/catalog";

type ProductsResult =
  | {
      key: string;
      status: "success";
      products: PublicProductCard[];
      meta: PaginationMeta;
    }
  | { key: string; status: "error"; error: ApiErrorInfo };

type CategoriesResult =
  | { key: string; status: "success"; data: CategoryPublic[] }
  | { key: string; status: "error"; message: string };

const primaryActionClass =
  "h-12 rounded-sm bg-action-primary px-5 text-button text-action-foreground hover:bg-action-primary-hover active:bg-action-primary-active";
const secondaryActionClass =
  "h-12 rounded-sm border border-strong bg-raised px-5 text-button text-foreground hover:bg-inset";

function getResultCountText(meta: PaginationMeta, shown: number): string {
  if (meta.total === 0) return "0 products";
  if (shown === 0) return "No products on this page";
  if (meta.total === 1) return "1 product";
  const start = (meta.page - 1) * meta.limit + 1;
  const end = start + shown - 1;
  return `${start}–${end} of ${meta.total} products`;
}

export function CatalogView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mobileFiltersButtonRef = useRef<HTMLButtonElement>(null);
  const aiEntryHandledRef = useRef(false);
  const { openAssistant } = useShoppingAssistant();
  const { user, isLoading: authLoading } = useAuthSession();

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [productsReloadToken, setProductsReloadToken] = useState(0);
  const [categoriesReloadToken, setCategoriesReloadToken] = useState(0);
  const [productsResult, setProductsResult] = useState<ProductsResult | null>(
    null,
  );
  const [categoriesResult, setCategoriesResult] =
    useState<CategoriesResult | null>(null);

  const queryString = searchParams.toString();
  const state = useMemo(
    () => parseCatalogSearchParams(new URLSearchParams(queryString)),
    [queryString],
  );

  // `/products?ai=1` is an entry link only: open the assistant once and strip
  // the marker so keyword/filter URL state stays untouched afterwards.
  useEffect(() => {
    if (searchParams.get("ai") !== "1") {
      aiEntryHandledRef.current = false;
      return;
    }
    if (aiEntryHandledRef.current) return;
    aiEntryHandledRef.current = true;
    openAssistant();
    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete("ai");
    const nextQuery = nextParams.toString();
    router.replace(nextQuery === "" ? "/products" : `/products?${nextQuery}`, {
      scroll: false,
    });
  }, [openAssistant, router, searchParams]);
  const listParams = useMemo(() => buildCatalogListParams(state), [state]);
  const listKey = useMemo(
    () =>
      JSON.stringify({
        params: listParams,
        reload: productsReloadToken,
        seller: user?.role === "seller" ? user.id : null,
      }),
    [listParams, productsReloadToken, user],
  );
  const categoriesKey = `categories:${categoriesReloadToken}`;

  useEffect(() => {
    if (authLoading) return;
    const controller = new AbortController();
    let active = true;

    getPublicProducts(listParams, {
      signal: controller.signal,
      authenticated: user?.role === "seller",
    })
      .then(({ data, meta }) => {
        if (!active) return;
        setProductsResult({
          key: listKey,
          status: "success",
          products: data,
          meta,
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.code === "REQUEST_ABORTED") {
          return;
        }
        setProductsResult({
          key: listKey,
          status: "error",
          error: describeApiError(
            error,
            "We couldn’t load products right now. Try again.",
          ),
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [authLoading, listKey, listParams, user?.role]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getPublicCategories({ signal: controller.signal })
      .then(({ data }) => {
        if (!active) return;
        setCategoriesResult({ key: categoriesKey, status: "success", data });
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.code === "REQUEST_ABORTED") {
          return;
        }
        const info = describeApiError(
          error,
          "We couldn’t load categories right now.",
        );
        setCategoriesResult({
          key: categoriesKey,
          status: "error",
          message: info.message,
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [categoriesKey]);

  const categories: CategoriesState = useMemo(() => {
    if (categoriesResult === null || categoriesResult.key !== categoriesKey) {
      return { status: "loading" };
    }
    return categoriesResult.status === "success"
      ? { status: "success", data: categoriesResult.data }
      : { status: "error", message: categoriesResult.message };
  }, [categoriesKey, categoriesResult]);

  const current =
    productsResult !== null && productsResult.key === listKey
      ? productsResult
      : null;
  const isLoading = current === null;

  const activeFilters = hasActiveCatalogFilters(state);
  const railFilterCount = countRailFilters(state);
  const selectedCategoryName =
    state.category === null
      ? null
      : categories.status === "success"
        ? (categories.data.find((item) => item.slug === state.category)?.name ??
          state.category)
        : state.category;

  function scrollToResults() {
    const node = document.getElementById("catalog-results-top");
    if (node === null) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    node.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  }

  function navigate(updates: Partial<CatalogHrefState>) {
    const href = buildCatalogHref(state, updates);
    router.push(href, { scroll: false });
    scrollToResults();
  }

  function handleSearch(query: string) {
    const trimmed = query.trim().slice(0, 100);
    navigate({ q: trimmed === "" ? null : trimmed });
  }

  function handleCategoryChange(slug: string | null) {
    navigate({ category: slug });
  }

  function handleApplyPrice(minPrice: string | null, maxPrice: string | null) {
    navigate({ minPrice, maxPrice });
  }

  function handleSortChange(sort: CatalogSort) {
    navigate({ sort });
  }

  function clearAllFilters() {
    navigate({ q: null, category: null, minPrice: null, maxPrice: null, page: 1 });
  }

  const chips: ActiveFilterChip[] = [];
  if (state.q !== null) {
    chips.push({
      key: "q",
      label: `Search: “${state.q}”`,
      onRemove: () => navigate({ q: null }),
    });
  }
  if (state.category !== null && selectedCategoryName !== null) {
    chips.push({
      key: "category",
      label: `Category: ${selectedCategoryName}`,
      onRemove: () => navigate({ category: null }),
    });
  }
  if (state.minPrice !== null && state.maxPrice !== null) {
    chips.push({
      key: "price",
      label: `Price: ${state.minPrice} – ${state.maxPrice}`,
      onRemove: () => navigate({ minPrice: null, maxPrice: null }),
    });
  } else if (state.minPrice !== null) {
    chips.push({
      key: "price",
      label: `Min price: ${state.minPrice}`,
      onRemove: () => navigate({ minPrice: null, maxPrice: null }),
    });
  } else if (state.maxPrice !== null) {
    chips.push({
      key: "price",
      label: `Max price: ${state.maxPrice}`,
      onRemove: () => navigate({ minPrice: null, maxPrice: null }),
    });
  }

  const statusText = isLoading
    ? "Loading products…"
    : current.status === "error"
      ? ""
      : getResultCountText(current.meta, current.products.length);

  const priceKey = `${state.minPrice ?? ""}|${state.maxPrice ?? ""}`;

  return (
    <main id="main-content" className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <header className="max-w-measure">
        <h1 className="font-heading text-3xl font-bold text-[var(--foreground)] sm:text-4xl">
          Browse digital products
        </h1>
        <p className="mt-2 max-w-measure-deck text-sm text-secondary">
          Approved digital products from independent creators.
        </p>
      </header>

      <div className="mt-5">
        <SearchForm
          key={state.q ?? ""}
          initialQuery={state.q ?? ""}
          onSearch={handleSearch}
        />
      </div>

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[235px_minmax(0,1fr)] lg:gap-6">
        <aside aria-label="Product filters" className="hidden w-full lg:block lg:w-[235px]">
          <div className="pm-dark-chrome sticky top-20 z-10 rounded-2xl border border-[var(--border)] bg-[#3E1418]/90 p-3.5 text-[var(--accent-blush)] shadow-[0_12px_32px_rgba(4,13,9,0.2)] backdrop-blur-xl">
            <CatalogFiltersRail
              key={priceKey}
              categories={categories}
              selectedCategory={state.category}
              initialMinPrice={state.minPrice}
              initialMaxPrice={state.maxPrice}
              hasActiveFilters={activeFilters}
              onCategoryChange={handleCategoryChange}
              onApplyPrice={handleApplyPrice}
              onClearFilters={clearAllFilters}
              onRetryCategories={() =>
                setCategoriesReloadToken((token) => token + 1)
              }
            />
          </div>
        </aside>

        <section aria-label="Products" className="min-w-0">
          <div id="catalog-results-top" className="scroll-mt-24">
              <div className="relative z-20 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card-glass)] p-2 sm:gap-3">
              <Button
                ref={mobileFiltersButtonRef}
                type="button"
                variant="outline"
                onClick={() => setFiltersOpen(true)}
                className="h-9 rounded-lg border border-[var(--border-gold)] bg-[var(--card-glass)] px-3 text-xs font-semibold text-[var(--foreground)] hover:bg-[var(--card-elevated)] lg:hidden"
              >
                <SlidersHorizontal aria-hidden="true" className="size-4" />
                Filters
                {railFilterCount > 0 && (
                  <>
                    <span
                      aria-hidden="true"
                      className="inline-flex min-w-5 items-center justify-center rounded-xs bg-action-primary px-1.5 text-meta font-semibold text-action-foreground tabular-nums"
                    >
                      {railFilterCount}
                    </span>
                    <span className="sr-only">, {railFilterCount} active</span>
                  </>
                )}
              </Button>

              <SortSelect
                value={state.sort}
                onChange={handleSortChange}
                className="min-w-0 flex-1 sm:max-w-64 lg:order-1 lg:flex-none lg:basis-64"
              />

              <p
                role="status"
                aria-live="polite"
                className="order-last w-full font-mono text-xs text-secondary tabular-nums lg:order-2 lg:ml-auto lg:w-auto"
              >
                {statusText}
              </p>
            </div>

            <ActiveFilterChips chips={chips} onClearAll={clearAllFilters} />

            {state.priceError !== null && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-sm border border-warning-border bg-warning-bg p-4 text-warning"
              >
                <Info
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                  strokeWidth={1.75}
                />
                <p className="text-body-sm">
                  We couldn’t apply the price range from this link, so no price
                  limit was used. {state.priceError}
                </p>
              </div>
            )}
          </div>

          <div className="mt-5" aria-busy={isLoading ? "true" : undefined}>
            {isLoading ? (
              <CatalogResultsSkeleton count={9} />
            ) : current.status === "error" ? (
              <ErrorPanel
                title="We couldn’t load products"
                error={current.error}
                onRetry={() =>
                  setProductsReloadToken((token) => token + 1)
                }
              />
            ) : current.products.length === 0 ? (
              current.meta.total > 0 ? (
                <div role="status">
                  <EmptyState
                    icon={PackageSearch}
                    heading="No products on this page"
                    body="This page is past the end of the results. Return to the first page to keep browsing."
                    actions={
                      <>
                        <Button
                          type="button"
                          className={primaryActionClass}
                          onClick={() => navigate({ page: 1 })}
                        >
                          Back to first page
                        </Button>
                        {activeFilters && (
                          <Button
                            type="button"
                            variant="outline"
                            className={secondaryActionClass}
                            onClick={clearAllFilters}
                          >
                            Clear filters
                          </Button>
                        )}
                      </>
                    }
                  />
                </div>
              ) : activeFilters || state.page > 1 ? (
                <div role="status">
                  <EmptyState
                    icon={PackageSearch}
                    heading="No products match these filters"
                    body="Try a broader price range, another category, or a different search."
                    actions={
                      <Button
                        type="button"
                        variant="outline"
                        className={secondaryActionClass}
                        onClick={clearAllFilters}
                      >
                        Clear filters
                      </Button>
                    }
                  />
                </div>
              ) : (
                <EmptyState
                  icon={PackageSearch}
                  heading="No products published yet"
                  body="Approved digital products from independent creators will appear here once they’re listed."
                  actions={
                    <Button
                      type="button"
                      variant="outline"
                      className={secondaryActionClass}
                      onClick={() => setProductsReloadToken((token) => token + 1)}
                    >
                      Check again
                    </Button>
                  }
                />
              )
            ) : (
              <>
                <ProductGrid products={current.products} />
                <CatalogPagination
                  meta={current.meta}
                  currentPage={state.page}
                  buildHref={(page) => buildCatalogHref(state, { page })}
                  onNavigate={scrollToResults}
                />
              </>
            )}
          </div>
        </section>
      </div>

      <CatalogFiltersSheet
        key={`${priceKey}|${filtersOpen ? "open" : "closed"}`}
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        categories={categories}
        selectedCategory={state.category}
        initialMinPrice={state.minPrice}
        initialMaxPrice={state.maxPrice}
        hasActiveFilters={activeFilters}
        onCategoryChange={handleCategoryChange}
        onApplyPrice={handleApplyPrice}
        onClearFilters={clearAllFilters}
        onRetryCategories={() =>
          setCategoriesReloadToken((token) => token + 1)
        }
        returnFocusTo={mobileFiltersButtonRef}
      />
    </main>
  );
}
