import type { PreviewMedia } from "@/types/catalog";
import type { SellerProduct, SellerProductInput } from "@/types/seller";

export const MAX_PREVIEW_MEDIA = 6;
export const MAX_PREVIEW_URL_LENGTH = 2048;
export const MAX_RELEASE_NOTES_LENGTH = 1000;
export const INT32_MAX = 2_147_483_647;
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const MAX_DELIVERABLE_BYTES = 50 * 1024 * 1024;
export const DELIVERABLE_EXTENSIONS = [
  ".pdf",
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".mp3",
  ".mp4",
  ".webm",
] as const;
export const DELIVERABLE_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "audio/mpeg",
  "video/mp4",
  "video/webm",
] as const;

export type PreviewDraft = {
  url: string;
  altText: string;
  width: string;
  height: string;
};

export type ProductDraft = {
  title: string;
  slug: string;
  description: string;
  tags: string;
  priceMinor: string;
  currency: string;
  categoryId: string;
  previewMedia: PreviewDraft[];
  releaseNotes: string;
};

export type ProductFieldErrors = Record<string, string>;

export function draftFromProduct(product: SellerProduct | null): ProductDraft {
  return {
    title: product?.title ?? "",
    slug: product?.slug ?? "",
    description: product?.description ?? "",
    tags: product?.tags?.join(", ") ?? "",
    priceMinor: product === null ? "" : String(product.priceMinor),
    currency: product?.currency ?? "",
    categoryId: product?.categoryId ?? "",
    previewMedia:
      product?.previewMedia.map((media) => ({
        url: media.url,
        altText: media.altText,
        width: String(media.width),
        height: String(media.height),
      })) ?? [],
    releaseNotes: product?.releaseNotes ?? "",
  };
}

function isPreviewUrlValid(value: string): boolean {
  if (value.startsWith("/")) return !value.startsWith("//");
  try {
    const url = new URL(value);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      url.username === "" &&
      url.password === ""
    );
  } catch {
    return false;
  }
}

function parseBoundedPixelValue(
  raw: string,
  label: "Width" | "Height",
): string | null {
  const value = raw.trim();
  if (value === "" || !/^\d+$/.test(value)) {
    return `Enter a whole-number ${label.toLowerCase()} in pixels.`;
  }
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 1 || number > 10_000) {
    return `${label} must be between 1 and 10,000 pixels.`;
  }
  return null;
}

/**
 * Validates the product draft against the same constraints the Express API
 * enforces, returning user-facing messages keyed by API field path.
 */
export function validateProductDraft(
  draft: ProductDraft,
  categories: readonly { id: string }[] | null = null,
): ProductFieldErrors {
  const errors: ProductFieldErrors = {};

  const title = draft.title.trim();
  if (title.length === 0) {
    errors.title = "Enter a product name.";
  } else if (title.length < 3 || title.length > 120) {
    errors.title = "Product name must be between 3 and 120 characters.";
  }

  const slug = draft.slug.trim().toLowerCase();
  if (slug.length === 0) {
    errors.slug = "Enter a URL slug.";
  } else if (slug.length < 3 || slug.length > 80) {
    errors.slug = "URL slug must be between 3 and 80 characters.";
  } else if (!SLUG_PATTERN.test(slug)) {
    errors.slug =
      "Use lowercase letters, numbers and single hyphens (for example, my-product).";
  }

  const description = draft.description.trim();
  if (description.length < 10) {
    errors.description = "Description must be at least 10 characters.";
  } else if (description.length > 10_000) {
    errors.description = "Description must be 10,000 characters or fewer.";
  }

  const priceRaw = draft.priceMinor.trim();
  if (priceRaw.length === 0) {
    errors.priceMinor = "Enter a price in minor units.";
  } else if (!/^\d+$/.test(priceRaw)) {
    errors.priceMinor = "Enter a whole number of minor units (no decimals or signs).";
  } else {
    const price = Number(priceRaw);
    if (!Number.isSafeInteger(price) || price < 1 || price > INT32_MAX) {
      errors.priceMinor = `Price must be between 1 and ${INT32_MAX.toLocaleString("en-US")} minor units.`;
    }
  }

  const currency = draft.currency.trim().toUpperCase();
  if (currency.length > 0 && !/^[A-Z]{3}$/.test(currency)) {
    errors.currency = "Use a three-letter currency code such as USD, or leave blank.";
  }

  if (draft.categoryId.trim().length === 0) {
    errors.categoryId = "Choose an active product category.";
  } else if (categories !== null) {
    if (categories.length === 0) {
      errors.categoryId = "No active product categories are available yet.";
    } else if (!categories.some((category) => category.id === draft.categoryId)) {
      errors.categoryId = "Choose an active product category from the list.";
    }
  }

  const mediaCount = draft.previewMedia.length;
  if (mediaCount > MAX_PREVIEW_MEDIA) {
    errors.previewMedia = `Add up to ${MAX_PREVIEW_MEDIA} preview images.`;
  }
  draft.previewMedia.forEach((media, index) => {
    const url = media.url.trim();
    if (url.length === 0) {
      errors[`previewMedia.${index}.url`] = "Enter an image URL.";
    } else if (url.length > MAX_PREVIEW_URL_LENGTH) {
      errors[`previewMedia.${index}.url`] =
        `Keep the image URL to ${MAX_PREVIEW_URL_LENGTH.toLocaleString("en-US")} characters or fewer.`;
    } else if (!isPreviewUrlValid(url)) {
      errors[`previewMedia.${index}.url`] =
        "Enter a root-relative path (starting with /) or an http(s) URL without credentials.";
    }

    const altText = media.altText.trim();
    if (altText.length === 0) {
      errors[`previewMedia.${index}.altText`] = "Enter alt text for this image.";
    } else if (altText.length > 160) {
      errors[`previewMedia.${index}.altText`] =
        "Alt text must be 160 characters or fewer.";
    }

    const widthError = parseBoundedPixelValue(media.width, "Width");
    if (widthError !== null) errors[`previewMedia.${index}.width`] = widthError;
    const heightError = parseBoundedPixelValue(media.height, "Height");
    if (heightError !== null) errors[`previewMedia.${index}.height`] = heightError;
  });

  if (draft.releaseNotes.trim().length > MAX_RELEASE_NOTES_LENGTH) {
    errors.releaseNotes = `Release notes must be ${MAX_RELEASE_NOTES_LENGTH.toLocaleString("en-US")} characters or fewer.`;
  }

  const tags = (draft.tags ?? "").split(",").map((tag) => tag.trim()).filter(Boolean);
  if (tags.length > 10 || tags.some((tag) => tag.length > 30)) {
    errors.tags = "Use up to 10 tags, each 30 characters or fewer.";
  }

  return errors;
}

/** Serializes a validated draft into the exact payload the API accepts. */
export function toSellerProductInput(draft: ProductDraft): SellerProductInput {
  const currency = draft.currency.trim().toUpperCase();
  const previewMedia: PreviewMedia[] = draft.previewMedia.map((media, sortOrder) => ({
    url: media.url.trim(),
    altText: media.altText.trim(),
    width: Number(media.width.trim()),
    height: Number(media.height.trim()),
    sortOrder,
  }));

  return {
    title: draft.title.trim(),
    slug: draft.slug.trim().toLowerCase(),
    description: draft.description.trim(),
    tags: (draft.tags ?? "").split(",").map((tag) => tag.trim()).filter(Boolean),
    priceMinor: Number(draft.priceMinor.trim()),
    ...(currency !== "" ? { currency } : {}),
    categoryId: draft.categoryId.trim(),
    previewMedia,
    releaseNotes: draft.releaseNotes.trim(),
  };
}

export type DeliverableFileLike = {
  name: string;
  size: number;
  type: string;
};

/** Client-side preflight for private deliverables; the API re-validates. */
export function validateDeliverableFile(file: DeliverableFileLike): string | null {
  if (!Number.isFinite(file.size) || file.size < 1 || file.size > MAX_DELIVERABLE_BYTES) {
    return "Choose a non-empty file no larger than 50 MiB.";
  }
  const name = file.name.trim().toLowerCase();
  const dot = name.lastIndexOf(".");
  const extension = dot > 0 ? name.slice(dot) : "";
  if (!(DELIVERABLE_EXTENSIONS as readonly string[]).includes(extension)) {
    return "This file type is not accepted. Choose PDF, JPEG, PNG, WebP, MP3, MP4 or WebM.";
  }
  const mimeType = file.type.split(";")[0]?.trim().toLowerCase() ?? "";
  if (
    mimeType !== "" &&
    !(DELIVERABLE_MIME_TYPES as readonly string[]).includes(mimeType)
  ) {
    return "This file's MIME type is not accepted. Choose PDF, JPEG, PNG, WebP, MP3, MP4 or WebM.";
  }
  return null;
}
