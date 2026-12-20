"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { PaginationMeta } from "@/lib/api";

type PageItem = number | "gap";

function getPageItems(current: number, totalPages: number): PageItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  let start = Math.max(2, current - 1);
  let end = Math.min(totalPages - 1, current + 1);
  if (current <= 3) {
    start = 2;
    end = Math.min(totalPages - 1, 4);
  }
  if (current >= totalPages - 2) {
    start = Math.max(2, totalPages - 3);
    end = totalPages - 1;
  }

  const items: PageItem[] = [1];
  if (start > 2) items.push("gap");
  for (let page = start; page <= end; page += 1) items.push(page);
  if (end < totalPages - 1) items.push("gap");
  items.push(totalPages);
  return items;
}

type CatalogPaginationProps = {
  meta: PaginationMeta;
  currentPage: number;
  buildHref: (page: number) => string;
  /** Called when a pagination link is activated so the results top scrolls into view. */
  onNavigate: () => void;
};

const navButtonClass =
  "h-11 rounded-sm border-strong bg-surface px-3.5 text-button text-foreground hover:bg-raised";

/** URL-driven pagination using links so pages remain shareable and crawlable. */
export function CatalogPagination({
  meta,
  currentPage,
  buildHref,
  onNavigate,
}: CatalogPaginationProps) {
  if (meta.totalPages <= 1) return null;

  const items = getPageItems(currentPage, meta.totalPages);
  const hasPrevious = currentPage > 1;
  const hasNext = currentPage < meta.totalPages;

  return (
    <nav
      aria-label="Catalog pagination"
      className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-subtle pt-6 sm:flex-row"
    >
      <p className="text-body-sm text-secondary tabular-nums">
        Page {currentPage} of {meta.totalPages}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {hasPrevious ? (
          <Button asChild variant="outline" className={navButtonClass}>
            <Link
              href={buildHref(currentPage - 1)}
              scroll={false}
              rel="prev"
              onClick={onNavigate}
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
              Previous
            </Link>
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            disabled
            className={navButtonClass}
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
            Previous
          </Button>
        )}

        <ul className="flex flex-wrap items-center justify-center gap-1">
          {items.map((item, index) =>
            item === "gap" ? (
              <li
                key={`gap-${index}`}
                aria-hidden="true"
                className="px-1 text-secondary"
              >
                …
              </li>
            ) : (
              <li key={item}>
                {item === currentPage ? (
                  <span
                    aria-current="page"
                    className="inline-flex size-11 items-center justify-center rounded-sm border border-action-primary bg-raised font-heading text-button font-semibold text-foreground tabular-nums"
                  >
                    {item}
                  </span>
                ) : (
                  <Link
                    href={buildHref(item)}
                    scroll={false}
                    onClick={onNavigate}
                    aria-label={`Page ${item}`}
                    className={cn(
                      "inline-flex size-11 items-center justify-center rounded-sm border border-transparent text-button font-medium text-secondary tabular-nums transition-colors duration-(--pm-motion-fast) ease-standard hover:border-default hover:bg-raised hover:text-foreground",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
                    )}
                  >
                    {item}
                  </Link>
                )}
              </li>
            ),
          )}
        </ul>

        {hasNext ? (
          <Button asChild variant="outline" className={navButtonClass}>
            <Link
              href={buildHref(currentPage + 1)}
              scroll={false}
              rel="next"
              onClick={onNavigate}
            >
              Next
              <ChevronRight aria-hidden="true" className="size-4" />
            </Link>
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            disabled
            className={navButtonClass}
          >
            Next
            <ChevronRight aria-hidden="true" className="size-4" />
          </Button>
        )}
      </div>
    </nav>
  );
}
