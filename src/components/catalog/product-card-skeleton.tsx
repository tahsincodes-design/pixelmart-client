import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors the standard product card: 4:3 preview + category/title/seller/price bars. */
export function ProductCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col overflow-hidden rounded-sm border border-default bg-surface"
    >
      <Skeleton className="aspect-[4/3] w-full rounded-none" />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <Skeleton className="h-3.5 w-20" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="mt-1 h-3.5 w-32" />
        <div className="mt-auto flex items-center justify-between pt-3">
          <Skeleton className="h-6 w-28" />
        </div>
      </div>
    </div>
  );
}
