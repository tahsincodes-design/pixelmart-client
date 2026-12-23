"use client";

import { useId, useState, type FormEvent, type RefObject } from "react";
import { AlertCircle, AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { normalizePriceRange } from "@/features/catalog/url-state";
import { cn } from "@/lib/utils";
import type { CategoryPublic } from "@/types/catalog";

export type CategoriesState =
  | { status: "loading" }
  | { status: "success"; data: CategoryPublic[] }
  | { status: "error"; message: string };

type CategoryPickerProps = {
  /** Native radio group name; keep unique per rendered instance. */
  name: string;
  categories: CategoriesState;
  selected: string | null;
  onChange: (slug: string | null) => void;
  onRetry: () => void;
};

/** Single-select category radios (the public catalog API supports one category). */
export function CategoryPicker({
  name,
  categories,
  selected,
  onChange,
  onRetry,
}: CategoryPickerProps) {
  const prefix = useId();

  if (categories.status === "loading") {
    return (
      <div className="space-y-1" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-10 w-full rounded-sm" />
        ))}
      </div>
    );
  }

  if (categories.status === "error") {
    return (
      <div
        role="alert"
        className="rounded-sm border border-danger-border bg-danger-bg p-3 text-danger"
      >
        <p className="flex items-start gap-2 text-body-sm">
          <AlertTriangle
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0"
            strokeWidth={1.75}
          />
          <span>{categories.message}</span>
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 inline-flex min-h-10 items-center gap-1.5 rounded-sm px-1.5 text-body-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
        >
          <RotateCw aria-hidden="true" className="size-3.5" strokeWidth={2} />
          Try again
        </button>
      </div>
    );
  }

  if (categories.data.length === 0) {
    return (
      <p className="text-body-sm text-secondary">
        No categories are published yet.
      </p>
    );
  }

  const options: ReadonlyArray<{ value: string | null; label: string }> = [
    { value: null, label: "All categories" },
    ...categories.data.map((category) => ({
      value: category.slug as string | null,
      label: category.name,
    })),
  ];

  return (
    <div className="space-y-1">
      {options.map((option) => {
        const checked = selected === option.value;
        const optionId = `${prefix}-${option.value ?? "all"}`;
        return (
          <label
            key={optionId}
            htmlFor={optionId}
            className={cn(
              "flex min-h-8 cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors duration-(--pm-motion-fast) ease-standard hover:border-[var(--border-gold)] hover:bg-[var(--primary)]/35 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus-ring sm:text-[13px]",
              checked
                ? "border-[var(--border-gold)] bg-[#5C1E22] text-[#E4CCA0]"
                : "border-transparent text-[var(--accent-blush)]",
            )}
          >
            <input
              id={optionId}
              type="radio"
              name={name}
              value={option.value ?? ""}
              checked={checked}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={cn(
                "flex size-3.5 shrink-0 items-center justify-center rounded-full border",
                checked ? "border-[var(--accent-gold)]" : "border-[var(--accent-blush)]/55",
              )}
            >
              {checked && (
                <span className="size-1.5 rounded-full bg-[var(--accent-gold)]" />
              )}
            </span>
            <span className="min-w-0 break-words">{option.label}</span>
          </label>
        );
      })}
    </div>
  );
}

type PriceRangeFieldsProps = {
  idPrefix: string;
  minValue: string;
  maxValue: string;
  error: string | null;
  onMinChange: (value: string) => void;
  onMaxChange: (value: string) => void;
};

/** Controlled price bounds inputs shared by the desktop rail and mobile sheet. */
export function PriceRangeFields({
  idPrefix,
  minValue,
  maxValue,
  error,
  onMinChange,
  onMaxChange,
}: PriceRangeFieldsProps) {
  const minId = `${idPrefix}-min`;
  const maxId = `${idPrefix}-max`;
  const messageId = `${idPrefix}-message`;

  return (
    <div>
      <div className="grid grid-cols-2 gap-2.5">
        <div className="min-w-0">
          <label
            htmlFor={minId}
            className="block text-meta font-medium text-secondary"
          >
            Min price
          </label>
          <Input
            id={minId}
            name="minPrice"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            value={minValue}
            onChange={(event) => onMinChange(event.target.value)}
            aria-invalid={error !== null}
            aria-describedby={messageId}
            className="mt-1.5 h-11 rounded-sm border-strong bg-surface px-3 text-base tabular-nums text-foreground md:text-base"
          />
        </div>

        <div className="min-w-0">
          <label
            htmlFor={maxId}
            className="block text-meta font-medium text-secondary"
          >
            Max price
          </label>
          <Input
            id={maxId}
            name="maxPrice"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="Any"
            value={maxValue}
            onChange={(event) => onMaxChange(event.target.value)}
            aria-invalid={error !== null}
            aria-describedby={messageId}
            className="mt-1.5 h-11 rounded-sm border-strong bg-surface px-3 text-base tabular-nums text-foreground md:text-base"
          />
        </div>
      </div>

      {error !== null ? (
        <p
          id={messageId}
          role="alert"
          className="mt-2 flex items-start gap-1.5 text-body-sm text-danger"
        >
          <AlertCircle
            aria-hidden="true"
            className="mt-0.5 size-3.5 shrink-0"
            strokeWidth={2}
          />
          <span>{error}</span>
        </p>
      ) : (
        <p id={messageId} className="mt-2 text-meta text-muted-foreground">
          Amounts like 24 or 24.99.
        </p>
      )}
    </div>
  );
}

type CatalogFiltersRailProps = {
  categories: CategoriesState;
  selectedCategory: string | null;
  initialMinPrice: string | null;
  initialMaxPrice: string | null;
  /** True when any catalog filter (search, category or price) is active. */
  hasActiveFilters: boolean;
  onCategoryChange: (slug: string | null) => void;
  onApplyPrice: (minPrice: string | null, maxPrice: string | null) => void;
  onClearFilters: () => void;
  onRetryCategories: () => void;
};

/**
 * Desktop sticky filter rail. Category changes apply immediately; price bounds
 * validate on submit. Remount via `key` when URL price values change.
 */
export function CatalogFiltersRail({
  categories,
  selectedCategory,
  initialMinPrice,
  initialMaxPrice,
  hasActiveFilters,
  onCategoryChange,
  onApplyPrice,
  onClearFilters,
  onRetryCategories,
}: CatalogFiltersRailProps) {
  const prefix = useId();
  const [minValue, setMinValue] = useState(initialMinPrice ?? "");
  const [maxValue, setMaxValue] = useState(initialMaxPrice ?? "");
  const [priceError, setPriceError] = useState<string | null>(null);

  const canClear =
    hasActiveFilters || minValue !== "" || maxValue !== "";

  function handlePriceSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = normalizePriceRange(minValue, maxValue);
    if (!result.ok) {
      setPriceError(result.message);
      return;
    }
    setPriceError(null);
    onApplyPrice(result.minPrice, result.maxPrice);
  }

  function handleClear() {
    setMinValue("");
    setMaxValue("");
    setPriceError(null);
    onClearFilters();
  }

  return (
    <div>
      <h2 className="font-heading text-h4 font-semibold text-foreground">
        Filters
      </h2>

      <fieldset className="mt-4 min-w-0 border-0 border-t border-subtle p-0 pt-4">
        <legend className="float-left w-full text-label text-foreground">
          Category
        </legend>
        <div className="clear-both pt-2">
          <CategoryPicker
            name={`${prefix}-category`}
            categories={categories}
            selected={selectedCategory}
            onChange={onCategoryChange}
            onRetry={onRetryCategories}
          />
        </div>
      </fieldset>

      <form
        onSubmit={handlePriceSubmit}
        noValidate
        className="mt-5 border-t border-subtle pt-4"
      >
        <h3 className="text-label text-foreground">Price range</h3>
        <div className="mt-2">
          <PriceRangeFields
            idPrefix={`${prefix}-price`}
            minValue={minValue}
            maxValue={maxValue}
            error={priceError}
            onMinChange={(value) => {
              setMinValue(value);
              setPriceError(null);
            }}
            onMaxChange={(value) => {
              setMaxValue(value);
              setPriceError(null);
            }}
          />
        </div>
        <Button
          type="submit"
          variant="secondary"
          className="mt-3 h-11 w-full rounded-sm border border-strong bg-raised px-4 text-button text-foreground hover:border-secondary hover:bg-inset"
        >
          Apply price
        </Button>
      </form>

      <div className="mt-5 border-t border-subtle pt-4">
        <Button
          type="button"
          variant="ghost"
          disabled={!canClear}
          onClick={handleClear}
          className="h-11 w-full justify-start rounded-sm px-2 text-button text-secondary hover:bg-raised hover:text-foreground disabled:bg-transparent disabled:text-disabled"
        >
          Clear all
        </Button>
      </div>
    </div>
  );
}

type CatalogFiltersSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: CategoriesState;
  selectedCategory: string | null;
  initialMinPrice: string | null;
  initialMaxPrice: string | null;
  hasActiveFilters: boolean;
  onCategoryChange: (slug: string | null) => void;
  onApplyPrice: (minPrice: string | null, maxPrice: string | null) => void;
  onClearFilters: () => void;
  onRetryCategories: () => void;
  /** Control that opened the sheet; focus returns here when it closes. */
  returnFocusTo: RefObject<HTMLButtonElement | null>;
};

/**
 * Mobile filter sheet: category radios apply immediately; price bounds apply
 * through the footer button. Remount via `key` when URL price values or the
 * open state change so the fields always start from the applied URL state.
 */
export function CatalogFiltersSheet({
  open,
  onOpenChange,
  categories,
  selectedCategory,
  initialMinPrice,
  initialMaxPrice,
  hasActiveFilters,
  onCategoryChange,
  onApplyPrice,
  onClearFilters,
  onRetryCategories,
  returnFocusTo,
}: CatalogFiltersSheetProps) {
  const prefix = useId();
  const formId = `${prefix}-price-form`;
  const [minValue, setMinValue] = useState(initialMinPrice ?? "");
  const [maxValue, setMaxValue] = useState(initialMaxPrice ?? "");
  const [priceError, setPriceError] = useState<string | null>(null);

  const canClear =
    hasActiveFilters || minValue !== "" || maxValue !== "";

  function handlePriceSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = normalizePriceRange(minValue, maxValue);
    if (!result.ok) {
      setPriceError(result.message);
      return;
    }
    setPriceError(null);
    onApplyPrice(result.minPrice, result.maxPrice);
    onOpenChange(false);
  }

  function handleClear() {
    setMinValue("");
    setMaxValue("");
    setPriceError(null);
    onClearFilters();
    onOpenChange(false);
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        closeLabel="Close filters"
        onCloseAutoFocus={(event) => {
          // This sheet has no Radix Trigger, so return focus to the button
          // that opened it instead of letting focus fall back to <body>.
          event.preventDefault();
          returnFocusTo.current?.focus();
        }}
      >
        <SheetHeader>
          <SheetTitle>Filters</SheetTitle>
          <SheetDescription>
            Narrow products by category or price range.
          </SheetDescription>
        </SheetHeader>

        <SheetBody>
          <fieldset className="min-w-0 border-0 p-0">
            <legend className="text-label text-foreground">Category</legend>
            <div className="mt-2">
              <CategoryPicker
                name={`${prefix}-sheet-category`}
                categories={categories}
                selected={selectedCategory}
                onChange={onCategoryChange}
                onRetry={onRetryCategories}
              />
            </div>
          </fieldset>

          <form
            id={formId}
            onSubmit={handlePriceSubmit}
            noValidate
            className="mt-6 border-t border-subtle pt-5"
          >
            <h3 className="text-label text-foreground">Price range</h3>
            <div className="mt-2">
              <PriceRangeFields
                idPrefix={`${prefix}-sheet-price`}
                minValue={minValue}
                maxValue={maxValue}
                error={priceError}
                onMinChange={(value) => {
                  setMinValue(value);
                  setPriceError(null);
                }}
                onMaxChange={(value) => {
                  setMaxValue(value);
                  setPriceError(null);
                }}
              />
            </div>
          </form>
        </SheetBody>

        <SheetFooter>
          <Button
            type="button"
            variant="ghost"
            disabled={!canClear}
            onClick={handleClear}
            className="h-12 rounded-sm px-4 text-button text-secondary hover:bg-raised hover:text-foreground disabled:bg-transparent disabled:text-disabled"
          >
            Clear all
          </Button>
          <Button
            type="submit"
            form={formId}
            className="h-12 rounded-sm bg-action-primary px-5 text-button text-action-foreground hover:bg-action-primary-hover active:bg-action-primary-active"
          >
            Apply filters
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
