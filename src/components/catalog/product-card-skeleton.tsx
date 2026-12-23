import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors the compact 16:10 product card. */
export function ProductCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)]"
    >
      <Skeleton className="mx-2 mt-2 aspect-[16/10] rounded-lg" />
      <div className="flex flex-1 flex-col gap-2 p-3">
        <Skeleton className="mt-1 h-4 w-4/5" />
        <div className="mt-auto flex items-center justify-between pt-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-8 w-24 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
