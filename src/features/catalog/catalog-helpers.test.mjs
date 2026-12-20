import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCatalogHref,
  buildCatalogListParams,
  countRailFilters,
  getCategoryCatalogHref,
  hasActiveCatalogFilters,
  hasRailFilters,
  isCategorySlug,
  isProductSlug,
  normalizePriceRange,
  parseCatalogSearchParams,
} from "./url-state.ts";
import { formatDate, formatMoney } from "../../lib/format.ts";

function parse(query) {
  return parseCatalogSearchParams(new URLSearchParams(query));
}

test("slug guards match the backend slug regex", () => {
  for (const slug of ["a", "digital-art", "pack-2026", "x1"]) {
    assert.equal(isCategorySlug(slug), true, slug);
    assert.equal(isProductSlug(slug), true, slug);
  }
  for (const slug of [
    "",
    "Digital-Art",
    "-art",
    "art-",
    "a--b",
    "under_score",
    "has space",
    "trailing/",
  ]) {
    assert.equal(isCategorySlug(slug), false, slug);
    assert.equal(isProductSlug(slug), false, slug);
  }
  assert.equal(
    getCategoryCatalogHref("digital-art"),
    "/products?category=digital-art",
  );
});

test("empty and unknown search params fall back to contract defaults", () => {
  assert.deepEqual(parse(""), {
    q: null,
    category: null,
    minPrice: null,
    maxPrice: null,
    minPriceMinor: null,
    maxPriceMinor: null,
    priceError: null,
    sort: "newest",
    page: 1,
  });

  const invalid = parse(
    "q=%20%20&category=Bad_Slug&minPrice=abc&maxPrice=10&sort=oldest&page=abc",
  );
  assert.equal(invalid.q, null);
  assert.equal(invalid.category, null);
  assert.equal(invalid.minPrice, null);
  assert.equal(invalid.maxPrice, null);
  assert.equal(invalid.minPriceMinor, null);
  assert.equal(invalid.maxPriceMinor, null);
  assert.equal(invalid.priceError, "Minimum price must be an amount like 24 or 24.99.");
  assert.equal(invalid.sort, "newest");
  assert.equal(invalid.page, 1);

  assert.equal(parse("page=0").page, 1);
  assert.equal(parse("page=-3").page, 1);
  assert.equal(parse("page=2.5").page, 1);
  assert.equal(parse("page=99999999999999").page, 2_147_483_647);
});

test("valid search params parse into major and minor price bounds", () => {
  const state = parse(
    "q=%20ui%20kit%20&category=ui-kits&minPrice=24.5&maxPrice=99.99&sort=price_asc&page=3",
  );
  assert.equal(state.q, "ui kit");
  assert.equal(state.category, "ui-kits");
  assert.equal(state.minPrice, "24.5");
  assert.equal(state.maxPrice, "99.99");
  assert.equal(state.minPriceMinor, 2450);
  assert.equal(state.maxPriceMinor, 9999);
  assert.equal(state.priceError, null);
  assert.equal(state.sort, "price_asc");
  assert.equal(state.page, 3);

  assert.equal(parse("q=" + "a".repeat(120)).q.length, 100);
  assert.equal(parse("minPrice=0").minPriceMinor, 0);
  assert.equal(parse("maxPrice=21474836.47").maxPriceMinor, 2_147_483_647);
  assert.equal(parse("minPrice=19.9").minPriceMinor, 1990);
  assert.equal(parse("minPrice=0.1").minPriceMinor, 10);
  assert.equal(parse("minPrice=24.999").priceError !== null, true);
});

test("price range validation mirrors backend minor-unit limits", () => {
  assert.deepEqual(normalizePriceRange("", ""), {
    ok: true,
    minPrice: null,
    maxPrice: null,
    minPriceMinor: null,
    maxPriceMinor: null,
  });
  assert.deepEqual(normalizePriceRange(" 24.5 ", ""), {
    ok: true,
    minPrice: "24.5",
    maxPrice: null,
    minPriceMinor: 2450,
    maxPriceMinor: null,
  });
  assert.deepEqual(normalizePriceRange("", "50"), {
    ok: true,
    minPrice: null,
    maxPrice: "50",
    minPriceMinor: null,
    maxPriceMinor: 5000,
  });
  assert.deepEqual(
    normalizePriceRange("21474836.47", "21474836.47"),
    {
      ok: true,
      minPrice: "21474836.47",
      maxPrice: "21474836.47",
      minPriceMinor: 2_147_483_647,
      maxPriceMinor: 2_147_483_647,
    },
  );

  assert.deepEqual(normalizePriceRange("", "21474836.48"), {
    ok: false,
    message:
      "Maximum price is too high. The highest allowed price is 21,474,836.47.",
  });
  assert.deepEqual(normalizePriceRange("-5", ""), {
    ok: false,
    message: "Minimum price must be an amount like 24 or 24.99.",
  });
  assert.deepEqual(normalizePriceRange("10", "9.99"), {
    ok: false,
    message: "Minimum price can’t be higher than maximum price.",
  });
});

test("list params only send supported API query keys", () => {
  const empty = parseCatalogSearchParams(new URLSearchParams(""));
  assert.deepEqual(buildCatalogListParams(empty), {
    sort: "newest",
    page: 1,
    limit: 24,
  });

  const full = parse(
    "q=icons&category=icons&minPrice=10&maxPrice=20&sort=price_desc&page=2",
  );
  assert.deepEqual(buildCatalogListParams(full), {
    q: "icons",
    category: "icons",
    minPriceMinor: 1000,
    maxPriceMinor: 2000,
    sort: "price_desc",
    page: 2,
    limit: 24,
  });
  assert.deepEqual(Object.keys(buildCatalogListParams(full)).sort(), [
    "category",
    "limit",
    "maxPriceMinor",
    "minPriceMinor",
    "page",
    "q",
    "sort",
  ]);

  // An invalid price pair is dropped rather than forwarded to the API.
  const invalidPrice = parse("minPrice=50&maxPrice=10");
  assert.equal("minPriceMinor" in buildCatalogListParams(invalidPrice), false);
  assert.equal("maxPriceMinor" in buildCatalogListParams(invalidPrice), false);
});

test("catalog href builder canonicalizes values and resets page on filter changes", () => {
  const base = parse("q=icons&category=icons&sort=price_asc&page=4");

  assert.equal(buildCatalogHref(base, { page: 5 }), "/products?q=icons&category=icons&sort=price_asc&page=5");
  assert.equal(
    buildCatalogHref(base, { sort: "newest" }),
    "/products?q=icons&category=icons",
  );
  assert.equal(
    buildCatalogHref(base, { q: "new query" }),
    "/products?q=new+query&category=icons&sort=price_asc",
  );
  assert.equal(
    buildCatalogHref(base, { category: null }),
    "/products?q=icons&sort=price_asc",
  );
  assert.equal(
    buildCatalogHref(base, { page: 1 }),
    "/products?q=icons&category=icons&sort=price_asc",
  );
  assert.equal(
    buildCatalogHref(base, { q: null, category: null, sort: "newest", page: 1 }),
    "/products",
  );
  assert.equal(
    buildCatalogHref(base, { minPrice: "10", maxPrice: "20", page: 1 }),
    "/products?q=icons&category=icons&minPrice=10&maxPrice=20&sort=price_asc",
  );

  // Explicit page wins even when a filter also changed.
  assert.equal(
    buildCatalogHref(base, { category: "new-cat", page: 2 }),
    "/products?q=icons&category=new-cat&sort=price_asc&page=2",
  );

  // Non-canonical values are normalized before serialization.
  assert.equal(
    buildCatalogHref(base, {
      q: `  ${"z".repeat(130)}  `,
      category: "Bad Slug",
      sort: "bogus",
      page: 0,
    }),
    `/products?q=${"z".repeat(100)}`,
  );

  assert.equal(
    buildCatalogHref(base, { q: "a&b=c" }),
    "/products?q=a%26b%3Dc&category=icons&sort=price_asc",
  );
});

test("active filter helpers ignore sort and page", () => {
  const none = parse("sort=price_desc&page=3");
  assert.equal(hasActiveCatalogFilters(none), false);
  assert.equal(hasRailFilters(none), false);
  assert.equal(countRailFilters(none), 0);

  const searchOnly = parse("q=icons");
  assert.equal(hasActiveCatalogFilters(searchOnly), true);
  assert.equal(hasRailFilters(searchOnly), false);
  assert.equal(countRailFilters(searchOnly), 0);

  const categoryAndPrice = parse("category=icons&minPrice=10&maxPrice=20");
  assert.equal(hasActiveCatalogFilters(categoryAndPrice), true);
  assert.equal(hasRailFilters(categoryAndPrice), true);
  assert.equal(countRailFilters(categoryAndPrice), 2);
  assert.equal(countRailFilters(parse("maxPrice=20")), 1);
});

test("formatMoney uses Intl minor-unit conversion and appends the ISO code", () => {
  assert.equal(formatMoney(2400, "USD"), "$24.00 USD");
  assert.equal(formatMoney(0, "USD"), "$0.00 USD");
  assert.equal(formatMoney(-500, "USD"), "-$5.00 USD");
  assert.equal(formatMoney(123456, "EUR"), "€1,234.56 EUR");
  assert.equal(formatMoney(1500, "JPY"), "¥1,500 JPY");
  // Codes without a distinct narrow symbol already contain the ISO code; the
  // formatter uses a non-breaking space there, so normalize before comparing.
  assert.equal(
    formatMoney(12345, "KWD").replace(/\u00a0/g, " "),
    "KWD 12.345",
  );
  assert.equal(
    formatMoney(12345, "KWD").match(/KWD/g)?.length,
    1,
  );
  assert.equal(formatMoney(1234, "usd"), "$12.34 USD");
  assert.equal(formatMoney(1234, "ZZZ").replace(/\u00a0/g, " "), "ZZZ 12.34");
  assert.equal(formatMoney(1234, "US"), "12.34 US");
  assert.equal(formatMoney(1234, ""), "12.34");
  assert.equal(formatMoney(Number.NaN, "USD"), "$0.00 USD");
});

test("formatDate renders UTC calendar dates and blanks invalid values", () => {
  assert.equal(formatDate("2026-03-05T23:30:00.000Z"), "Mar 5, 2026");
  assert.equal(formatDate("2026-01-01T00:00:00.000Z"), "Jan 1, 2026");
  assert.equal(formatDate("2026-13-01T00:00:00.000Z"), "");
  assert.equal(formatDate("not-a-date"), "");
  assert.equal(formatDate(""), "");
});
