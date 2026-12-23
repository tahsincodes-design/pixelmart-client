"use client";

import { useEffect, useState } from "react";
import { ProductCard } from "@/components/catalog/product-card";
import { ProductCardSkeleton } from "@/components/catalog/product-card-skeleton";
import { useAuthSession } from "@/components/providers/auth-provider";
import { getProductRecommendations } from "@/lib/api/catalog";
import { isApiError } from "@/lib/api/errors";
import type { PublicProductCard } from "@/types/catalog";

export function ProductRecommendations({ slug }: { slug: string }) {
  const { user, isLoading } = useAuthSession();
  const [result, setResult] = useState<{ key: string; items?: PublicProductCard[]; failed?: true } | null>(null);
  const [retry, setRetry] = useState(0);
  const key = `${slug}:${retry}:${user?.role ?? "guest"}:${user?.id ?? "anonymous"}`;

  useEffect(() => {
    if (isLoading) return;
    const controller = new AbortController();
    let active = true;
    getProductRecommendations(slug, { signal: controller.signal, authenticated: user?.role === "seller" })
      .then((items) => { if (active) setResult({ key, items }); })
      .catch((error: unknown) => {
        if (active && !(isApiError(error) && error.code === "REQUEST_ABORTED")) setResult({ key, failed: true });
      });
    return () => { active = false; controller.abort(); };
  }, [isLoading, key, slug, user?.id, user?.role]);

  const current = result?.key === key ? result : null;
  const items = current?.items ?? null;
  const failed = current?.failed === true;

  return (
    <section aria-labelledby="related-products-heading" className="mt-12 border-t border-subtle pt-10">
      <h2 id="related-products-heading" className="font-heading text-h3 font-semibold text-foreground">
        Related products
      </h2>
      <p className="mt-2 text-body-sm text-secondary">More products from the same category and related tags.</p>
      {items === null && !failed ? (
        <div aria-label="Loading related products" aria-busy="true" className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => <ProductCardSkeleton key={index} />)}
        </div>
      ) : failed ? (
        <div className="mt-5 rounded-sm border border-default bg-surface p-4 text-body-sm text-secondary">
          <p>Related products couldn’t be loaded.</p>
          <button type="button" className="mt-2 font-medium text-link underline-offset-4 hover:underline" onClick={() => setRetry((value) => value + 1)}>Try again</button>
        </div>
      ) : items !== null && items.length === 0 ? (
        <p className="mt-5 text-body-sm text-secondary">There are no related products yet.</p>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items?.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      )}
    </section>
  );
}
