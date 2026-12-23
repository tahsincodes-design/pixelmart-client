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
    <article className="pm-product-card group relative flex h-full flex-col overflow-hidden rounded-sm border border-default bg-surface transition-colors duration-(--pm-motion-base) ease-standard hover:border-strong focus-within:border-strong">
      <Link
        href={`/products/${product.slug}`}
        aria-label={`View ${product.title}`}
        className="absolute inset-0 z-10 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-focus-ring"
      />
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-inset">
        <div className="pm-card-media h-full w-full transition-transform duration-(--pm-motion-base) ease-standard">
          <PreviewImage media={product.cover} alt={alt} fit="cover" />
        </div>
      </div>

      <div className="pointer-events-none relative z-0 flex flex-1 flex-col gap-2 p-4">
        <p className="truncate text-meta text-muted-foreground">
          {product.category.name}
        </p>

        <h3 className="font-heading text-h4 font-semibold text-foreground">
          <span className="line-clamp-2">{product.title}</span>
        </h3>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
          <p className="font-heading text-price font-semibold tabular-nums text-foreground">
            <span className="sr-only">Price: </span>
            {formatMoney(product.priceMinor, product.currency)}
          </p>
          <span className="pointer-events-auto relative z-20">
          <AddToCartButton
            productId={product.id}
            productTitle={product.title}
            className="pm-card-action relative z-10 h-10 rounded-sm px-3 text-meta"
          />
          </span>
        </div>
      </div>
    </article>
  );
}
