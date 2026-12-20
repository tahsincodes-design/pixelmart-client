import { ApiClient, type ApiRequestOptions } from "./client";

export interface HealthStatus {
  status: "ok";
  timestamp: string;
}

/**
 * Same-origin operational client for probes mounted outside `/api/v1`.
 * The shared `api` client is versioned to `/api/v1`, so it cannot reach
 * `/healthz` as written.
 */
const operationalApi = new ApiClient({ baseUrl: "" });

/** Calls the unauthenticated liveness probe at `GET /healthz`. */
export function getHealth(
  options: Omit<ApiRequestOptions, "method" | "body"> = {},
): Promise<HealthStatus> {
  return operationalApi.get<HealthStatus>("/healthz", options);
}
