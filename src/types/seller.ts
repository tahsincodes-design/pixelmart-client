import type { PreviewMedia } from "./catalog";

export const SELLER_PRODUCT_STATUSES = [
  "draft",
  "pending_review",
  "approved",
  "rejected",
  "archived",
] as const;

export type SellerProductStatus = (typeof SELLER_PRODUCT_STATUSES)[number];

export interface SellerProduct {
  id: string;
  sellerId: string;
  categoryId: string;
  title: string;
  slug: string;
  description: string;
  tags: string[];
  priceMinor: number;
  currency: string;
  previewMedia: PreviewMedia[];
  deliverable: {
    originalFilename: string;
    mimeType: string;
    sizeBytes: number;
    uploadedAt: string;
  } | null;
  status: SellerProductStatus;
  published: boolean;
  moderation: {
    submittedAt: string | null;
    reviewedAt: string | null;
    reason: string | null;
    unpublishedAt: string | null;
    unpublishReason: string | null;
  };
  releaseNotes: string;
  currentVersion: number;
  createdAt: string;
  updatedAt: string;
}

export interface SellerProductInput {
  title: string;
  slug: string;
  description: string;
  tags?: string[];
  priceMinor: number;
  currency?: string;
  categoryId: string;
  previewMedia?: PreviewMedia[];
  releaseNotes?: string;
}

export interface SellerProductListParams {
  status?: SellerProductStatus;
  q?: string;
  page?: number;
  limit?: number;
}
