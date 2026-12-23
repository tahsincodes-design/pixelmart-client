import assert from "node:assert/strict";
import test from "node:test";
import {
  draftFromProduct,
  toSellerProductInput,
  validateDeliverableFile,
  validateProductDraft,
} from "./product-form.ts";

const CATEGORIES = [{ id: "67a000000000000000000001" }];

function validDraft(overrides = {}) {
  return {
    title: "Focus Timer Kit",
    slug: "focus-timer-kit",
    description: "A calm productivity timer kit for deep work sessions.",
    tags: "",
    priceMinor: "1900",
    currency: "usd",
    categoryId: CATEGORIES[0].id,
    previewMedia: [
      {
        url: "https://cdn.example.com/preview.png",
        altText: "Timer dashboard preview",
        width: "1200",
        height: "800",
      },
    ],
    releaseNotes: "Initial release.",
    ...overrides,
  };
}

test("a complete draft has no validation errors and serializes to the API shape", () => {
  const draft = validDraft();
  assert.deepEqual(validateProductDraft(draft, CATEGORIES), {});
  assert.deepEqual(toSellerProductInput(draft), {
    title: "Focus Timer Kit",
    slug: "focus-timer-kit",
    description: "A calm productivity timer kit for deep work sessions.",
    tags: [],
    priceMinor: 1900,
    currency: "USD",
    categoryId: CATEGORIES[0].id,
    previewMedia: [
      {
        url: "https://cdn.example.com/preview.png",
        altText: "Timer dashboard preview",
        width: 1200,
        height: 800,
        sortOrder: 0,
      },
    ],
    releaseNotes: "Initial release.",
  });
});

test("empty required fields return inline field errors instead of native validation", () => {
  const errors = validateProductDraft(
    {
      title: "",
      slug: "",
      description: "",
      priceMinor: "",
      currency: "",
      categoryId: "",
      previewMedia: [],
      releaseNotes: "",
    },
    CATEGORIES,
  );
  assert.deepEqual(Object.keys(errors), [
    "title",
    "slug",
    "description",
    "priceMinor",
    "categoryId",
  ]);
});

test("slug normalization, currency and URL rules mirror the backend schema", () => {
  const draft = validDraft({
    slug: "  Focus-Timer-Kit ",
    currency: "usd",
    previewMedia: [
      { url: "//evil.example/x.png", altText: "", width: "0", height: "12.5" },
      { url: "ftp://example.com/x.png", altText: "ok", width: "10001", height: "" },
    ],
  });
  const errors = validateProductDraft(draft, CATEGORIES);
  assert.equal(errors.slug, undefined);
  assert.equal(errors.currency, undefined);
  assert.match(errors["previewMedia.0.url"], /root-relative path/);
  assert.ok(errors["previewMedia.0.altText"]);
  assert.ok(errors["previewMedia.0.width"]);
  assert.ok(errors["previewMedia.0.height"]);
  assert.match(errors["previewMedia.1.url"], /root-relative path/);
  assert.ok(errors["previewMedia.1.width"]);
  assert.ok(errors["previewMedia.1.height"]);

  const input = toSellerProductInput(validDraft({ slug: "  Focus-Timer-Kit " }));
  assert.equal(input.slug, "focus-timer-kit");
  assert.equal(input.currency, "USD");
});

test("price and category rules reject invalid values", () => {
  const errors = validateProductDraft(
    validDraft({
      priceMinor: "19.5",
      currency: "US",
      categoryId: "67a000000000000000000099",
    }),
    CATEGORIES,
  );
  assert.match(errors.priceMinor, /whole number/);
  assert.match(errors.currency, /three-letter/);
  assert.match(errors.categoryId, /active product category/);

  assert.match(
    validateProductDraft(validDraft({ priceMinor: "0" }), CATEGORIES).priceMinor,
    /between 1/,
  );
  assert.match(
    validateProductDraft(validDraft({ priceMinor: "2147483648" }), CATEGORIES)
      .priceMinor,
    /between 1/,
  );
});

test("draftFromProduct round-trips an existing product", () => {
  const draft = draftFromProduct({
    title: "Existing",
    slug: "existing",
    description: "An existing product description.",
    priceMinor: 500,
    currency: "USD",
    categoryId: CATEGORIES[0].id,
    previewMedia: [
      {
        url: "/images/existing.png",
        altText: "Existing preview",
        width: 640,
        height: 480,
        sortOrder: 0,
      },
    ],
    releaseNotes: "Notes",
  });
  assert.equal(draft.priceMinor, "500");
  assert.deepEqual(draft.previewMedia, [
    {
      url: "/images/existing.png",
      altText: "Existing preview",
      width: "640",
      height: "480",
    },
  ]);
});

test("deliverable preflight enforces size, extension and MIME allowlist", () => {
  assert.equal(validateDeliverableFile({ name: "guide.pdf", size: 1024, type: "application/pdf" }), null);
  assert.equal(validateDeliverableFile({ name: "clip.MP4", size: 1024, type: "" }), null);
  assert.match(
    validateDeliverableFile({ name: "guide.pdf", size: 0, type: "application/pdf" }),
    /non-empty file/,
  );
  assert.match(
    validateDeliverableFile({
      name: "guide.pdf",
      size: 50 * 1024 * 1024 + 1,
      type: "application/pdf",
    }),
    /50 MiB/,
  );
  assert.match(
    validateDeliverableFile({ name: "archive.zip", size: 1024, type: "application/zip" }),
    /file type is not accepted/,
  );
  assert.match(
    validateDeliverableFile({ name: "guide.pdf", size: 1024, type: "text/html" }),
    /MIME type is not accepted/,
  );
});
