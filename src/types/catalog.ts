/**
 * Public catalog DTOs mirrored from the Express API contract
 * (`GET /api/v1/products`, `GET /api/v1/products/:slug`,
 * `GET /api/v1/categories`). No private or moderation fields belong here.
 */

export interface PreviewMedia {
  url: string;
  altText: string;
  width: number;
  height: number;
  sortOrder: number;
}

export interface PublicProductCard {
  id: string;
  title: string;
  slug: string;
  priceMinor: number;
  currency: string;
  cover: PreviewMedia | null;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  seller: {
    id: string;
    storeName: string;
  };
  createdAt: string;
}

export interface PublicProductDetail extends PublicProductCard {
  description: string;
  tags: string[];
  previewMedia: PreviewMedia[];
  updatedAt: string;
  viewer: { owned: boolean } | null;
}

export interface CategoryPublic {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export const CATALOG_SORTS = ["newest", "price_asc", "price_desc"] as const;

export type CatalogSort = (typeof CATALOG_SORTS)[number];

export interface CatalogListParams {
  q?: string;
  category?: string;
  minPriceMinor?: number;
  maxPriceMinor?: number;
  sort?: CatalogSort;
  page?: number;
  limit?: number;
}
