import { api, type PaginationMeta } from "./client";
import type {
  AdminProduct,
  AdminCategory,
  AdminProductListParams,
  AdminProductModerationAction,
  ModerationAssistResult,
} from "@/types/admin";

type RequestOptions = {
  signal?: AbortSignal;
};

export function getAdminCategories(params: { q?: string; active?: boolean; page?: number; limit?: number } = {}, options: RequestOptions = {}) {
  return api.getCollection<AdminCategory[]>("/admin/categories", { query: params, signal: options.signal, authenticated: true });
}

export function createAdminCategory(input: { name: string; slug: string; description?: string; active?: boolean }) {
  return api.post<AdminCategory>("/admin/categories", { body: input, authenticated: true });
}

export function updateAdminCategory(id: string, input: Partial<Pick<AdminCategory, "name" | "slug" | "description" | "active">> & { reason?: string }) {
  return api.request<AdminCategory>(`/admin/categories/${encodeURIComponent(id)}`, { method: "PATCH", body: input, authenticated: true });
}

/** `GET /api/v1/admin/products` — cross-seller moderation queue. */
export function getAdminProducts(
  params: AdminProductListParams = {},
  options: RequestOptions = {},
): Promise<{ data: AdminProduct[]; meta: PaginationMeta }> {
  return api.getCollection<AdminProduct[]>("/admin/products", {
    query: {
      status: params.status,
      sellerId: params.sellerId,
      categoryId: params.categoryId,
      q: params.q,
      page: params.page,
      limit: params.limit,
    },
    signal: options.signal,
    authenticated: true,
  });
}

/** `GET /api/v1/admin/products/:id` — safe moderation detail. */
export function getAdminProduct(
  id: string,
  options: RequestOptions = {},
): Promise<AdminProduct> {
  return api.get<AdminProduct>(`/admin/products/${encodeURIComponent(id)}`, {
    signal: options.signal,
    authenticated: true,
  });
}

/**
 * `POST /api/v1/admin/products/:id/moderation` — guarded admin decision.
 * `categoryId` is only accepted with `approve`, where it reassigns the product
 * to another active category before publishing.
 */
export function moderateAdminProduct(
  id: string,
  action: AdminProductModerationAction,
  reason?: string,
  categoryId?: string,
): Promise<AdminProduct> {
  return api.post<AdminProduct>(
    `/admin/products/${encodeURIComponent(id)}/moderation`,
    {
      body: {
        action,
        ...(reason !== undefined ? { reason } : {}),
        ...(action === "approve" && categoryId !== undefined
          ? { categoryId }
          : {}),
      },
      authenticated: true,
    },
  );
}

/** Requests read-only AI review suggestions for one product. */
export function analyzeAdminProduct(id: string): Promise<ModerationAssistResult> {
  return api.post<ModerationAssistResult>(
    `/admin/products/${encodeURIComponent(id)}/moderation-assist`,
    { body: {}, authenticated: true },
  );
}
