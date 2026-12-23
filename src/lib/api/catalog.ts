import { api, type PaginationMeta } from "./client";
import {
  CATALOG_PAGE_SIZE,
  CATEGORIES_PAGE_SIZE,
} from "./catalog.constants";
import type {
  CatalogListParams,
  CategoryPublic,
  PublicProductCard,
  PublicProductDetail,
} from "@/types/catalog";

export { CATALOG_PAGE_SIZE, CATEGORIES_PAGE_SIZE };

type ReadOptions = {
  signal?: AbortSignal;
  authenticated?: boolean;
};

type CatalogQuery = Record<string, string | number | undefined>;

function toCatalogQuery(params: CatalogListParams): CatalogQuery {
  return {
    q: params.q,
    category: params.category,
    minPriceMinor: params.minPriceMinor,
    maxPriceMinor: params.maxPriceMinor,
    sort: params.sort,
    page: params.page,
    limit: params.limit,
  };
}

/** `GET /api/v1/categories` — active, non-deleted categories sorted by name. */
export function getPublicCategories(
  options: ReadOptions = {},
): Promise<{ data: CategoryPublic[]; meta: PaginationMeta }> {
  return api.getCollection<CategoryPublic[]>("/categories", {
    query: { limit: CATEGORIES_PAGE_SIZE },
    signal: options.signal,
  });
}

/** `GET /api/v1/products` — approved public products with pagination metadata. */
export function getPublicProducts(
  params: CatalogListParams = {},
  options: ReadOptions = {},
): Promise<{ data: PublicProductCard[]; meta: PaginationMeta }> {
  return api.getCollection<PublicProductCard[]>("/products", {
    query: toCatalogQuery(params),
    signal: options.signal,
    authenticated: options.authenticated,
  });
}

/** `GET /api/v1/products/:slug` — public detail, including optional viewer ownership. */
export function getPublicProduct(
  slug: string,
  options: ReadOptions = {},
): Promise<PublicProductDetail> {
  return api.get<PublicProductDetail>(`/products/${encodeURIComponent(slug)}`, {
    signal: options.signal,
    authenticated: options.authenticated,
  });
}

/** Related catalog items selected by category and shared product tags. */
export function getProductRecommendations(
  slug: string,
  options: ReadOptions = {},
): Promise<PublicProductCard[]> {
  return api.get<PublicProductCard[]>(`/products/${encodeURIComponent(slug)}/recommendations`, {
    signal: options.signal,
    authenticated: options.authenticated,
  });
}
