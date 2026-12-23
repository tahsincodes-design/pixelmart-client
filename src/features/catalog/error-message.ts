import { ApiError } from "@/lib/api/errors";

export interface ApiErrorInfo {
  message: string;
  /** Safe server request reference, shown only for 5xx responses. */
  reference: string | null;
}

/**
 * Turns any thrown value into safe, actionable copy for catalog surfaces.
 * Server envelope messages are preserved when they are not transport failures;
 * raw exceptions are never exposed.
 */
export function describeApiError(
  error: unknown,
  fallback: string,
): ApiErrorInfo {
  if (!(error instanceof ApiError)) {
    return { message: fallback, reference: null };
  }

  const isServerFailure =
    error.code === "SERVICE_UNAVAILABLE" ||
    error.code === "INTERNAL_ERROR" ||
    (error.status !== null && error.status >= 500);

  if (isServerFailure) {
    return {
      message:
        "The PixelMart catalog is temporarily unavailable. Try again in a moment.",
      reference: error.requestId,
    };
  }

  switch (error.code) {
    case "RATE_LIMITED":
      return {
        message: "Too many requests. Wait a moment, then try again.",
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
        message: "The request took too long. Try again.",
        reference: null,
      };
    case "INVALID_RESPONSE":
      return { message: fallback, reference: null };
    case "VALIDATION_ERROR":
    case "INVALID_INPUT":
      return {
        message:
          "Some filters weren’t accepted. Clear filters and try again.",
        reference: null,
      };
    default:
      return { message: error.message || fallback, reference: null };
  }
}
