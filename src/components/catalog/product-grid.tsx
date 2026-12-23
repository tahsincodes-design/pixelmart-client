import { ProductCard } from "@/components/catalog/product-card";
import type { PublicProductCard } from "@/types/catalog";

type ProductGridProps = {
  products: PublicProductCard[];
};

/** Compact product grid: 1 column base, 2 at sm, 3 at xl beside the filter rail. */
export function ProductGrid({ products }: ProductGridProps) {
  return (
    <ul className="pm-product-grid grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {products.map((product) => (
        <li key={product.id} className="min-w-0">
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}
