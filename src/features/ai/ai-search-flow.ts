import { describeApiError, type ApiErrorInfo } from "@/features/catalog/error-message";
import { ApiError } from "@/lib/api/errors";
import type { PaginationMeta } from "@/lib/api/client";
import type { CatalogSearchResponse } from "@/types/ai";
import type { PublicProductCard } from "@/types/catalog";
import {
  AI_FALLBACK_NOTICE,
  describeAiSearchError,
  shouldFallbackToKeywordSearch,
} from "./ai-search";

export interface AiSearchOutcome {
  products: PublicProductCard[];
  total: number;
  /** Present for backend responses (`aiApplied` true or false). */
  meta: CatalogSearchResponse["meta"] | null;
  /** Present only when the client retried the phrase as keyword search. */
  fallbackNotice: string | null;
}

export type AiSearchFlowResult =
  | { status: "success"; result: AiSearchOutcome }
  | { status: "error"; error: ApiErrorInfo }
  | { status: "aborted" };

export interface AiSearchFlowDeps {
  signal: AbortSignal;
  /** AI catalog search call (public endpoint). */
  searchCatalog: (
    input: { q: string },
    options: { signal: AbortSignal },
  ) => Promise<CatalogSearchResponse>;
  /** Standard public keyword search, used only for availability failures. */
  searchKeyword: (
    params: { q: string; page: number; limit: number },
    options: { signal: AbortSignal },
  ) => Promise<{ data: PublicProductCard[]; meta: PaginationMeta }>;
  /** Page size used for the keyword fallback (catalog default 24). */
  keywordLimit: number;
}

function isAborted(
  signal: AbortSignal,
  error?: unknown,
): boolean {
  return (
    signal.aborted ||
    (error instanceof ApiError && error.code === "REQUEST_ABORTED")
  );
}

/**
 * Runs one shopping-assistant search:
 * 1. `POST /ai/catalog-search`, keeping the backend's `aiApplied`/fallback meta.
 * 2. On AI availability/transport failures, retries the phrase through the
 *    public keyword catalog endpoint and marks the outcome as keyword fallback.
 * 3. Returns `aborted` for caller cancellation so stale responses are ignored.
 * Rate limits and server errors surface as errors (no automatic fallback).
 */
export async function runAiSearchFlow(
  query: string,
  deps: AiSearchFlowDeps,
): Promise<AiSearchFlowResult> {
  const { signal } = deps;

  try {
    const response = await deps.searchCatalog({ q: query }, { signal });
    if (isAborted(signal)) return { status: "aborted" };
    return {
      status: "success",
      result: {
        products: response.data,
        total: response.meta.total,
        meta: response.meta,
        fallbackNotice: null,
      },
    };
  } catch (error: unknown) {
    if (isAborted(signal, error)) return { status: "aborted" };
    if (!shouldFallbackToKeywordSearch(error)) {
      return { status: "error", error: describeAiSearchError(error) };
    }
  }

  try {
    const fallback = await deps.searchKeyword(
      { q: query, page: 1, limit: deps.keywordLimit },
      { signal },
    );
    if (isAborted(signal)) return { status: "aborted" };
    return {
      status: "success",
      result: {
        products: fallback.data,
        total: fallback.meta.total,
        meta: null,
        fallbackNotice: AI_FALLBACK_NOTICE,
      },
    };
  } catch (fallbackError: unknown) {
    if (isAborted(signal, fallbackError)) return { status: "aborted" };
    return {
      status: "error",
      error: describeApiError(
        fallbackError,
        "We couldn’t load keyword results right now. Try again.",
      ),
    };
  }
}
