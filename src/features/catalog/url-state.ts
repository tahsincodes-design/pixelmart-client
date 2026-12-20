import { CATALOG_PAGE_SIZE } from "@/lib/api/catalog.constants";
import {
  CATALOG_SORTS,
  type CatalogListParams,
  type CatalogSort,
} from "@/types/catalog";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PRICE_PATTERN = /^\d{1,8}(?:\.\d{1,2})?$/;
const MAX_INT32 = 2_147_483_647;
const MAX_PRICE_LABEL = "21,474,836.47";
const MAX_QUERY_LENGTH = 100;

/** Matches the backend category slug contract. */
export function isCategorySlug(value: string): boolean {
  return SLUG_PATTERN.test(value);
}

/** Matches the backend `:slug` contract for `GET /api/v1/products/:slug`. */
export function isProductSlug(value: string): boolean {
  return SLUG_PATTERN.test(value);
}

export function getCategoryCatalogHref(slug: string): string {
  const params = new URLSearchParams({ category: slug });
  return `/products?${params.toString()}`;
}

export type PriceParseResult =
  | { ok: true; value: string | null; minor: number | null }
  | { ok: false; reason: "format" | "too_large" };

/**
 * Parses a major-unit price input (e.g. "24" or "24.99") into minor units for
 * the catalog API. Empty input means "no bound".
 */
export function normalizePriceInput(raw: string): PriceParseResult {
  const value = raw.trim();
  if (value === "") return { ok: true, value: null, minor: null };

  if (!PRICE_PATTERN.test(value)) {
    return { ok: false, reason: "format" };
  }

  const minor = Math.round(Number(value) * 100);
  if (!Number.isSafeInteger(minor) || minor > MAX_INT32) {
    return { ok: false, reason: "too_large" };
  }

  return { ok: true, value, minor };
}

function priceErrorMessage(
  label: "Minimum price" | "Maximum price",
  reason: "format" | "too_large",
): string {
  return reason === "format"
    ? `${label} must be an amount like 24 or 24.99.`
    : `${label} is too high. The highest allowed price is ${MAX_PRICE_LABEL}.`;
}

export type PriceRangeResult =
  | {
      ok: true;
      minPrice: string | null;
      maxPrice: string | null;
      minPriceMinor: number | null;
      maxPriceMinor: number | null;
    }
  | { ok: false; message: string };

/** Validates a min/max pair before it is written to the catalog URL. */
export function normalizePriceRange(
  rawMin: string,
  rawMax: string,
): PriceRangeResult {
  const min = normalizePriceInput(rawMin);
  if (!min.ok) {
    return { ok: false, message: priceErrorMessage("Minimum price", min.reason) };
  }

  const max = normalizePriceInput(rawMax);
  if (!max.ok) {
    return { ok: false, message: priceErrorMessage("Maximum price", max.reason) };
  }

  if (
    min.minor !== null &&
    max.minor !== null &&
    min.minor > max.minor
  ) {
    return {
      ok: false,
      message: "Minimum price can’t be higher than maximum price.",
    };
  }

  return {
    ok: true,
    minPrice: min.value,
    maxPrice: max.value,
    minPriceMinor: min.minor,
    maxPriceMinor: max.minor,
  };
}

export interface CatalogUrlState {
  q: string | null;
  category: string | null;
  minPrice: string | null;
  maxPrice: string | null;
  minPriceMinor: number | null;
  maxPriceMinor: number | null;
  priceError: string | null;
  sort: CatalogSort;
  page: number;
}

type SearchParamsReader = Pick<URLSearchParams, "get">;

function isCatalogSort(value: unknown): value is CatalogSort {
  return (
    typeof value === "string" &&
    (CATALOG_SORTS as readonly string[]).includes(value)
  );
}

function parseSort(value: string | null): CatalogSort {
  return isCatalogSort(value) ? value : "newest";
}

function parsePage(value: string | null): number {
  if (value === null || !/^\d+$/.test(value)) return 1;
  const page = Number(value);
  if (!Number.isSafeInteger(page) || page < 1) return 1;
  return Math.min(page, MAX_INT32);
}

function parseCategory(value: string | null): string | null {
  const slug = value?.trim() ?? "";
  return isCategorySlug(slug) ? slug : null;
}

/** Reads URL-driven catalog state; invalid values fall back to safe defaults. */
export function parseCatalogSearchParams(
  searchParams: SearchParamsReader,
): CatalogUrlState {
  const rawQuery = searchParams.get("q")?.trim() ?? "";
  const q = rawQuery === "" ? null : rawQuery.slice(0, MAX_QUERY_LENGTH);
  const category = parseCategory(searchParams.get("category"));
  const sort = parseSort(searchParams.get("sort"));
  const page = parsePage(searchParams.get("page"));
  const range = normalizePriceRange(
    searchParams.get("minPrice") ?? "",
    searchParams.get("maxPrice") ?? "",
  );

  return {
    q,
    category,
    minPrice: range.ok ? range.minPrice : null,
    maxPrice: range.ok ? range.maxPrice : null,
    minPriceMinor: range.ok ? range.minPriceMinor : null,
    maxPriceMinor: range.ok ? range.maxPriceMinor : null,
    priceError: range.ok ? null : range.message,
    sort,
    page,
  };
}

/** Maps catalog URL state onto the supported `GET /api/v1/products` query. */
export function buildCatalogListParams(
  state: CatalogUrlState,
): CatalogListParams {
  return {
    ...(state.q !== null ? { q: state.q } : {}),
    ...(state.category !== null ? { category: state.category } : {}),
    ...(state.minPriceMinor !== null
      ? { minPriceMinor: state.minPriceMinor }
      : {}),
    ...(state.maxPriceMinor !== null
      ? { maxPriceMinor: state.maxPriceMinor }
      : {}),
    sort: state.sort,
    page: state.page,
    limit: CATALOG_PAGE_SIZE,
  };
}

export type CatalogHrefState = Pick<
  CatalogUrlState,
  "q" | "category" | "minPrice" | "maxPrice" | "sort" | "page"
>;

type CatalogFilterKey = "q" | "category" | "minPrice" | "maxPrice" | "sort";
const FILTER_KEYS: readonly CatalogFilterKey[] = [
  "q",
  "category",
  "minPrice",
  "maxPrice",
  "sort",
];

/**
 * Builds a canonical catalog URL. When any search/filter/sort value changes,
 * `page` resets to 1 unless the caller explicitly supplies a page.
 */
export function buildCatalogHref(
  state: CatalogHrefState,
  updates: Partial<CatalogHrefState> = {},
): string {
  const next = { ...state, ...updates };
  const filterChanged = FILTER_KEYS.some(
    (key) => key in updates && updates[key] !== state[key],
  );
  const page =
    filterChanged && !("page" in updates)
      ? 1
      : parsePage(next.page === undefined ? null : String(next.page));

  const params = new URLSearchParams();

  const q = next.q?.trim() ?? "";
  if (q !== "") params.set("q", q.slice(0, MAX_QUERY_LENGTH));
  if (next.category !== null && isCategorySlug(next.category)) {
    params.set("category", next.category);
  }
  if (next.minPrice !== null) params.set("minPrice", next.minPrice);
  if (next.maxPrice !== null) params.set("maxPrice", next.maxPrice);

  const sort = isCatalogSort(next.sort) ? next.sort : "newest";
  if (sort !== "newest") params.set("sort", sort);
  if (page > 1) params.set("page", String(page));

  const serialized = params.toString();
  return serialized === "" ? "/products" : `/products?${serialized}`;
}

export function hasActiveCatalogFilters(
  state: Pick<CatalogUrlState, "q" | "category" | "minPrice" | "maxPrice">,
): boolean {
  return (
    state.q !== null ||
    state.category !== null ||
    state.minPrice !== null ||
    state.maxPrice !== null
  );
}

export function hasRailFilters(
  state: Pick<CatalogUrlState, "category" | "minPrice" | "maxPrice">,
): boolean {
  return (
    state.category !== null ||
    state.minPrice !== null ||
    state.maxPrice !== null
  );
}

export function countRailFilters(
  state: Pick<CatalogUrlState, "category" | "minPrice" | "maxPrice">,
): number {
  return (
    (state.category !== null ? 1 : 0) +
    (state.minPrice !== null || state.maxPrice !== null ? 1 : 0)
  );
}
