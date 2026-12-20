/**
 * Known server error codes plus client-side transport failures. The union is
 * intentionally not closed with `string` so consumers get useful autocomplete;
 * unknown server codes are still preserved at runtime.
 */
export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "INVALID_INPUT"
  | "INVALID_FILE_TYPE"
  | "FILE_TOO_LARGE"
  | "INVALID_SIGNATURE"
  | "UNAUTHENTICATED"
  | "SESSION_EXPIRED"
  | "FORBIDDEN"
  | "ACCOUNT_BLOCKED"
  | "NOT_FOUND"
  | "CONFLICT"
  | "ALREADY_OWNED"
  | "PAYMENTS_NOT_CONFIGURED"
  | "CATEGORY_IN_USE"
  | "PENDING_APPLICATION_EXISTS"
  | "LAST_ADMIN_PROTECTED"
  | "SELF_ACTION_FORBIDDEN"
  | "INVALID_STATE"
  | "IDEMPOTENCY_CONFLICT"
  | "CHECKOUT_CONFLICT"
  | "ALREADY_REVIEWED"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR"
  | "SERVICE_UNAVAILABLE"
  | "AI_UNAVAILABLE"
  | "NETWORK_ERROR"
  | "INVALID_RESPONSE"
  | "REQUEST_TIMEOUT"
  | "REQUEST_ABORTED";

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export interface ParsedErrorEnvelope {
  code: string;
  message: string;
  details: ApiErrorDetail[];
  requestId: string | null;
}

export interface ApiErrorOptions {
  status: number | null;
  code: ApiErrorCode;
  message: string;
  details?: readonly ApiErrorDetail[];
  requestId?: string | null;
  cause?: unknown;
}

export class ApiError extends Error {
  readonly status: number | null;
  readonly code: ApiErrorCode;
  readonly details: readonly ApiErrorDetail[];
  readonly requestId: string | null;

  constructor(options: ApiErrorOptions) {
    super(
      options.message,
      options.cause === undefined ? undefined : { cause: options.cause },
    );
    this.name = "ApiError";
    this.status = options.status;
    this.code = options.code;
    this.details = options.details ?? [];
    this.requestId = options.requestId ?? null;
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseDetails(value: unknown): ApiErrorDetail[] {
  if (!Array.isArray(value)) return [];

  const details: ApiErrorDetail[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    if (typeof item.field !== "string" || typeof item.message !== "string") {
      continue;
    }
    details.push({ field: item.field, message: item.message });
  }
  return details;
}

/**
 * Parses the server's `{ error: { code, message, details?, requestId } }`
 * envelope without trusting the shape of the response body.
 */
export function parseErrorEnvelope(
  payload: unknown,
): ParsedErrorEnvelope | null {
  if (!isRecord(payload) || !isRecord(payload.error)) return null;

  const { code, message, details, requestId } = payload.error;
  if (typeof code !== "string" || code === "") return null;
  if (typeof message !== "string" || message === "") return null;

  return {
    code,
    message,
    details: parseDetails(details),
    requestId:
      typeof requestId === "string" && requestId !== "" ? requestId : null,
  };
}
