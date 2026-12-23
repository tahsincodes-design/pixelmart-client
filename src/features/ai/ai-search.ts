import { buildCatalogHref, type CatalogHrefState } from "@/features/catalog/url-state";
import type { ApiErrorInfo } from "@/features/catalog/error-message";
import { ApiError, isRecord } from "@/lib/api/errors";
import { formatMoney } from "@/lib/format";
import {
  CATALOG_SEARCH_MAX_QUERY_LENGTH,
  type CatalogSearchMeta,
  type CatalogSearchPlan,
  type CatalogSearchResponse,
} from "@/types/ai";
import type { PublicProductCard } from "@/types/catalog";

/**
 * Pure CAP-1 shopping-assistant helpers: contract validation, query
 * normalization, honest result/fallback description, error copy, and catalog
 * hand-off URLs. Kept dependency-light so Node tests can import this module.
 */

export const AI_QUERY_MAX_LENGTH = CATALOG_SEARCH_MAX_QUERY_LENGTH;

/** Same wording the backend uses when AI degrades to keyword search. */
export const AI_FALLBACK_NOTICE =
  "AI search is temporarily unavailable. Showing keyword results.";

/** Example natural-language prompts, not product data. */
export const AI_SUGGESTED_PROMPTS: readonly string[] = [
  "Cheap logo templates under $20",
  "Minimal UI kits for a mobile app",
  "Lo-fi music for studying",
  "Productivity tools for freelancers",
];

const INT32_MAX = 2_147_483_647;
const CATEGORY_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CONTROL_CHAR_PATTERN = /[\u0000-\u001F\u007F-\u009F]/g;
const CONTROL_CHAR_TEST_PATTERN = /[\u0000-\u001F\u007F-\u009F]/;

const EMPTY_CATALOG_STATE: CatalogHrefState = {
  q: null,
  category: null,
  minPrice: null,
  maxPrice: null,
  sort: "newest",
  page: 1,
};

function invalidAiResponse(): never {
  throw new ApiError({
    status: null,
    code: "INVALID_RESPONSE",
    message: "The AI search returned an unexpected response.",
  });
}

function isProductCard(value: unknown): value is PublicProductCard {
  if (!isRecord(value)) return false;
  if (
    typeof value.id !== "string" ||
    typeof value.title !== "string" ||
    typeof value.slug !== "string" ||
    typeof value.priceMinor !== "number" ||
    !Number.isFinite(value.priceMinor) ||
    typeof value.currency !== "string" ||
    typeof value.createdAt !== "string"
  ) {
    return false;
  }

  if (value.cover !== null) {
    if (!isRecord(value.cover)) return false;
    const { url, altText, width, height, sortOrder } = value.cover;
    if (
      typeof url !== "string" ||
      typeof altText !== "string" ||
      typeof width !== "number" ||
      typeof height !== "number" ||
      typeof sortOrder !== "number"
    ) {
      return false;
    }
  }

  if (!isRecord(value.category)) return false;
  if (
    typeof value.category.id !== "string" ||
    typeof value.category.name !== "string" ||
    typeof value.category.slug !== "string"
  ) {
    return false;
  }

  if (!isRecord(value.seller)) return false;
  if (
    typeof value.seller.id !== "string" ||
    typeof value.seller.storeName !== "string"
  ) {
    return false;
  }

  return true;
}

/** Validates the returned cards just enough to render them safely. */
export function parsePublicProductCards(value: unknown): PublicProductCard[] {
  if (!Array.isArray(value)) return invalidAiResponse();
  if (!value.every(isProductCard)) return invalidAiResponse();
  return value;
}

function parseCatalogSearchPlan(value: unknown): CatalogSearchPlan {
  if (!isRecord(value)) return invalidAiResponse();

  const { keywords, categorySlug, minPriceMinor, maxPriceMinor } = value;

  if (
    typeof keywords !== "string" ||
    keywords.trim() === "" ||
    keywords.length > 100 ||
    CONTROL_CHAR_TEST_PATTERN.test(keywords)
  ) {
    return invalidAiResponse();
  }

  let parsedCategory: string | undefined;
  if (categorySlug !== undefined) {
    if (
      typeof categorySlug !== "string" ||
      !CATEGORY_SLUG_PATTERN.test(categorySlug)
    ) {
      return invalidAiResponse();
    }
    parsedCategory = categorySlug;
  }

  let parsedMin: number | undefined;
  if (minPriceMinor !== undefined) {
    if (
      typeof minPriceMinor !== "number" ||
      !Number.isInteger(minPriceMinor) ||
      minPriceMinor < 0 ||
      minPriceMinor > INT32_MAX
    ) {
      return invalidAiResponse();
    }
    parsedMin = minPriceMinor;
  }

  let parsedMax: number | undefined;
  if (maxPriceMinor !== undefined) {
    if (
      typeof maxPriceMinor !== "number" ||
      !Number.isInteger(maxPriceMinor) ||
      maxPriceMinor < 0 ||
      maxPriceMinor > INT32_MAX
    ) {
      return invalidAiResponse();
    }
    parsedMax = maxPriceMinor;
  }

  if (
    parsedMin !== undefined &&
    parsedMax !== undefined &&
    parsedMin > parsedMax
  ) {
    return invalidAiResponse();
  }

  return {
    keywords: keywords.trim(),
    ...(parsedCategory !== undefined ? { categorySlug: parsedCategory } : {}),
    ...(parsedMin !== undefined ? { minPriceMinor: parsedMin } : {}),
    ...(parsedMax !== undefined ? { maxPriceMinor: parsedMax } : {}),
  };
}

/**
 * Validates the AI search meta envelope according to the backend DTO:
 * `aiApplied: true` carries a plan and no notice; fallback carries `"keyword"`
 * and a notice, and never a plan. Malformed meta becomes `INVALID_RESPONSE`.
 */
export function parseCatalogSearchMeta(value: unknown): CatalogSearchMeta {
  if (!isRecord(value)) return invalidAiResponse();

  const { page, limit, total, totalPages, aiApplied, fallback, plan, notice } =
    value;

  if (typeof page !== "number" || !Number.isInteger(page) || page < 1) {
    return invalidAiResponse();
  }
  if (
    typeof limit !== "number" ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    return invalidAiResponse();
  }
  if (typeof total !== "number" || !Number.isInteger(total) || total < 0) {
    return invalidAiResponse();
  }
  if (
    typeof totalPages !== "number" ||
    !Number.isInteger(totalPages) ||
    totalPages < 0
  ) {
    return invalidAiResponse();
  }
  if (typeof aiApplied !== "boolean") return invalidAiResponse();

  const base = { page, limit, total, totalPages };

  if (aiApplied) {
    if (fallback !== null || notice !== undefined) return invalidAiResponse();
    return {
      ...base,
      aiApplied: true,
      fallback: null,
      plan: parseCatalogSearchPlan(plan),
    };
  }

  if (fallback !== "keyword" || plan !== undefined) return invalidAiResponse();
  if (
    typeof notice !== "string" ||
    notice.trim() === "" ||
    notice.length > 300 ||
    CONTROL_CHAR_TEST_PATTERN.test(notice)
  ) {
    return invalidAiResponse();
  }

  return {
    ...base,
    aiApplied: false,
    fallback: "keyword",
    notice,
  };
}

/** Validates the full `{ data, meta }` response from the AI endpoint. */
export function parseCatalogSearchResponse(
  value: unknown,
): CatalogSearchResponse {
  if (!isRecord(value)) return invalidAiResponse();
  return {
    data: parsePublicProductCards(value.data),
    meta: parseCatalogSearchMeta(value.meta),
  };
}

/** Trims, removes control chars, collapses whitespace and caps at 500 chars. */
export function normalizeAiQuery(value: string): string {
  const cleaned = value
    .replace(CONTROL_CHAR_PATTERN, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length <= AI_QUERY_MAX_LENGTH) return cleaned;
  return cleaned.slice(0, AI_QUERY_MAX_LENGTH).trimEnd();
}

/** Plain-text sanitizer for server notices and plan values shown in the UI. */
export function sanitizeAssistantText(value: string, maxLength = 300): string {
  const cleaned = value
    .replace(CONTROL_CHAR_PATTERN, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length <= maxLength) return cleaned;
  return cleaned.slice(0, maxLength).trimEnd();
}

const AI_FALLBACK_ERROR_CODES: ReadonlySet<string> = new Set([
  "AI_UNAVAILABLE",
  "NETWORK_ERROR",
  "REQUEST_TIMEOUT",
  "SERVICE_UNAVAILABLE",
]);

/**
 * Transport/AI availability failures that should retry the same phrase as a
 * standard catalog keyword search instead of dead-ending the shopper.
 * `RATE_LIMITED` and server `INTERNAL_ERROR` are intentionally excluded.
 */
export function shouldFallbackToKeywordSearch(error: unknown): boolean {
  return error instanceof ApiError && AI_FALLBACK_ERROR_CODES.has(error.code);
}

/** Safe, actionable copy for failed AI search requests. */
export function describeAiSearchError(
  error: unknown,
  fallbackMessage = "We couldn’t complete that search. Try again.",
): ApiErrorInfo {
  if (!(error instanceof ApiError)) {
    return { message: fallbackMessage, reference: null };
  }

  switch (error.code) {
    case "RATE_LIMITED":
      return {
        message:
          "Too many AI searches right now. Wait a moment, then try again.",
        reference: null,
      };
    case "AI_UNAVAILABLE":
      return {
        message: "AI search is unavailable right now. Try again in a moment.",
        reference: null,
      };
    case "NETWORK_ERROR":
      return {
        message:
          "We couldn’t reach PixelMart. Check your connection and try again.",
        reference: null,
      };
    case "REQUEST_TIMEOUT":
      return {
        message: "The AI search took too long. Try again.",
        reference: null,
      };
    case "VALIDATION_ERROR":
    case "INVALID_INPUT":
      return {
        message:
          "That search couldn’t be accepted. Check your wording and try again.",
        reference: null,
      };
    case "INVALID_RESPONSE":
      return {
        message: "The AI search returned an unexpected response. Try again.",
        reference: null,
      };
    case "SERVICE_UNAVAILABLE":
    case "INTERNAL_ERROR":
      return {
        message: "AI search is temporarily unavailable. Try again in a moment.",
        reference: error.requestId,
      };
    default:
      if (error.status !== null && error.status >= 500) {
        return {
          message:
            "AI search is temporarily unavailable. Try again in a moment.",
          reference: error.requestId,
        };
      }
      return {
        message: error.message || fallbackMessage,
        reference: null,
      };
  }
}

export interface AiPlanChip {
  key: "keywords" | "category" | "price";
  label: string;
  value: string;
}

export interface AiResultSummaryOptions {
  /** Notice used when the fallback happened in the client (meta is absent). */
  fallbackNotice?: string;
  /** Optional display names for category slugs, keyed by slug. */
  categoryNamesBySlug?: Readonly<Record<string, string>>;
  /** ISO currency from the returned cards, when one is available. */
  currency?: string | null;
}

export interface AiResultSummary {
  mode: "ai" | "keyword";
  label: string;
  notice: string | null;
  planChips: AiPlanChip[];
}

export function humanizeCategorySlug(slug: string): string {
  const words = slug
    .split("-")
    .filter((part) => part !== "")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1));
  return words.length > 0 ? words.join(" ") : slug;
}

export function formatMinorPriceForChip(
  minor: number,
  currency: string | null | undefined,
): string {
  const code = currency?.trim() ?? "";
  if (code !== "") return formatMoney(minor, code);
  // Empty results carry no product currency; stay truthful and show minor units.
  return `${minor.toLocaleString("en-US")} minor units`;
}

export function buildAiPlanChips(
  plan: CatalogSearchPlan,
  options: Pick<
    AiResultSummaryOptions,
    "categoryNamesBySlug" | "currency"
  > = {},
): AiPlanChip[] {
  const chips: AiPlanChip[] = [];

  const keywords = sanitizeAssistantText(plan.keywords, 100);
  if (keywords !== "") {
    chips.push({ key: "keywords", label: "Keywords", value: keywords });
  }

  if (plan.categorySlug !== undefined) {
    const displayName =
      options.categoryNamesBySlug?.[plan.categorySlug] ??
      humanizeCategorySlug(plan.categorySlug);
    chips.push({
      key: "category",
      label: "Category",
      value: sanitizeAssistantText(displayName, 60),
    });
  }

  const min = plan.minPriceMinor;
  const max = plan.maxPriceMinor;
  if (min !== undefined || max !== undefined) {
    const currency = options.currency ?? null;
    let value: string;
    if (min !== undefined && max !== undefined) {
      value = `${formatMinorPriceForChip(min, currency)} – ${formatMinorPriceForChip(max, currency)}`;
    } else if (min !== undefined) {
      value = `From ${formatMinorPriceForChip(min, currency)}`;
    } else if (max !== undefined) {
      value = `Up to ${formatMinorPriceForChip(max, currency)}`;
    } else {
      value = "";
    }
    if (value !== "") {
      chips.push({ key: "price", label: "Budget", value });
    }
  }

  return chips;
}

/**
 * Derives the honest result presentation. Only `aiApplied: true` responses are
 * ever labelled as AI-assisted; missing meta (client keyword fallback) and
 * backend fallback responses are labelled as keyword results with a notice.
 */
export function describeAiResult(
  meta: CatalogSearchMeta | null,
  options: AiResultSummaryOptions = {},
): AiResultSummary {
  if (meta !== null && meta.aiApplied) {
    return {
      mode: "ai",
      label: "AI-assisted results",
      notice: null,
      planChips: buildAiPlanChips(meta.plan, {
        categoryNamesBySlug: options.categoryNamesBySlug,
        currency: options.currency,
      }),
    };
  }

  const rawNotice =
    meta !== null ? meta.notice : (options.fallbackNotice ?? AI_FALLBACK_NOTICE);
  const notice = sanitizeAssistantText(rawNotice, 300);
  return {
    mode: "keyword",
    label: "Keyword results",
    notice: notice !== "" ? notice : AI_FALLBACK_NOTICE,
    planChips: [],
  };
}

export function getResultCurrency(
  products: readonly PublicProductCard[],
): string | null {
  for (const product of products) {
    const currency = product.currency.trim();
    if (currency !== "") return currency;
  }
  return null;
}

export function describeAiResultCount(shown: number, total: number): string {
  const safeTotal = Math.max(0, Math.floor(total));
  if (safeTotal === 0) return "No products found";
  if (safeTotal === 1) return "1 product found";
  const safeShown = Math.max(0, Math.min(Math.floor(shown), safeTotal));
  if (safeShown < safeTotal) {
    return `${safeShown} of ${safeTotal} products shown`;
  }
  return `${safeTotal} products found`;
}

/** Converts minor units to the major-unit string accepted by catalog URLs. */
export function minorToPriceInput(minor: number): string {
  if (minor % 100 === 0) return String(minor / 100);
  return (minor / 100).toFixed(2);
}

/** Keyword-search URL for the original phrase (catalog caps `q` at 100). */
export function buildKeywordSearchHref(query: string): string {
  return buildCatalogHref(EMPTY_CATALOG_STATE, { q: query });
}

/**
 * Catalog URL using the validated plan: keywords become `q`, category becomes
 * `category`, and price bounds become major-unit `minPrice`/`maxPrice`.
 */
export function buildAiRefineHref(
  plan: CatalogSearchPlan | null,
  query: string,
): string {
  if (plan === null) return buildKeywordSearchHref(query);

  return buildCatalogHref(EMPTY_CATALOG_STATE, {
    q: plan.keywords,
    category: plan.categorySlug ?? null,
    minPrice:
      plan.minPriceMinor !== undefined
        ? minorToPriceInput(plan.minPriceMinor)
        : null,
    maxPrice:
      plan.maxPriceMinor !== undefined
        ? minorToPriceInput(plan.maxPriceMinor)
        : null,
  });
}
