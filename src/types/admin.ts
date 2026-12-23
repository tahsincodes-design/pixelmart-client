import type { PreviewMedia } from "./catalog";
import type { SellerProductStatus } from "./seller";

export interface AdminProduct {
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

export interface ModerationAssistResult {
  riskLevel: "low" | "medium" | "high";
  detectedIssues: Array<{
    kind: "quality_concern" | "missing_information" | "inconsistency";
    evidence: string;
    explanation: string;
  }>;
  policyConcerns: string[];
  missingOrInconsistentInformation: string[];
  suggestedAction: "approve" | "request_changes" | "reject";
  suggestionExplanation: string;
  categorySuggestions: Array<{ slug: string; name: string }>;
}

export interface AdminProductListParams {
  status?: SellerProductStatus;
  sellerId?: string;
  categoryId?: string;
  q?: string;
  page?: number;
  limit?: number;
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  active: boolean;
  createdBy: string;
  updatedBy: string;
  lastChangeReason: string | null;
  createdAt: string;
  updatedAt: string;
  productCount?: number;
}
