import { env } from "../env";
import {
  AuthClientError,
  clearAuthAccessToken,
  getAccessToken,
} from "../auth/client";
import {
  ApiError,
  isRecord,
  parseErrorEnvelope,
  type ApiErrorCode,
} from "./errors";

const DEFAULT_TIMEOUT_MS = 15_000;
const JSON_ACCEPT = "application/json";
const JSON_CONTENT_TYPE = "application/json";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS";
type QueryValue = string | number | boolean | null | undefined;

export interface ApiRequestOptions
  extends Omit<RequestInit, "body" | "headers" | "method" | "signal"> {
  method?: HttpMethod;
  query?: Record<string, QueryValue>;
  body?: unknown;
  headers?: HeadersInit;
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Fetch a session-bound JWT, attach it as Bearer, and refresh once after 401. */
  authenticated?: boolean;
}

export interface ApiClientOptions {
  baseUrl?: string;
  defaultTimeoutMs?: number;
  fetchImpl?: typeof fetch;
}

/** Standard pagination metadata returned alongside collection responses. */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface RawEnvelope {
  data: unknown;
  meta: unknown;
}

function parsePaginationMeta(value: unknown): PaginationMeta {
  if (
    !isRecord(value) ||
    typeof value.page !== "number" ||
    typeof value.limit !== "number" ||
    typeof value.total !== "number" ||
    typeof value.totalPages !== "number" ||
    !Number.isInteger(value.page) ||
    !Number.isInteger(value.limit) ||
    !Number.isInteger(value.total) ||
    !Number.isInteger(value.totalPages) ||
    value.page < 1 ||
    value.limit < 1 ||
    value.total < 0 ||
    value.totalPages < 0
  ) {
    throw new ApiError({
      status: null,
      code: "INVALID_RESPONSE",
      message: "The API returned an unexpected pagination response.",
    });
  }

  return {
    page: value.page,
    limit: value.limit,
    total: value.total,
    totalPages: value.totalPages,
  };
}

function trimTrailingSlashes(value: string): string {
  return value.replace(/\/+$/, "");
}

function joinUrl(baseUrl: string, path: string): string {
  const base = trimTrailingSlashes(baseUrl);
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return base === "" ? suffix : `${base}${suffix}`;
}

function buildQuery(query: Record<string, QueryValue> | undefined): string {
  if (query === undefined) return "";

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    params.append(key, String(value));
  }

  const serialized = params.toString();
  return serialized === "" ? "" : `?${serialized}`;
}

function buildHeaders(
  body: unknown,
  headers: HeadersInit | undefined,
): Headers {
  const result = new Headers(headers);
  if (!result.has("Accept")) result.set("Accept", JSON_ACCEPT);
  if (body !== undefined && !result.has("Content-Type")) {
    result.set("Content-Type", JSON_CONTENT_TYPE);
  }
  return result;
}

function isAbsoluteUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

function mapStatusToCode(status: number): ApiErrorCode {
  switch (status) {
    case 400:
      return "INVALID_INPUT";
    case 401:
      return "UNAUTHENTICATED";
    case 403:
      return "FORBIDDEN";
    case 404:
      return "NOT_FOUND";
    case 409:
      return "CONFLICT";
    case 429:
      return "RATE_LIMITED";
    case 503:
      return "SERVICE_UNAVAILABLE";
    default:
      return status >= 500 ? "INTERNAL_ERROR" : "INVALID_INPUT";
  }
}

function defaultMessageForStatus(status: number): string {
  if (status >= 500) return "The PixelMart API is temporarily unavailable.";
  if (status === 404) return "The requested resource was not found.";
  return "The API request failed.";
}

function apiErrorFromAuthError(error: AuthClientError): ApiError {
  return new ApiError({
    status: error.status,
    code: error.code,
    message: error.message,
    cause: error,
  });
}

/**
 * Typed fetch client for the PixelMart REST API.
 *
 * It unwraps the standard `{ data }` success envelope, maps every failure to an
 * `ApiError`, preserves the server error code/details/request ID, and handles
 * network failures, timeouts and caller aborts consistently.
 */
export class ApiClient {
  private readonly baseUrl: string;
  private readonly defaultTimeoutMs: number;
  private readonly defaultCredentials: RequestCredentials;
  private readonly fetchImpl: typeof fetch;

  constructor(options: ApiClientOptions = {}) {
    this.baseUrl = trimTrailingSlashes(options.baseUrl ?? env.apiUrl);
    this.defaultTimeoutMs = options.defaultTimeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.defaultCredentials = isAbsoluteUrl(this.baseUrl)
      ? "include"
      : "same-origin";
    this.fetchImpl =
      options.fetchImpl ??
      ((input, init) => globalThis.fetch(input, init));
  }

  private async requestEnvelope(
    path: string,
    options: ApiRequestOptions = {},
  ): Promise<RawEnvelope> {
    const {
      method = "GET",
      query,
      body,
      headers,
      signal: callerSignal,
      timeoutMs = this.defaultTimeoutMs,
      authenticated = false,
      ...requestInit
    } = options;

    const url = `${joinUrl(this.baseUrl, path)}${buildQuery(query)}`;

    const controller = new AbortController();
    let didTimeout = false;
    const timeoutId =
      timeoutMs > 0
        ? setTimeout(() => {
            didTimeout = true;
            controller.abort();
          }, timeoutMs)
        : null;

    const requestSignal = callerSignal
      ? AbortSignal.any([callerSignal, controller.signal])
      : controller.signal;

    try {
      let accessToken = authenticated ? await getAccessToken() : null;
      const makeRequest = (token: string | null) => {
        const requestHeaders = buildHeaders(body, headers);
        if (token !== null) {
          requestHeaders.set("Authorization", `Bearer ${token}`);
        }

        return this.fetchImpl(url, {
          ...requestInit,
          method,
          headers: requestHeaders,
          body: body === undefined ? undefined : JSON.stringify(body),
          signal: requestSignal,
          credentials: requestInit.credentials ?? this.defaultCredentials,
          cache: requestInit.cache ?? "no-store",
        });
      };

      let response = await makeRequest(accessToken);
      if (authenticated && response.status === 401) {
        accessToken = await getAccessToken(true);
        response = await makeRequest(accessToken);
        if (response.status === 401) clearAuthAccessToken();
      }

      const responseRequestId = response.headers.get("X-Request-Id");

      if (response.status === 204) {
        return { data: undefined, meta: undefined };
      }

      const text = await response.text();
      let payload: unknown = null;

      if (text !== "") {
        try {
          payload = JSON.parse(text) as unknown;
        } catch (error) {
          if (response.ok) {
            throw new ApiError({
              status: response.status,
              code: "INVALID_RESPONSE",
              message: "The API returned an unreadable response.",
              requestId: responseRequestId,
              cause: error,
            });
          }
        }
      }

      if (!response.ok) {
        const parsed = parseErrorEnvelope(payload);
        throw new ApiError({
          status: response.status,
          code: (parsed?.code ?? mapStatusToCode(response.status)) as ApiErrorCode,
          message: parsed?.message ?? defaultMessageForStatus(response.status),
          details: parsed?.details,
          requestId: parsed?.requestId ?? responseRequestId,
        });
      }

      if (!isRecord(payload) || !("data" in payload)) {
        throw new ApiError({
          status: response.status,
          code: "INVALID_RESPONSE",
          message: "The API returned an unexpected response.",
          requestId: responseRequestId,
        });
      }

      return { data: payload.data, meta: payload.meta };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (error instanceof AuthClientError) {
        throw apiErrorFromAuthError(error);
      }

      if (isAbortError(error)) {
        if (callerSignal?.aborted === true) {
          throw new ApiError({
            status: null,
            code: "REQUEST_ABORTED",
            message: "The API request was cancelled.",
            cause: error,
          });
        }

        if (didTimeout) {
          throw new ApiError({
            status: null,
            code: "REQUEST_TIMEOUT",
            message: "The API request timed out. Please try again.",
            cause: error,
          });
        }

        throw new ApiError({
          status: null,
          code: "REQUEST_ABORTED",
          message: "The API request was cancelled.",
          cause: error,
        });
      }

      throw new ApiError({
        status: null,
        code: "NETWORK_ERROR",
        message:
          "Unable to reach the PixelMart API. Check your connection and try again.",
        cause: error,
      });
    } finally {
      if (timeoutId !== null) clearTimeout(timeoutId);
    }
  }

  async request<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
    const envelope = await this.requestEnvelope(path, options);
    return envelope.data as T;
  }

  /**
   * GET a paginated collection, preserving both the unwrapped `data` array and
   * the standard `{ page, limit, total, totalPages }` metadata envelope.
   */
  async getCollection<T>(
    path: string,
    options: Omit<ApiRequestOptions, "method" | "body"> = {},
  ): Promise<{ data: T; meta: PaginationMeta }> {
    const envelope = await this.requestEnvelope(path, {
      ...options,
      method: "GET",
    });
    return {
      data: envelope.data as T,
      meta: parsePaginationMeta(envelope.meta),
    };
  }

  get<T>(
    path: string,
    options: Omit<ApiRequestOptions, "method" | "body"> = {},
  ): Promise<T> {
    return this.request<T>(path, { ...options, method: "GET" });
  }

  async getBlob(
    path: string,
    options: Omit<ApiRequestOptions, "method" | "body"> = {},
  ): Promise<{ blob: Blob; headers: Headers }> {
    const {
      query,
      headers,
      signal: callerSignal,
      timeoutMs = this.defaultTimeoutMs,
      authenticated = false,
      ...requestInit
    } = options;
    const url = `${joinUrl(this.baseUrl, path)}${buildQuery(query)}`;
    const controller = new AbortController();
    let didTimeout = false;
    const timeoutId =
      timeoutMs > 0
        ? setTimeout(() => {
            didTimeout = true;
            controller.abort();
          }, timeoutMs)
        : null;
    const requestSignal = callerSignal
      ? AbortSignal.any([callerSignal, controller.signal])
      : controller.signal;

    try {
      let accessToken = authenticated ? await getAccessToken() : null;
      const makeRequest = (token: string | null) => {
        const requestHeaders = new Headers(headers);
        if (!requestHeaders.has("Accept")) {
          requestHeaders.set("Accept", "application/octet-stream");
        }
        if (token !== null) {
          requestHeaders.set("Authorization", `Bearer ${token}`);
        }
        return this.fetchImpl(url, {
          ...requestInit,
          method: "GET",
          headers: requestHeaders,
          signal: requestSignal,
          credentials: requestInit.credentials ?? this.defaultCredentials,
          cache: requestInit.cache ?? "no-store",
        });
      };

      let response = await makeRequest(accessToken);
      if (authenticated && response.status === 401) {
        accessToken = await getAccessToken(true);
        response = await makeRequest(accessToken);
        if (response.status === 401) clearAuthAccessToken();
      }

      if (!response.ok) {
        const requestId = response.headers.get("X-Request-Id");
        let payload: unknown = null;
        const text = await response.text();
        if (text !== "") {
          try {
            payload = JSON.parse(text) as unknown;
          } catch {
            payload = null;
          }
        }
        const parsed = parseErrorEnvelope(payload);
        throw new ApiError({
          status: response.status,
          code: (parsed?.code ??
            mapStatusToCode(response.status)) as ApiErrorCode,
          message: parsed?.message ?? defaultMessageForStatus(response.status),
          details: parsed?.details,
          requestId: parsed?.requestId ?? requestId,
        });
      }

      if (response.status === 204) {
        throw new ApiError({
          status: response.status,
          code: "INVALID_RESPONSE",
          message: "The API returned an empty download.",
        });
      }
      return { blob: await response.blob(), headers: response.headers };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (error instanceof AuthClientError) {
        throw apiErrorFromAuthError(error);
      }
      if (isAbortError(error)) {
        if (callerSignal?.aborted === true) {
          throw new ApiError({
            status: null,
            code: "REQUEST_ABORTED",
            message: "The API request was cancelled.",
            cause: error,
          });
        }
        if (didTimeout) {
          throw new ApiError({
            status: null,
            code: "REQUEST_TIMEOUT",
            message: "The API request timed out. Please try again.",
            cause: error,
          });
        }
        throw new ApiError({
          status: null,
          code: "REQUEST_ABORTED",
          message: "The API request was cancelled.",
          cause: error,
        });
      }
      throw new ApiError({
        status: null,
        code: "NETWORK_ERROR",
        message:
          "Unable to reach the PixelMart API. Check your connection and try again.",
        cause: error,
      });
    } finally {
      if (timeoutId !== null) clearTimeout(timeoutId);
    }
  }

  post<T>(
    path: string,
    options: Omit<ApiRequestOptions, "method"> = {},
  ): Promise<T> {
    return this.request<T>(path, { ...options, method: "POST" });
  }

  /**
   * POST while preserving the full success envelope (`{ data, meta }`).
   * Used by endpoints whose `meta` carries contract fields beyond pagination,
   * such as `POST /api/v1/ai/catalog-search`.
   */
  async postWithMeta<TData, TMeta = unknown>(
    path: string,
    options: Omit<ApiRequestOptions, "method"> = {},
  ): Promise<{ data: TData; meta: TMeta }> {
    const envelope = await this.requestEnvelope(path, {
      ...options,
      method: "POST",
    });
    return {
      data: envelope.data as TData,
      meta: envelope.meta as TMeta,
    };
  }

  put<T>(
    path: string,
    options: Omit<ApiRequestOptions, "method"> = {},
  ): Promise<T> {
    return this.request<T>(path, { ...options, method: "PUT" });
  }

  patch<T>(
    path: string,
    options: Omit<ApiRequestOptions, "method"> = {},
  ): Promise<T> {
    return this.request<T>(path, { ...options, method: "PATCH" });
  }

  delete<T>(
    path: string,
    options: Omit<ApiRequestOptions, "method"> = {},
  ): Promise<T> {
    return this.request<T>(path, { ...options, method: "DELETE" });
  }
}

export const api = new ApiClient();
