import { api, type ApiRequestOptions } from "./client";

export interface HealthStatus {
  status: "ok";
  timestamp: string;
}

/** Calls the unauthenticated API liveness probe at `GET /api/v1/health`. */
export function getHealth(
  options: Omit<ApiRequestOptions, "method" | "body"> = {},
): Promise<HealthStatus> {
  return api.get<HealthStatus>("/health", options);
}
