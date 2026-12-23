import type { PublicProductCard } from "./catalog";

export interface ListingAssistantInput { name: string; category: string; keyFeatures: string[]; description?: string; tone: "professional" | "friendly" | "concise"; }
export interface ListingAssistantDraft { title: string; description: string; tags: string[]; categorySlug?: string; }

/**
 * CAP-1 shopping assistant contract mirrored from the Express API
 * (`POST /api/v1/ai/catalog-search`). Public product cards only; no private
 * or moderation fields belong here.
 */

/** Hard request cap shared with the backend `q` validator (trimmed length). */
export const CATALOG_SEARCH_MAX_QUERY_LENGTH = 500;

export interface CatalogSearchPlan {
  keywords: string;
  categorySlug?: string;
  minPriceMinor?: number;
  maxPriceMinor?: number;
}

export type CatalogSearchFallback = "keyword";

interface CatalogSearchMetaBase {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** `aiApplied: true` responses include the validated plan and no notice. */
export interface CatalogSearchAiMeta extends CatalogSearchMetaBase {
  aiApplied: true;
  fallback: null;
  plan: CatalogSearchPlan;
  notice?: undefined;
}

/** Fallback responses are plain keyword results with a server notice. */
export interface CatalogSearchKeywordMeta extends CatalogSearchMetaBase {
  aiApplied: false;
  fallback: CatalogSearchFallback;
  plan?: undefined;
  notice: string;
}

export type CatalogSearchMeta = CatalogSearchAiMeta | CatalogSearchKeywordMeta;

export interface CatalogSearchResponse {
  data: PublicProductCard[];
  meta: CatalogSearchMeta;
}
