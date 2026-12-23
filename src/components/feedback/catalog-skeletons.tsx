import { ProductCardSkeleton } from "@/components/catalog/product-card-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

/** Results grid skeleton used while filters/sort/page change in place. */
export function CatalogResultsSkeleton({ count = 9 }: { count?: number }) {
  return (
    <div aria-hidden="true">
      <Skeleton className="mb-5 h-5 w-44" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: count }, (_, index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}

/** Route/suspense fallback mirroring the catalog layout: header, search, rail + 9 cards. */
export function CatalogPageSkeleton() {
  return (
    <main
      id="main-content"
      aria-busy="true"
      className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-10"
    >
      <p role="status" className="sr-only">
        Loading products…
      </p>

      <div className="max-w-measure">
        <Skeleton className="h-12 w-80 max-w-full" />
        <Skeleton className="mt-4 h-5 w-full max-w-measure-lead" />
      </div>

      <div className="mt-5 flex gap-2">
        <Skeleton className="h-11 flex-1 rounded-xl" />
        <Skeleton className="h-9 w-20 self-center rounded-lg" />
        <Skeleton className="h-9 w-20 self-center rounded-lg" />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[235px_minmax(0,1fr)] lg:gap-6">
        <div className="hidden lg:block" aria-hidden="true">
          <Skeleton className="h-5 w-24" />
          <div className="mt-4 space-y-1">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-8 w-full rounded-lg" />
            ))}
          </div>
          <Skeleton className="mt-8 h-5 w-28" />
          <div className="mt-4 flex gap-2">
            <Skeleton className="h-11 flex-1" />
            <Skeleton className="h-11 flex-1" />
          </div>
          <Skeleton className="mt-3 h-11 w-28" />
        </div>

        <div className="min-w-0" aria-hidden="true">
          <div className="mb-5 flex items-center justify-between gap-3">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-11 w-40 lg:h-10" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 9 }, (_, index) => (
              <ProductCardSkeleton key={index} />
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

/** Route/suspense fallback mirroring the 7/5 product detail layout. */
export function ProductDetailSkeleton() {
  return (
    <main
      id="main-content"
      aria-busy="true"
      className="container-page py-8 lg:py-10"
    >
      <p role="status" className="sr-only">
        Loading product details…
      </p>

      <Skeleton className="h-4 w-64 max-w-full" aria-hidden="true" />

      <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:gap-10" aria-hidden="true">
        <div className="min-w-0 lg:col-span-7">
          <Skeleton className="aspect-[16/10] w-full rounded-sm" />
          <div className="mt-3 flex max-w-[636px] gap-3 overflow-hidden">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="aspect-[16/10] w-24 shrink-0" />
            ))}
          </div>
        </div>

        <div className="min-w-0 lg:col-span-5">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="mt-4 h-11 w-full" />
          <Skeleton className="mt-2 h-11 w-3/4" />
          <Skeleton className="mt-4 h-4 w-40" />
          <Skeleton className="mt-6 h-10 w-44" />
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
          <div className="mt-6 space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </div>
          <div className="mt-8 space-y-3 border-t border-subtle pt-5">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-4 w-36" />
          </div>
        </div>
      </div>

      <div
        className="mt-12 grid gap-8 border-t border-subtle pt-10 lg:grid-cols-12 lg:gap-10"
        aria-hidden="true"
      >
        <div className="lg:col-span-7">
          <Skeleton className="h-7 w-56" />
          <div className="mt-5 max-w-measure space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
        <div className="lg:col-span-5">
          <div className="rounded-sm border border-default bg-surface p-6">
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="mt-3 h-7 w-48" />
            <Skeleton className="mt-4 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-2/3" />
          </div>
        </div>
      </div>
    </main>
  );
}
