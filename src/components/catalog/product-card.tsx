"use client";

import Link from "next/link";
import { PreviewImage } from "@/components/catalog/preview-image";
import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { formatMoney } from "@/lib/format";
import type { PublicProductCard } from "@/types/catalog";

type ProductCardProps = {
  product: PublicProductCard;
};

/** Compact marketplace card; detailed product content lives on the detail page. */
export function ProductCard({ product }: ProductCardProps) {
  const alt = product.cover?.altText.trim() || `${product.title} preview`;

  return (
    <article className="pm-product-card group relative flex h-full flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)] transition-[border-color,box-shadow] duration-(--pm-motion-fast) ease-standard hover:border-[var(--border-gold)] focus-within:border-[var(--border-gold)]">
      <Link
        href={`/products/${product.slug}`}
        aria-label={`View ${product.title}`}
        className="absolute inset-0 z-10 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-focus-ring"
      />
      <div className="pm-product-media relative z-0 m-2 mb-0 aspect-[16/10] overflow-hidden rounded-lg border border-[#0F2117] bg-[#0F2117] p-0.5">
        <div className="pm-card-media h-full w-full overflow-hidden rounded-[0.55rem] transition-transform duration-(--pm-motion-base) ease-standard">
          <PreviewImage media={product.cover} alt={alt} fit="cover" className="rounded-[0.55rem]" />
        </div>
        <span className="pm-dark-chrome pointer-events-none absolute left-2.5 top-2.5 z-20 max-w-[calc(100%-1rem)] truncate rounded-full border border-[var(--border)] bg-[#102235]/90 px-2 py-0.5 text-[10px] font-medium text-[var(--accent-blush)] backdrop-blur-md">{product.category.name}</span>
      </div>

      <div className="pointer-events-none relative z-0 flex flex-1 flex-col gap-1.5 p-3">
        <h3 className="mt-0.5 font-heading text-sm font-semibold text-[var(--foreground)]">
          <span className="line-clamp-2">{product.title}</span>
        </h3>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
          <p className="font-mono text-sm font-bold tabular-nums text-[var(--price-foreground)]">
            <span className="sr-only">Price: </span>
            {formatMoney(product.priceMinor, product.currency)}
          </p>
          <span className="pointer-events-auto relative z-20">
          <AddToCartButton
            productId={product.id}
            productTitle={product.title}
            className="pm-card-action relative z-10 h-8 rounded-lg border border-[var(--border-gold)] bg-[#5C1E22] px-3 text-xs font-medium text-[#E4CCA0] transition-colors hover:bg-[#73252B] active:bg-[#48171B]"
          />
          </span>
        </div>
      </div>
    </article>
  );
}
