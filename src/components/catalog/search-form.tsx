"use client";

import { useState, type FormEvent } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type SearchFormProps = {
  /** Applied query from the URL; remount via key when it changes. */
  initialQuery: string;
  onSearch: (query: string) => void;
};

/** Catalog keyword search form with an explicit submit and a clear control. */
export function SearchForm({ initialQuery, onSearch }: SearchFormProps) {
  const [value, setValue] = useState(initialQuery);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(value.trim());
  }

  function handleClear() {
    setValue("");
    if (initialQuery !== "") onSearch("");
  }

  return (
    <form
      role="search"
      aria-label="Search products"
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 sm:flex-row"
    >
      <div className="relative min-w-0 flex-1">
        <label htmlFor="catalog-search" className="sr-only">
          Search products
        </label>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground"
          strokeWidth={1.75}
        />
        <Input
          id="catalog-search"
          type="search"
          name="q"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          maxLength={100}
          placeholder="Search products, creators or categories"
          autoComplete="off"
          enterKeyHint="search"
          className="h-12 rounded-sm border-strong bg-surface pl-11 pr-12 text-base text-foreground [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden md:text-base"
        />
        {value !== "" && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className="absolute right-1 top-1/2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-sm text-secondary transition-colors duration-(--pm-motion-fast) hover:bg-raised hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
          >
            <X aria-hidden="true" className="size-4" strokeWidth={2} />
          </button>
        )}
      </div>

      <Button
        type="submit"
        className="h-12 w-full shrink-0 gap-2 rounded-sm bg-action-primary px-5 text-button text-action-foreground hover:bg-action-primary-hover active:bg-action-primary-active sm:w-auto"
      >
        <Search aria-hidden="true" className="size-4" strokeWidth={2} />
        Search
      </Button>
    </form>
  );
}
