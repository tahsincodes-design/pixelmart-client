import { api, type PaginationMeta } from "./client";
import { env } from "@/lib/env";
import {
  ApiError,
  isRecord,
  parseErrorEnvelope,
  type ApiErrorCode,
} from "@/lib/api/errors";
import { clearAuthAccessToken, getAccessToken } from "@/lib/auth/client";
import type { CategoryPublic } from "@/types/catalog";
import type {
  SellerProduct,
  SellerProductInput,
  SellerProductListParams,
} from "@/types/seller";

type RequestOptions = {
  signal?: AbortSignal;
};

export interface SellerDeliverableUploadResult {
  deliverable: SellerProduct["deliverable"];
  status: SellerProduct["status"];
  published: boolean;
}

function uploadStatusCode(status: number): ApiErrorCode {
  if (status === 401) return "UNAUTHENTICATED";
  if (status === 403) return "FORBIDDEN";
  if (status === 404) return "NOT_FOUND";
  if (status === 409) return "INVALID_STATE";
  if (status === 413) return "FILE_TOO_LARGE";
  if (status === 429) return "RATE_LIMITED";
  return status >= 500 ? "INTERNAL_ERROR" : "INVALID_INPUT";
}

function isSellerProductStatus(
  value: unknown,
): value is SellerProduct["status"] {
  return (
    value === "draft" ||
    value === "pending_review" ||
    value === "approved" ||
    value === "rejected" ||
    value === "archived"
  );
}

function uploadFileRequest(
  productId: string,
  file: File,
  token: string,
  onProgress: (progress: number) => void,
): Promise<SellerDeliverableUploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const baseUrl = env.apiUrl.replace(/\/+$/, "");
    xhr.open(
      "PUT",
      `${baseUrl}/seller/products/${encodeURIComponent(productId)}/deliverable`,
    );
    xhr.withCredentials = /^https?:\/\//i.test(baseUrl);
    xhr.timeout = 120_000;
    xhr.setRequestHeader("Accept", "application/json");
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
      }
    };
    xhr.onerror = () =>
      reject(new ApiError({
        status: null,
        code: "NETWORK_ERROR",
        message: "Unable to reach the PixelMart API. Check your connection and try again.",
      }));
    xhr.ontimeout = () =>
      reject(new ApiError({
        status: null,
        code: "REQUEST_TIMEOUT",
        message: "The upload timed out. Please try again.",
      }));
    xhr.onabort = () =>
      reject(new ApiError({
        status: null,
        code: "REQUEST_ABORTED",
        message: "The upload was cancelled.",
      }));
    xhr.onload = () => {
      let payload: unknown;
      try {
        payload = JSON.parse(xhr.responseText) as unknown;
      } catch {
        reject(new ApiError({
          status: xhr.status,
          code: xhr.status >= 500 ? "INTERNAL_ERROR" : "INVALID_RESPONSE",
          message: xhr.status >= 500
            ? "The PixelMart API is temporarily unavailable."
            : "The API returned an unreadable upload response.",
        }));
        return;
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        const parsed = parseErrorEnvelope(payload);
        reject(new ApiError({
          status: xhr.status,
          code: (parsed?.code ?? uploadStatusCode(xhr.status)) as ApiErrorCode,
          message: parsed?.message ?? "The upload could not be completed.",
          details: parsed?.details,
          requestId: parsed?.requestId,
        }));
        return;
      }

      const data = isRecord(payload) && isRecord(payload.data) ? payload.data : null;
      const status = data?.status;
      const safeStatus = isSellerProductStatus(status);
      if (
        data === null ||
        !isRecord(data.deliverable) ||
        typeof data.deliverable.originalFilename !== "string" ||
        typeof data.deliverable.mimeType !== "string" ||
        typeof data.deliverable.sizeBytes !== "number" ||
        !Number.isSafeInteger(data.deliverable.sizeBytes) ||
        typeof data.deliverable.uploadedAt !== "string" ||
        !safeStatus ||
        typeof data.published !== "boolean"
      ) {
        reject(new ApiError({
          status: xhr.status,
          code: "INVALID_RESPONSE",
          message: "The API returned an unexpected upload response.",
        }));
        return;
      }
      resolve({
        deliverable: {
          originalFilename: data.deliverable.originalFilename,
          mimeType: data.deliverable.mimeType,
          sizeBytes: data.deliverable.sizeBytes,
          uploadedAt: data.deliverable.uploadedAt,
        },
        status,
        published: data.published,
      });
    };

    const body = new FormData();
    body.append("file", file, file.name);
    xhr.send(body);
  });
}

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

/** `PUT /api/v1/seller/products/:id/deliverable` — uploads one private file. */
export async function uploadSellerProductDeliverable(
  id: string,
  file: File,
  onProgress: (progress: number) => void,
): Promise<SellerDeliverableUploadResult> {
  const token = await getAccessToken();
  try {
    return await uploadFileRequest(id, file, token, onProgress);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    try {
      return await uploadFileRequest(id, file, await getAccessToken(true), onProgress);
    } catch (retryError) {
      if (retryError instanceof ApiError && retryError.status === 401) {
        clearAuthAccessToken();
      }
      throw retryError;
    }
  }
}

export interface CreateSellerCategoryInput {
  name: string;
  description?: string;
}

/**
 * `POST /api/v1/seller/categories` — saves a seller-submitted custom category.
 * The server derives the slug, checks duplicates case-insensitively and sets
 * all audit fields.
 */
export function createSellerCategory(
  input: CreateSellerCategoryInput,
): Promise<CategoryPublic> {
  const description = input.description?.trim();
  return api.post<CategoryPublic>("/seller/categories", {
    body: {
      name: input.name.trim(),
      ...(description !== undefined && description !== ""
        ? { description }
        : {}),
    },
    authenticated: true,
  });
}

/** `GET /api/v1/seller/categories?q=...` — seller-only partial category lookup. */
export async function searchSellerCategories(
  query: string,
  options: RequestOptions = {},
): Promise<CategoryPublic[]> {
  const result = await api.getCollection<CategoryPublic[]>("/seller/categories", {
    query: { q: query, page: 1, limit: 20 },
    authenticated: true,
    signal: options.signal,
  });
  return result.data;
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
