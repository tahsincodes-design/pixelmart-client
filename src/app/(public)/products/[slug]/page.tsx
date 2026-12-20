import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductDetailSkeleton } from "@/components/feedback/catalog-skeletons";
import { ProductDetailView } from "@/components/product/product-detail-view";
import { isProductSlug } from "@/features/catalog/url-state";

type ProductDetailPageProps = {
  params: Promise<{ slug: string }>;
};

/**
 * Malformed slugs can never match a product, so they get the 404 title during
 * server rendering as well as in the browser. Valid slugs use generic metadata;
 * the client view replaces the title with the loaded product or 404 state.
 */
export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  if (!isProductSlug(slug)) {
    return {
      title: "Page not found",
      description:
        "The link may be outdated, or this product is no longer available.",
      robots: { index: false, follow: true },
    };
  }
  return {
    title: "Product details",
    description:
      "View previews, pricing and seller details for a digital product on PixelMart.",
  };
}

export default function ProductDetailPage({ params }: ProductDetailPageProps) {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      {params.then(({ slug }) => (
        <ProductDetailView slug={slug} />
      ))}
    </Suspense>
  );
}
