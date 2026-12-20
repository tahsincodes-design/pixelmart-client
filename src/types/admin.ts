import type { PreviewMedia } from "./catalog";
import type { SellerProductStatus } from "./seller";

export interface AdminProduct {
  id: string;
  sellerId: string;
  categoryId: string;
  title: string;
  slug: string;
  description: string;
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
    reviewedBy: string | null;
    unpublishedBy: string | null;
  };
  releaseNotes: string;
  currentVersion: number;
  createdAt: string;
  updatedAt: string;
  seller: {
    id: string;
    storeName: string;
  };
  category: {
    id: string;
    name: string;
    slug: string;
  } | null;
}

export type AdminProductModerationAction = "approve" | "reject" | "unpublish";

export interface AdminProductListParams {
  status?: SellerProductStatus;
  sellerId?: string;
  categoryId?: string;
  q?: string;
  page?: number;
  limit?: number;
}
