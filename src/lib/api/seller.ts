import { api, type PaginationMeta } from "./client";
import type {
  SellerProduct,
  SellerProductInput,
  SellerProductListParams,
} from "@/types/seller";

type RequestOptions = {
  signal?: AbortSignal;
};

/** `GET /api/v1/seller/products` — the authenticated seller's own listings. */
export function getSellerProducts(
  params: SellerProductListParams = {},
  options: RequestOptions = {},
): Promise<{ data: SellerProduct[]; meta: PaginationMeta }> {
  return api.getCollection<SellerProduct[]>("/seller/products", {
    query: {
      status: params.status,
      q: params.q,
      page: params.page,
      limit: params.limit,
    },
    signal: options.signal,
    authenticated: true,
  });
}

/** `GET /api/v1/seller/products/:id` — an owned listing for editing. */
export function getSellerProduct(
  id: string,
  options: RequestOptions = {},
): Promise<SellerProduct> {
  return api.get<SellerProduct>(`/seller/products/${encodeURIComponent(id)}`, {
    signal: options.signal,
    authenticated: true,
  });
}

/** `POST /api/v1/seller/products` — creates an unpublished draft. */
export function createSellerProduct(input: SellerProductInput): Promise<SellerProduct> {
  return api.post<SellerProduct>("/seller/products", {
    body: input,
    authenticated: true,
  });
}

/** `PATCH /api/v1/seller/products/:id` — updates an owned listing. */
export function updateSellerProduct(
  id: string,
  input: Partial<SellerProductInput>,
): Promise<SellerProduct> {
  return api.patch<SellerProduct>(`/seller/products/${encodeURIComponent(id)}`, {
    body: input,
    authenticated: true,
  });
}

/** `POST /api/v1/seller/products/:id/submit` — submits an eligible listing. */
export function submitSellerProduct(id: string): Promise<SellerProduct> {
  return api.post<SellerProduct>(
    `/seller/products/${encodeURIComponent(id)}/submit`,
    { body: {}, authenticated: true },
  );
}

/** `POST /api/v1/seller/products/:id/unpublish` — removes an approved listing from public view. */
export function unpublishSellerProduct(id: string): Promise<SellerProduct> {
  return api.post<SellerProduct>(
    `/seller/products/${encodeURIComponent(id)}/unpublish`,
    { body: {}, authenticated: true },
  );
}

/** `POST /api/v1/seller/products/:id/archive` — archives an owned listing. */
export function archiveSellerProduct(id: string): Promise<SellerProduct> {
  return api.post<SellerProduct>(
    `/seller/products/${encodeURIComponent(id)}/archive`,
    { body: {}, authenticated: true },
  );
}
