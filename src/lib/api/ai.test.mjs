import assert from "node:assert/strict";
import test, { afterEach } from "node:test";
import { ApiError } from "@/lib/api/errors";
import { searchCatalogWithAi } from "@/lib/api/ai.ts";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "X-Request-Id": "req_test",
    },
  });
}

function sampleCard() {
  return {
    id: "67d000000000000000000002",
    title: "Minimal Logo Templates",
    slug: "minimal-logo-templates",
    priceMinor: 1500,
    currency: "USD",
    cover: {
      url: "https://cdn.example/minimal-logo.webp",
      altText: "Minimal Logo Templates",
      width: 1200,
      height: 800,
      sortOrder: 0,
    },
    category: { id: "cat-1", name: "Templates", slug: "templates" },
    seller: { id: "seller-1", storeName: "Studio Pixel" },
    createdAt: "2026-12-03T10:00:00.000Z",
  };
}

test("searchCatalogWithAi POSTs { q } and preserves data/meta without auth", async () => {
  const calls = [];
  globalThis.fetch = async (input, init) => {
    calls.push({ input, init });
    return jsonResponse({
      data: [sampleCard()],
      meta: {
        page: 1,
        limit: 24,
        total: 1,
        totalPages: 1,
        aiApplied: true,
        fallback: null,
        plan: {
          keywords: "logo templates",
          categorySlug: "templates",
          maxPriceMinor: 2000,
        },
      },
    });
  };

  const response = await searchCatalogWithAi({
    q: "cheap logo templates under $20",
  });

  assert.equal(calls.length, 1);
  const { input, init } = calls[0];
  assert.equal(input, "/api/v1/ai/catalog-search");
  assert.equal(init.method, "POST");
  assert.deepEqual(JSON.parse(init.body), { q: "cheap logo templates under $20" });
  const headers = new Headers(init.headers);
  assert.equal(headers.get("Accept"), "application/json");
  assert.equal(headers.get("Content-Type"), "application/json");
  assert.equal(headers.get("Authorization"), null);
  assert.equal(init.credentials, "same-origin");
  assert.equal(init.cache, "no-store");

  assert.equal(response.data.length, 1);
  assert.equal(response.data[0].slug, "minimal-logo-templates");
  assert.equal(response.meta.aiApplied, true);
  assert.equal(response.meta.fallback, null);
  if (response.meta.aiApplied) {
    assert.equal(response.meta.plan.keywords, "logo templates");
  }
});

test("searchCatalogWithAi returns keyword fallback meta and recovered notice", async () => {
  globalThis.fetch = async () =>
    jsonResponse({
      data: [],
      meta: {
        page: 1,
        limit: 24,
        total: 0,
        totalPages: 0,
        aiApplied: false,
        fallback: "keyword",
        notice: "AI search limit reached. Showing keyword results.",
      },
    });

  const response = await searchCatalogWithAi({ q: "rare item" });
  assert.deepEqual(response.data, []);
  assert.equal(response.meta.aiApplied, false);
  assert.equal(response.meta.fallback, "keyword");
  assert.equal(response.meta.notice, "AI search limit reached. Showing keyword results.");
});

test("searchCatalogWithAi rejects malformed meta as INVALID_RESPONSE", async () => {
  globalThis.fetch = async () =>
    jsonResponse({
      data: [sampleCard()],
      meta: {
        page: 1,
        limit: 24,
        total: 1,
        totalPages: 1,
        aiApplied: true,
        fallback: null,
      },
    });

  await assert.rejects(
    searchCatalogWithAi({ q: "logo" }),
    (error) =>
      error instanceof ApiError &&
      error.code === "INVALID_RESPONSE" &&
      error.status === null,
  );
});

test("searchCatalogWithAi rejects malformed product cards as INVALID_RESPONSE", async () => {
  globalThis.fetch = async () =>
    jsonResponse({
      data: [{ id: "missing-fields" }],
      meta: {
        page: 1,
        limit: 24,
        total: 1,
        totalPages: 1,
        aiApplied: false,
        fallback: "keyword",
        notice: "AI search is temporarily unavailable. Showing keyword results.",
      },
    });

  await assert.rejects(
    searchCatalogWithAi({ q: "logo" }),
    (error) => error instanceof ApiError && error.code === "INVALID_RESPONSE",
  );
});

test("searchCatalogWithAi preserves server 429 error envelope", async () => {
  globalThis.fetch = async () =>
    jsonResponse(
      {
        error: {
          code: "RATE_LIMITED",
          message: "Too many AI requests. Try again shortly.",
          requestId: "req_rate_1",
        },
      },
      429,
    );

  await assert.rejects(
    searchCatalogWithAi({ q: "logo" }),
    (error) =>
      error instanceof ApiError &&
      error.status === 429 &&
      error.code === "RATE_LIMITED" &&
      error.message === "Too many AI requests. Try again shortly." &&
      error.requestId === "req_rate_1",
  );
});

test("searchCatalogWithAi maps network failures and caller aborts", async () => {
  globalThis.fetch = async () => {
    throw new TypeError("fetch failed");
  };
  await assert.rejects(
    searchCatalogWithAi({ q: "logo" }),
    (error) => error instanceof ApiError && error.code === "NETWORK_ERROR",
  );

  globalThis.fetch = (_input, init) =>
    new Promise((_resolve, reject) => {
      const abort = () => {
        const abortError = new Error("aborted");
        abortError.name = "AbortError";
        reject(abortError);
      };
      if (init.signal?.aborted) abort();
      else init.signal?.addEventListener("abort", abort, { once: true });
    });

  const controller = new AbortController();
  const pending = searchCatalogWithAi({ q: "logo" }, { signal: controller.signal });
  controller.abort();
  await assert.rejects(
    pending,
    (error) => error instanceof ApiError && error.code === "REQUEST_ABORTED",
  );
});
