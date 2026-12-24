"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AudioLines,
  ArrowUpRight,
  BookOpenText,
  BriefcaseBusiness,
  Check,
  Clapperboard,
  Code2,
  FileText,
  GraduationCap,
  Image,
  LayoutDashboard,
  LockKeyhole,
  Palette,
  PackageSearch,
  Shapes,
  Sparkles,
  Store,
  Type,
  type LucideIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { ProductCardSkeleton } from "@/components/catalog/product-card-skeleton";
import { ProductGrid } from "@/components/catalog/product-grid";
import { HeroSection } from "@/components/home/hero-section";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorPanel } from "@/components/feedback/error-panel";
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

const FORMAT_LABELS = [
  "UI KITS",
  "4K WALLPAPERS",
  "LO-FI AUDIO",
  "NOTION SYSTEMS",
  "ICON SETS",
  "LEGAL TEMPLATES",
  "STUDY GUIDES",
  "3D & GRAPHICS",
] as const;

function categoryIcon(category: CategoryPublic): LucideIcon {
  const value = `${category.name} ${category.slug}`.toLowerCase();
  if (/audio|music|lo-fi|sound/.test(value)) return AudioLines;
  if (/wallpaper|photo|image|art/.test(value)) return Image;
  if (/icon|ui graphic|shape/.test(value)) return Shapes;
  if (/legal|template|notion|document/.test(value)) return FileText;
  if (/study|guide|book|ebook|course/.test(value)) return BookOpenText;
  if (/video|film|motion/.test(value)) return Clapperboard;
  if (/code|software|developer/.test(value)) return Code2;
  if (/business|marketing|finance/.test(value)) return BriefcaseBusiness;
  if (/education|learning|school/.test(value)) return GraduationCap;
  if (/font|type|typography/.test(value)) return Type;
  if (/dashboard|system|productivity/.test(value)) return LayoutDashboard;
  if (/design|graphic|creative/.test(value)) return Palette;
  return Sparkles;
}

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
  const { session, isLoading: authLoading } = useAuthSession();
  const hydrated = useHydrated();
  const [productsReload, setProductsReload] = useState(0);
  const [categoriesReload, setCategoriesReload] = useState(0);
  const [productsResult, setProductsResult] = useState<{
    key: string;
    result: ProductsState;
  } | null>(null);
  const [categoriesResult, setCategoriesResult] = useState<{
    key: number;
    result: CategoriesState;
  } | null>(null);
  const productRequestKey = `${productsReload}:${session?.user.id ?? "anonymous"}:${session?.user.role ?? "guest"}`;

  useEffect(() => {
    if (authLoading) return;
    const controller = new AbortController();
    let active = true;

    getPublicProducts(
      { sort: "newest", page: 1, limit: 6 },
      { signal: controller.signal, authenticated: session?.user.role === "seller" },
    )
      .then(({ data }) => {
        if (active) {
          setProductsResult({
            key: productRequestKey,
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
          key: productRequestKey,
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
  }, [authLoading, productRequestKey, session?.user.role]);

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
    productsResult?.key === productRequestKey
      ? productsResult.result
      : { status: "loading" };
  const categories: CategoriesState | { status: "loading" } =
    categoriesResult?.key === categoriesReload
      ? categoriesResult.result
      : { status: "loading" };
  const user = hydrated ? session?.user ?? null : null;
  return (
    <main id="main-content">
      <HeroSection
        products={products.status === "success" ? products.products : []}
        categories={categories.status === "success" ? categories.categories : []}
        productsStatus={products.status}
        categoriesStatus={categories.status}
      />

      <section
        id="catalog"
        aria-labelledby="recent-products-heading"
        className="container-page scroll-mt-24 py-section"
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

      <div className="format-marquee pm-dark-chrome border-y border-[var(--border)] bg-[#0F2117]/60 py-2.5">
        <p className="sr-only">Formats: {FORMAT_LABELS.join(", ")}</p>
        <div aria-hidden="true" className="format-marquee-window">
          <div className="format-marquee-track">
            {[0, 1].map((copy) => (
              <div key={copy} className="format-marquee-group">
                {FORMAT_LABELS.map((label) => (
                  <span key={label} className="format-marquee-item">
                    <span className="format-marquee-dot" />
                    {label}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <section
        aria-labelledby="categories-heading"
        className="border-b border-[var(--border)] bg-[linear-gradient(180deg,var(--background-deep),var(--background))]"
      >
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="categories-heading"
                className="font-heading text-2xl font-bold text-[var(--foreground)] sm:text-3xl"
              >
                Browse by category
              </h2>
              <p className="mt-1.5 max-w-measure-deck text-sm text-[var(--accent-blush)]">
                Find work that fits what you’re making.
              </p>
            </div>
            <Link
              href="/products"
              className="inline-flex min-h-9 w-fit items-center gap-1.5 rounded-full border border-[var(--border-gold)] bg-[var(--card-glass)] px-3 text-xs font-semibold text-[var(--foreground)] transition-colors hover:bg-[var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              All categories
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </div>

          {categories.status === "loading" ? (
            <ul
              aria-label="Loading categories"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
            >
              {Array.from({ length: 6 }, (_, index) => (
                <li
                  key={index}
                  aria-hidden="true"
                  className="pm-skeleton min-h-[104px] rounded-xl border border-[var(--border)] bg-[var(--card)]"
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
            <ul className="mx-auto grid max-w-6xl grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {categories.categories.map((category, index) => {
                const Icon = categoryIcon(category);
                return (
                  <motion.li
                    key={category.id}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{ duration: 0.36, delay: (index % 8) * 0.035 }}
                  >
                    <Link
                      href={getCategoryCatalogHref(category.slug)}
                      onMouseMove={(event) => {
                        const bounds = event.currentTarget.getBoundingClientRect();
                        event.currentTarget.style.setProperty("--spot-x", `${event.clientX - bounds.left}px`);
                        event.currentTarget.style.setProperty("--spot-y", `${event.clientY - bounds.top}px`);
                      }}
                      className="category-bento-card pm-dark-chrome group relative flex min-h-[104px] items-center gap-3.5 overflow-hidden rounded-xl border border-[rgba(215,168,156,0.16)] bg-[#102235]/90 p-3.5 transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[var(--border-gold)] hover:shadow-[0_12px_28px_rgba(4,13,9,0.24)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring sm:p-4"
                    >
                      <span aria-hidden="true" className="category-bento-spotlight" />
                      <span className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-blush)]/20 bg-[var(--primary)]/70 text-[var(--accent-blush)]">
                        <Icon className="size-4" strokeWidth={1.8} />
                      </span>
                      <span className="relative z-10 min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-[#D4B67B]">
                          {category.name}
                        </span>
                        <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-[#BA8F84]">
                          {category.description.trim() || `Explore ${category.name.toLowerCase()} from independent creators.`}
                        </span>
                      </span>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="relative z-10 size-4 shrink-0 text-[var(--accent-blush)] transition-[color,transform] duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--foreground)] motion-reduce:transform-none"
                      />
                    </Link>
                  </motion.li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <section className="container-page py-section">
        <div className="sapphire-card mx-auto grid w-full max-w-6xl gap-6 rounded-2xl p-5 sm:p-6 lg:grid-cols-2 lg:gap-10">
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
              <Button asChild className={`burgundy-btn mt-6 ${buttonPrimary}`}>
                <Link href="/register">
                  Create an account
                  <ArrowUpRight aria-hidden="true" className="size-4" />
                </Link>
              </Button>
            )}
            {hydrated && user?.role === "seller" && (
              <Button asChild className={`burgundy-btn mt-6 ${buttonPrimary}`}>
                <Link href="/dashboard/seller">
                  Open seller dashboard
                  <ArrowUpRight aria-hidden="true" className="size-4" />
                </Link>
              </Button>
            )}
          </div>

          <div className="grid content-center gap-5 border-t border-[var(--accent-blush)]/25 pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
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
