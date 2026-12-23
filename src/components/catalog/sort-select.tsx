"use client";

import { useId } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { CatalogSort } from "@/types/catalog";

const SORT_OPTIONS: ReadonlyArray<{ value: CatalogSort; label: string }> = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];

function isCatalogSort(value: string): value is CatalogSort {
  return SORT_OPTIONS.some((option) => option.value === value);
}

type SortSelectProps = {
  value: CatalogSort;
  onChange: (sort: CatalogSort) => void;
  className?: string;
};

/** Catalog sort control; resets pagination through the caller's URL builder. */
export function SortSelect({ value, onChange, className }: SortSelectProps) {
  const id = useId();

  return (
    <div className={cn("flex min-w-0 items-center gap-2", className)}>
      <label
        htmlFor={id}
        className="shrink-0 text-xs font-medium text-[var(--accent-blush)]"
      >
        Sort
      </label>
      <Select
        value={value}
        onValueChange={(next) => {
          if (isCatalogSort(next)) onChange(next);
        }}
      >
        <SelectTrigger id={id} className="h-9 min-w-0 flex-1 rounded-lg border-[var(--border)] bg-[var(--card-glass)] text-xs text-[var(--foreground)]">
          <SelectValue placeholder="Sort" />
        </SelectTrigger>
        <SelectContent>
          {SORT_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
