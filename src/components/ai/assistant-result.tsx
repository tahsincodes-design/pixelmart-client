"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Info,
  PackageSearch,
  Search,
  Sparkles,
} from "lucide-react";
import type { AiExchangeResult } from "@/components/providers/shopping-assistant-provider";
import { formatMoney } from "@/lib/format";
import { ProductCard } from "@/components/catalog/product-card";
import {
  buildAiRefineHref,
  buildKeywordSearchHref,
  describeAiResult,
  describeAiResultCount,
  getResultCurrency,
} from "@/features/ai/ai-search";

type AssistantResultProps = {
  query: string;
  result: AiExchangeResult;
  /** Closes the drawer before following a catalog hand-off link. */
  onNavigate: () => void;
};

const primaryLinkClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border border-strong bg-raised px-4 text-button text-foreground transition-colors duration-(--pm-motion-fast) ease-standard hover:bg-inset focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

const secondaryLinkClass =
  "inline-flex min-h-11 items-center gap-1.5 rounded-sm px-2 text-meta text-secondary underline-offset-4 transition-colors duration-(--pm-motion-fast) ease-standard hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

/**
 * One assistant answer. Labels and notices are derived only from returned
 * metadata: `aiApplied: false` / missing meta never reads as AI-assisted.
 */
export function AssistantResult({
  query,
  result,
  onNavigate,
}: AssistantResultProps) {
  const { meta } = result;
  const isAiApplied = meta !== null && meta.aiApplied === true;
  const summary = describeAiResult(meta, {
    currency: getResultCurrency(result.products),
    fallbackNotice: result.fallbackNotice ?? undefined,
  });
  const countText = describeAiResultCount(
    result.products.length,
    result.total,
  );
  const catalogHref = buildAiRefineHref(
    meta !== null && meta.aiApplied ? meta.plan : null,
    query,
  );
  const isEmpty = result.products.length === 0;

  return (
    <div className="space-y-3">
      <div role="status" aria-live="polite" className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-1 text-meta ${
              summary.mode === "ai"
                ? "border-info-border bg-info-bg text-info"
                : "border-default bg-inset text-secondary"
            }`}
          >
            {summary.mode === "ai" ? (
              <Sparkles
                aria-hidden="true"
                className="size-3.5"
                strokeWidth={1.75}
              />
            ) : (
              <Search
                aria-hidden="true"
                className="size-3.5"
                strokeWidth={1.75}
              />
            )}
            {summary.label}
          </span>
          <span className="text-meta tabular-nums text-secondary">
            {countText}
          </span>
        </div>

        {summary.notice !== null && (
          <div className="flex items-start gap-2.5 rounded-sm border border-warning-border bg-warning-bg px-3 py-2.5 text-warning">
            <Info
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
              strokeWidth={1.75}
            />
            <p className="min-w-0 text-body-sm">{summary.notice}</p>
          </div>
        )}

        {summary.planChips.length > 0 && (
          <dl
            aria-label="Search plan used for these results"
            className="flex flex-wrap gap-1.5"
          >
            {summary.planChips.map((chip) => (
              <div
                key={chip.key}
                className="inline-flex max-w-full items-baseline gap-1 rounded-sm border border-default bg-surface px-2 py-1 text-meta"
              >
                <dt className="shrink-0 text-secondary">{chip.label}:</dt>
                <dd className="min-w-0 break-words text-foreground">
                  {chip.value}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3">
        <Link
          href={catalogHref}
          onClick={onNavigate}
          className={`${primaryLinkClass} w-full sm:w-auto`}
        >
          {isAiApplied ? "Refine in catalog" : "Open in catalog"}
          <ArrowUpRight
            aria-hidden="true"
            className="size-4"
            strokeWidth={1.75}
          />
        </Link>
        {isAiApplied && (
          <Link
            href={buildKeywordSearchHref(query)}
            onClick={onNavigate}
            className={secondaryLinkClass}
          >
            Run as keyword search
          </Link>
        )}
      </div>

      {isEmpty ? (
        <div className="rounded-sm border border-default bg-surface p-5">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-sm bg-inset text-secondary"
            >
              <PackageSearch className="size-4" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <h3 className="font-heading text-label font-semibold text-foreground">
                {result.total > 0
                  ? "No products on this page"
                  : "No products matched that search"}
              </h3>
              <p className="mt-1 text-body-sm text-secondary">
                {result.total > 0
                  ? "Open the catalog to browse the full set of results."
                  : "Try different words, a broader budget, or describe the product another way."}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <>
          <ul
            aria-label="Product results"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2"
          >
            {result.products.map((product) => (
              <li key={product.id} className="min-w-0">
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
          {result.products.length > 1 && <section className="overflow-hidden rounded-sm border border-default bg-surface" aria-labelledby="ai-product-comparison">
            <div className="border-b border-subtle px-3 py-2.5"><h3 id="ai-product-comparison" className="font-heading text-label font-semibold">Compare these results</h3><p className="mt-0.5 text-meta text-secondary">Details shown come from each product listing.</p></div>
            <div className="overflow-x-auto"><table className="w-full min-w-[420px] text-left text-meta"><thead><tr className="text-secondary"><th scope="col" className="px-3 py-2 font-medium">Product</th><th scope="col" className="px-3 py-2 font-medium">Category</th><th scope="col" className="px-3 py-2 font-medium">Creator</th><th scope="col" className="px-3 py-2 text-right font-medium">Price</th></tr></thead><tbody>{result.products.slice(0, 4).map((product) => <tr key={product.id} className="border-t border-subtle"><th scope="row" className="max-w-36 truncate px-3 py-2 font-medium text-foreground">{product.title}</th><td className="px-3 py-2 text-secondary">{product.category.name}</td><td className="px-3 py-2 text-secondary">{product.seller.storeName}</td><td className="px-3 py-2 text-right tabular-nums text-foreground">{formatMoney(product.priceMinor, product.currency)}</td></tr>)}</tbody></table></div>
          </section>}
        </>
      )}
    </div>
  );
}
