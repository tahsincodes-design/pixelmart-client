import Link from "next/link";
import { PreviewImage } from "@/components/catalog/preview-image";
import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { formatMoney } from "@/lib/format";
import type { PublicProductCard } from "@/types/catalog";

type ProductCardProps = {
  product: PublicProductCard;
};

/** Standard public product card: 4:3 cover, category, title link, seller, price. */
export function ProductCard({ product }: ProductCardProps) {
  const alt = product.cover?.altText.trim() || `${product.title} preview`;
  const sellerName =
    product.seller.storeName.trim() || "Independent seller";

  return (
    <article className="pm-product-card group relative flex h-full flex-col overflow-hidden rounded-sm border border-default bg-surface transition-colors duration-(--pm-motion-base) ease-standard hover:border-strong focus-within:border-strong">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-inset">
        <div className="pm-card-media h-full w-full transition-transform duration-(--pm-motion-base) ease-standard">
          <PreviewImage media={product.cover} alt={alt} fit="cover" />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="truncate text-meta text-muted-foreground">
          {product.category.name}
        </p>

        <h3 className="font-heading text-h4 font-semibold text-foreground">
          <Link
            href={`/products/${product.slug}`}
            title={product.title}
            className="line-clamp-2 rounded-xs underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
          >
            {product.title}
          </Link>
        </h3>

        <p className="truncate text-meta text-secondary">
          by {sellerName}
        </p>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
          <p className="font-heading text-price font-semibold tabular-nums text-foreground">
            <span className="sr-only">Price: </span>
            {formatMoney(product.priceMinor, product.currency)}
          </p>
          <AddToCartButton
            productId={product.id}
            productTitle={product.title}
            className="pm-card-action relative z-10 h-10 rounded-sm px-3 text-meta"
          />
        </div>
      </div>
    </article>
  );
}
