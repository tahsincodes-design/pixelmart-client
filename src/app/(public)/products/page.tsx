import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogView } from "@/components/catalog/catalog-view";
import { CatalogPageSkeleton } from "@/components/feedback/catalog-skeletons";

export const metadata: Metadata = {
  title: "Browse digital products",
  description:
    "Browse approved digital products from independent creators on PixelMart.",
};

export default function ProductsPage() {
  return (
    <Suspense fallback={<CatalogPageSkeleton />}>
      <CatalogView />
    </Suspense>
  );
}
