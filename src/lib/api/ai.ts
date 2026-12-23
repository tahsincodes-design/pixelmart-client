import { parseCatalogSearchResponse } from "@/features/ai/ai-search";
import type { CatalogSearchResponse } from "@/types/ai";
import type { ListingAssistantDraft, ListingAssistantInput } from "@/types/ai";
import { api } from "./client";

export interface SearchCatalogWithAiInput {
  q: string;
}

export type AiRequestOptions = {
  signal?: AbortSignal;
};

/**
 * `POST /api/v1/ai/catalog-search` — public CAP-1 shopping assistant search.
 *
 * The request body is exactly `{ q }` (trimmed 1–500 chars enforced by the
 * backend). The full `{ data, meta }` envelope is preserved and validated so
 * the UI can tell AI-assisted results apart from keyword fallback. No auth
 * header is attached; optional session cookies follow the API client defaults.
 */
export async function searchCatalogWithAi(
  input: SearchCatalogWithAiInput,
  options: AiRequestOptions = {},
): Promise<CatalogSearchResponse> {
  const envelope = await api.postWithMeta<unknown, unknown>(
    "/ai/catalog-search",
    {
      body: { q: input.q },
      signal: options.signal,
    },
  );
  return parseCatalogSearchResponse(envelope);
}

export async function generateListingDraft(input: ListingAssistantInput, options: AiRequestOptions = {}): Promise<ListingAssistantDraft> {
  const envelope = await api.postWithMeta<ListingAssistantDraft, unknown>("/ai/listing-assistant", { body: input, signal: options.signal });
  return envelope.data;
}
