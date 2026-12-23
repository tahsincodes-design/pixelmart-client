import assert from "node:assert/strict";
import test from "node:test";
import {
  AI_FALLBACK_NOTICE,
  describeAiResult,
  describeAiResultCount,
} from "@/features/ai/ai-search.ts";
import { runAiSearchFlow } from "@/features/ai/ai-search-flow.ts";
import { ApiError } from "@/lib/api/errors";

const KEYWORD_LIMIT = 24;

function product(overrides = {}) {
  return {
    id: "prod-1",
    title: "Minimal Logo Templates",
    slug: "minimal-logo-templates",
    priceMinor: 1500,
    currency: "USD",
    cover: null,
    category: { id: "cat-1", name: "Templates", slug: "templates" },
    seller: { id: "seller-1", storeName: "Studio Pixel" },
    createdAt: "2026-12-03T10:00:00.000Z",
    ...overrides,
  };
}

function aiResponse(overrides = {}) {
  return {
    data: [product()],
    meta: {
      page: 1,
      limit: 24,
      total: 1,
      totalPages: 1,
      aiApplied: true,
      fallback: null,
      plan: { keywords: "logo templates", maxPriceMinor: 2000 },
      ...overrides,
    },
  };
}

function keywordMeta(overrides = {}) {
  return {
    page: 1,
    limit: 24,
    total: 0,
    totalPages: 0,
    ...overrides,
  };
}

function apiError(code, status = null) {
  return new ApiError({ status, code, message: `${code} failure` });
}

function deps(overrides = {}) {
  return {
    signal: new AbortController().signal,
    keywordLimit: KEYWORD_LIMIT,
    searchCatalog: async () => aiResponse(),
    searchKeyword: async () => ({ data: [], meta: keywordMeta() }),
    ...overrides,
  };
}

test("successful AI search keeps meta and never calls keyword search", async () => {
  let keywordCalls = 0;
  const result = await runAiSearchFlow(
    "cheap logo templates under $20",
    deps({
      searchKeyword: async () => {
        keywordCalls += 1;
        return { data: [], meta: keywordMeta() };
      },
    }),
  );

  assert.equal(keywordCalls, 0);
  assert.equal(result.status, "success");
  if (result.status !== "success") return;
  assert.equal(result.result.products.length, 1);
  assert.equal(result.result.total, 1);
  assert.equal(result.result.fallbackNotice, null);
  assert.equal(result.result.meta?.aiApplied, true);

  const summary = describeAiResult(result.result.meta, {
    currency: result.result.products[0].currency,
  });
  assert.equal(summary.mode, "ai");
  assert.equal(summary.label, "AI-assisted results");
  assert.equal(summary.notice, null);
});

test("backend keyword fallback keeps the server notice and is labelled keyword results", async () => {
  const notice = "AI search limit reached. Showing keyword results.";
  const result = await runAiSearchFlow(
    "rare item",
    deps({
      searchCatalog: async () => ({
        data: [product()],
        meta: {
          page: 1,
          limit: 24,
          total: 1,
          totalPages: 1,
          aiApplied: false,
          fallback: "keyword",
          notice,
        },
      }),
    }),
  );

  assert.equal(result.status, "success");
  if (result.status !== "success") return;
  assert.equal(result.result.fallbackNotice, null);
  assert.equal(result.result.meta?.aiApplied, false);

  const summary = describeAiResult(result.result.meta, {
    fallbackNotice: result.result.fallbackNotice ?? undefined,
  });
  assert.equal(summary.mode, "keyword");
  assert.equal(summary.label, "Keyword results");
  assert.equal(summary.notice, notice);
});

test("empty AI results return an empty success result with honest count text", async () => {
  const result = await runAiSearchFlow(
    "zzzzmissing",
    deps({
      searchCatalog: async () => ({
        data: [],
        meta: {
          page: 1,
          limit: 24,
          total: 0,
          totalPages: 0,
          aiApplied: true,
          fallback: null,
          plan: { keywords: "zzzzmissing" },
        },
      }),
    }),
  );

  assert.equal(result.status, "success");
  if (result.status !== "success") return;
  assert.deepEqual(result.result.products, []);
  assert.equal(result.result.total, 0);
  assert.equal(result.result.fallbackNotice, null);
  assert.equal(
    describeAiResultCount(result.result.products.length, result.result.total),
    "No products found",
  );
  const summary = describeAiResult(result.result.meta);
  assert.equal(summary.mode, "ai");
  assert.deepEqual(summary.planChips, [
    { key: "keywords", label: "Keywords", value: "zzzzmissing" },
  ]);
});

test("AI availability and transport failures fall back to keyword search", async () => {
  for (const code of [
    "AI_UNAVAILABLE",
    "NETWORK_ERROR",
    "REQUEST_TIMEOUT",
    "SERVICE_UNAVAILABLE",
  ]) {
    const keywordCalls = [];
    const fallbackProducts = [product({ id: "kw-1", title: "Keyword result" })];
    const result = await runAiSearchFlow(
      "logo templates",
      deps({
        searchCatalog: async () => {
          throw apiError(code, code === "SERVICE_UNAVAILABLE" ? 503 : null);
        },
        searchKeyword: async (params) => {
          keywordCalls.push(params);
          return {
            data: fallbackProducts,
            meta: keywordMeta({ total: 1, totalPages: 1 }),
          };
        },
      }),
    );

    assert.deepEqual(keywordCalls, [
      { q: "logo templates", page: 1, limit: KEYWORD_LIMIT },
    ]);
    assert.equal(result.status, "success", code);
    if (result.status !== "success") continue;
    assert.equal(result.result.meta, null, code);
    assert.equal(result.result.fallbackNotice, AI_FALLBACK_NOTICE, code);
    assert.equal(result.result.products[0].title, "Keyword result", code);
    assert.equal(result.result.total, 1, code);

    const summary = describeAiResult(result.result.meta, {
      fallbackNotice: result.result.fallbackNotice ?? undefined,
    });
    assert.equal(summary.mode, "keyword", code);
    assert.equal(summary.label, "Keyword results", code);
    assert.equal(summary.notice, AI_FALLBACK_NOTICE, code);
  }
});

test("keyword fallback failure returns a safe error instead of fake results", async () => {
  const result = await runAiSearchFlow(
    "logo templates",
    deps({
      searchCatalog: async () => {
        throw apiError("NETWORK_ERROR");
      },
      searchKeyword: async () => {
        throw apiError("NETWORK_ERROR");
      },
    }),
  );

  assert.equal(result.status, "error");
  if (result.status !== "error") return;
  assert.match(result.error.message, /couldn’t reach PixelMart/);
  assert.equal(result.error.reference, null);
});

test("rate limits and server errors surface as errors without keyword fallback", async () => {
  for (const [code, status] of [
    ["RATE_LIMITED", 429],
    ["INTERNAL_ERROR", 500],
    ["INVALID_RESPONSE", null],
    ["VALIDATION_ERROR", 400],
  ]) {
    let keywordCalls = 0;
    const result = await runAiSearchFlow(
      "logo",
      deps({
        searchCatalog: async () => {
          throw apiError(code, status);
        },
        searchKeyword: async () => {
          keywordCalls += 1;
          return { data: [], meta: keywordMeta() };
        },
      }),
    );

    assert.equal(keywordCalls, 0, code);
    assert.equal(result.status, "error", code);
    if (result.status !== "error") continue;
    if (code === "RATE_LIMITED") {
      assert.match(result.error.message, /Too many AI searches/);
    }
  }
});

test("aborted searches resolve as aborted, ignore stale responses and skip fallback", async () => {
  const controller = new AbortController();
  controller.abort();
  const abortedBefore = await runAiSearchFlow(
    "logo",
    deps({ signal: controller.signal }),
  );
  assert.deepEqual(abortedBefore, { status: "aborted" });

  const staleController = new AbortController();
  let keywordCalls = 0;
  const stale = await runAiSearchFlow(
    "logo",
    deps({
      signal: staleController.signal,
      searchCatalog: async () => {
        staleController.abort();
        // Simulate a response that still arrives after the caller aborted.
        return aiResponse();
      },
      searchKeyword: async () => {
        keywordCalls += 1;
        return { data: [], meta: keywordMeta() };
      },
    }),
  );
  assert.deepEqual(stale, { status: "aborted" });
  assert.equal(keywordCalls, 0);

  const abortingController = new AbortController();
  const aborting = runAiSearchFlow(
    "logo",
    deps({
      signal: abortingController.signal,
      searchCatalog: () => {
        abortingController.abort();
        return Promise.reject(
          new ApiError({
            status: null,
            code: "REQUEST_ABORTED",
            message: "The API request was cancelled.",
          }),
        );
      },
    }),
  );
  assert.deepEqual(await aborting, { status: "aborted" });
});
