import assert from "node:assert/strict";
import test from "node:test";
import { ApiError } from "@/lib/api/errors";
import {
  AI_FALLBACK_NOTICE,
  AI_QUERY_MAX_LENGTH,
  AI_SUGGESTED_PROMPTS,
  buildAiPlanChips,
  buildAiRefineHref,
  buildKeywordSearchHref,
  describeAiResult,
  describeAiResultCount,
  describeAiSearchError,
  getResultCurrency,
  humanizeCategorySlug,
  normalizeAiQuery,
  parseCatalogSearchMeta,
  parseCatalogSearchResponse,
  shouldFallbackToKeywordSearch,
} from "@/features/ai/ai-search.ts";

function product(overrides = {}) {
  return {
    id: "prod-1",
    title: "Minimal Logo Templates",
    slug: "minimal-logo-templates",
    priceMinor: 1500,
    currency: "USD",
    cover: {
      url: "/media/logo.webp",
      altText: "Minimal Logo Templates",
      width: 1200,
      height: 900,
      sortOrder: 0,
    },
    category: { id: "cat-1", name: "Templates", slug: "templates" },
    seller: { id: "seller-1", storeName: "Studio Pixel" },
    createdAt: "2026-12-03T10:00:00.000Z",
    ...overrides,
  };
}

function aiMeta(overrides = {}) {
  return {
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
    ...overrides,
  };
}

function fallbackMeta(overrides = {}) {
  return {
    page: 1,
    limit: 24,
    total: 0,
    totalPages: 0,
    aiApplied: false,
    fallback: "keyword",
    notice: "AI search is temporarily unavailable. Showing keyword results.",
    ...overrides,
  };
}

test("normalizeAiQuery trims, strips control chars, collapses whitespace and caps at 500", () => {
  assert.equal(normalizeAiQuery("  cheap   logo\ttemplates\nunder $20  "), "cheap logo templates under $20");
  assert.equal(normalizeAiQuery("   \n\t  "), "");
  assert.equal(normalizeAiQuery("a\u0000b\u007fc"), "a b c");
  assert.equal(AI_QUERY_MAX_LENGTH, 500);
  const exactCap = normalizeAiQuery("a".repeat(600));
  assert.equal(exactCap.length, 500);
  const slicedWords = normalizeAiQuery("word ".repeat(200));
  assert.ok(slicedWords.length <= 500 && slicedWords.length > 0);
  assert.equal(slicedWords.endsWith(" "), false);
  assert.equal(slicedWords, slicedWords.trim());
});

test("suggested prompts are natural-language strings within the request cap", () => {
  assert.ok(AI_SUGGESTED_PROMPTS.length >= 3);
  for (const prompt of AI_SUGGESTED_PROMPTS) {
    assert.equal(typeof prompt, "string");
    assert.ok(prompt.trim().length > 0);
    assert.ok(prompt.length <= AI_QUERY_MAX_LENGTH);
    assert.equal(normalizeAiQuery(prompt), prompt);
  }
});

test("parseCatalogSearchMeta accepts AI-applied meta with a validated plan", () => {
  const meta = parseCatalogSearchMeta(aiMeta());
  assert.equal(meta.aiApplied, true);
  assert.equal(meta.fallback, null);
  assert.equal(meta.notice, undefined);
  if (meta.aiApplied) {
    assert.deepEqual(meta.plan, {
      keywords: "logo templates",
      categorySlug: "templates",
      maxPriceMinor: 2000,
    });
  }
});

test("parseCatalogSearchMeta accepts keyword fallback meta with a notice and no plan", () => {
  const meta = parseCatalogSearchMeta(fallbackMeta());
  assert.equal(meta.aiApplied, false);
  assert.equal(meta.fallback, "keyword");
  assert.equal(meta.notice, "AI search is temporarily unavailable. Showing keyword results.");
  assert.equal(meta.plan, undefined);
});

test("parseCatalogSearchMeta rejects malformed or contract-violating meta", () => {
  const invalidValues = [
    null,
    {},
    aiMeta({ page: 0 }),
    aiMeta({ limit: 101 }),
    aiMeta({ total: -1 }),
    aiMeta({ totalPages: 1.5 }),
    aiMeta({ aiApplied: "true" }),
    aiMeta({ plan: undefined }),
    aiMeta({ plan: { keywords: "" } }),
    aiMeta({ plan: { keywords: "x".repeat(101) } }),
    aiMeta({ plan: { keywords: "bad\u0000keywords" } }),
    aiMeta({ plan: { keywords: "ok", categorySlug: "Not A Slug" } }),
    aiMeta({ plan: { keywords: "ok", minPriceMinor: -1 } }),
    aiMeta({ plan: { keywords: "ok", maxPriceMinor: 2_147_483_648 } }),
    aiMeta({ plan: { keywords: "ok", minPriceMinor: 2000, maxPriceMinor: 1000 } }),
    aiMeta({ notice: "should not be present" }),
    aiMeta({ fallback: "keyword" }),
    fallbackMeta({ aiApplied: true }),
    fallbackMeta({ fallback: null }),
    fallbackMeta({ plan: { keywords: "logo" } }),
    fallbackMeta({ notice: undefined }),
    fallbackMeta({ notice: "" }),
    fallbackMeta({ notice: "x".repeat(301) }),
    fallbackMeta({ notice: "bad\u0000notice" }),
  ];

  for (const value of invalidValues) {
    assert.throws(
      () => parseCatalogSearchMeta(value),
      (error) =>
        error instanceof ApiError &&
        error.code === "INVALID_RESPONSE" &&
        error.status === null,
      `expected INVALID_RESPONSE for ${JSON.stringify(value)}`,
    );
  }
});

test("parseCatalogSearchResponse validates cards and meta together", () => {
  const response = parseCatalogSearchResponse({
    data: [product()],
    meta: aiMeta(),
  });
  assert.equal(response.data.length, 1);
  assert.equal(response.data[0].title, "Minimal Logo Templates");
  assert.equal(response.meta.aiApplied, true);

  const coverless = product({ cover: null });
  assert.equal(
    parseCatalogSearchResponse({ data: [coverless], meta: fallbackMeta() }).data[0].cover,
    null,
  );

  assert.throws(
    () => parseCatalogSearchResponse({ data: "nope", meta: aiMeta() }),
    (error) => error instanceof ApiError && error.code === "INVALID_RESPONSE",
  );
  assert.throws(
    () => parseCatalogSearchResponse({ data: [product({ id: 7 })], meta: aiMeta() }),
    (error) => error instanceof ApiError && error.code === "INVALID_RESPONSE",
  );
  assert.throws(
    () => parseCatalogSearchResponse({ data: [product({ category: null })], meta: aiMeta() }),
    (error) => error instanceof ApiError && error.code === "INVALID_RESPONSE",
  );
  assert.throws(
    () => parseCatalogSearchResponse({ data: [], meta: fallbackMeta({ notice: undefined }) }),
    (error) => error instanceof ApiError && error.code === "INVALID_RESPONSE",
  );
});

test("describeAiResult labels AI results only when aiApplied is true", () => {
  const meta = parseCatalogSearchMeta(aiMeta());
  const summary = describeAiResult(meta, { currency: "USD" });
  assert.equal(summary.mode, "ai");
  assert.equal(summary.label, "AI-assisted results");
  assert.equal(summary.notice, null);
  assert.deepEqual(summary.planChips, [
    { key: "keywords", label: "Keywords", value: "logo templates" },
    { key: "category", label: "Category", value: "Templates" },
    { key: "price", label: "Budget", value: "Up to $20.00 USD" },
  ]);
});

test("describeAiResult labels backend fallback as keyword results with the server notice", () => {
  const meta = parseCatalogSearchMeta(fallbackMeta());
  const summary = describeAiResult(meta, { currency: "USD" });
  assert.equal(summary.mode, "keyword");
  assert.equal(summary.label, "Keyword results");
  assert.equal(summary.notice, "AI search is temporarily unavailable. Showing keyword results.");
  assert.deepEqual(summary.planChips, []);
  assert.notEqual(summary.label, "AI-assisted results");
});

test("describeAiResult handles client keyword fallback without meta and sanitizes the notice", () => {
  const defaultSummary = describeAiResult(null);
  assert.equal(defaultSummary.mode, "keyword");
  assert.equal(defaultSummary.label, "Keyword results");
  assert.equal(defaultSummary.notice, AI_FALLBACK_NOTICE);
  assert.deepEqual(defaultSummary.planChips, []);

  const customSummary = describeAiResult(null, {
    fallbackNotice: "  Keyword   fallback\nused.  ",
  });
  assert.equal(customSummary.notice, "Keyword fallback used.");
});

test("describeAiResult never claims AI results when meta says aiApplied false", () => {
  const meta = parseCatalogSearchMeta(
    fallbackMeta({ notice: "AI search limit reached. Showing keyword results." }),
  );
  const summary = describeAiResult(meta, { fallbackNotice: "ignored" });
  assert.equal(summary.mode, "keyword");
  assert.equal(summary.label, "Keyword results");
  assert.equal(summary.notice, "AI search limit reached. Showing keyword results.");
});

test("buildAiPlanChips formats partial and full price bounds honestly", () => {
  assert.deepEqual(
    buildAiPlanChips(
      {
        keywords: "ui kits",
        categorySlug: "ui-kits",
        minPriceMinor: 1000,
        maxPriceMinor: 2550,
      },
      { currency: "USD" },
    ),
    [
      { key: "keywords", label: "Keywords", value: "ui kits" },
      { key: "category", label: "Category", value: "Ui Kits" },
      { key: "price", label: "Budget", value: "$10.00 USD – $25.50 USD" },
    ],
  );

  assert.deepEqual(
    buildAiPlanChips(
      { keywords: "audio", minPriceMinor: 500 },
      { categoryNamesBySlug: { audio: "Audio & Music" }, currency: "USD" },
    ),
    [
      { key: "keywords", label: "Keywords", value: "audio" },
      { key: "price", label: "Budget", value: "From $5.00 USD" },
    ],
  );

  assert.deepEqual(
    buildAiPlanChips({ keywords: "art", maxPriceMinor: 2000 }, { currency: null }),
    [
      { key: "keywords", label: "Keywords", value: "art" },
      { key: "price", label: "Budget", value: "Up to 2,000 minor units" },
    ],
  );

  assert.deepEqual(
    buildAiPlanChips(
      { keywords: "art", categorySlug: "digital-art" },
      { categoryNamesBySlug: { "digital-art": "Digital Art" } },
    ),
    [
      { key: "keywords", label: "Keywords", value: "art" },
      { key: "category", label: "Category", value: "Digital Art" },
    ],
  );
});

test("humanizeCategorySlug produces readable labels", () => {
  assert.equal(humanizeCategorySlug("ui-kits"), "Ui Kits");
  assert.equal(humanizeCategorySlug("templates"), "Templates");
  assert.equal(humanizeCategorySlug("audio-music"), "Audio Music");
});

test("getResultCurrency uses the first returned product currency", () => {
  assert.equal(getResultCurrency([]), null);
  assert.equal(getResultCurrency([product({ currency: "  " }), product({ currency: " EUR " })]), "EUR");
  assert.equal(getResultCurrency([product({ currency: "USD" })]), "USD");
});

test("describeAiResultCount reports totals and partial pages", () => {
  assert.equal(describeAiResultCount(0, 0), "No products found");
  assert.equal(describeAiResultCount(1, 1), "1 product found");
  assert.equal(describeAiResultCount(3, 3), "3 products found");
  assert.equal(describeAiResultCount(24, 57), "24 of 57 products shown");
  assert.equal(describeAiResultCount(5, 3), "3 products found");
});

test("shouldFallbackToKeywordSearch only covers AI/transport availability failures", () => {
  const error = (code, status = null) =>
    new ApiError({ status, code, message: "failure" });

  for (const code of ["AI_UNAVAILABLE", "NETWORK_ERROR", "REQUEST_TIMEOUT", "SERVICE_UNAVAILABLE"]) {
    assert.equal(shouldFallbackToKeywordSearch(error(code)), true, code);
  }
  for (const code of ["RATE_LIMITED", "INTERNAL_ERROR", "INVALID_RESPONSE", "VALIDATION_ERROR", "REQUEST_ABORTED"]) {
    assert.equal(shouldFallbackToKeywordSearch(error(code)), false, code);
  }
  assert.equal(shouldFallbackToKeywordSearch(new Error("plain")), false);
});

test("describeAiSearchError maps API failures to safe actionable copy", () => {
  const error = (code, status = null, message = "server text", requestId = null) =>
    new ApiError({ status, code, message, requestId });

  assert.match(
    describeAiSearchError(error("RATE_LIMITED", 429)).message,
    /Too many AI searches.*Wait a moment.*try again/,
  );
  assert.equal(describeAiSearchError(error("AI_UNAVAILABLE", 503)).message, "AI search is unavailable right now. Try again in a moment.");
  assert.match(describeAiSearchError(error("NETWORK_ERROR")).message, /connection/);
  assert.match(describeAiSearchError(error("REQUEST_TIMEOUT")).message, /took too long/);
  assert.match(describeAiSearchError(error("VALIDATION_ERROR", 400)).message, /couldn’t be accepted/);
  assert.match(describeAiSearchError(error("INVALID_INPUT", 400)).message, /couldn’t be accepted/);
  assert.match(describeAiSearchError(error("INVALID_RESPONSE")).message, /unexpected response/);

  const unavailable = describeAiSearchError(error("SERVICE_UNAVAILABLE", 503, "upstream down", "req_42"));
  assert.equal(unavailable.message, "AI search is temporarily unavailable. Try again in a moment.");
  assert.equal(unavailable.reference, "req_42");

  const internal = describeAiSearchError(error("INTERNAL_ERROR", 500, "boom", "req_99"));
  assert.equal(internal.reference, "req_99");

  const unknown = describeAiSearchError(new Error("raw secret-ish detail"), "Safe fallback.");
  assert.deepEqual(unknown, { message: "Safe fallback.", reference: null });
});

test("catalog hand-off links preserve plan filters or the original keyword", () => {
  assert.equal(
    buildAiRefineHref(
      {
        keywords: "logo templates",
        categorySlug: "templates",
        minPriceMinor: 1000,
        maxPriceMinor: 2000,
      },
      "ignored when plan exists",
    ),
    "/products?q=logo+templates&category=templates&minPrice=10&maxPrice=20",
  );

  assert.equal(
    buildAiRefineHref({ keywords: "audio loops", maxPriceMinor: 1550 }, "raw"),
    "/products?q=audio+loops&maxPrice=15.50",
  );

  assert.equal(buildAiRefineHref({ minPriceMinor: 0 }, "raw"), "/products?minPrice=0");
  assert.equal(buildAiRefineHref(null, "cheap logo templates under $20"), "/products?q=cheap+logo+templates+under+%2420");
  assert.equal(buildKeywordSearchHref("  ui kits  "), "/products?q=ui+kits");
  assert.equal(buildKeywordSearchHref("").endsWith("/products"), true);
});
