"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  FileCheck2,
  FileText,
  LoaderCircle,
  Search,
  ShieldCheck,
  TriangleAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { analyzeAdminProduct } from "@/lib/api/admin";
import { PreviewImage } from "@/components/catalog/preview-image";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  getAdminProduct,
  getAdminProducts,
  moderateAdminProduct,
} from "@/lib/api/admin";
import { getPublicCategories } from "@/lib/api/catalog";
import { ApiError, type PaginationMeta } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import type { CategoryPublic } from "@/types/catalog";
import type {
  AdminProduct,
  AdminProductModerationAction,
} from "@/types/admin";
import {
  SELLER_PRODUCT_STATUSES,
  type SellerProductStatus,
} from "@/types/seller";
import { DashboardAnalytics } from "@/components/dashboard/analytics-charts";

const PAGE_SIZE = 24;
const STATUS_LABELS: Record<SellerProductStatus, string> = {
  draft: "Draft",
  pending_review: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
  archived: "Archived",
};
const STATUS_STYLES: Record<SellerProductStatus, string> = {
  draft: "border border-default bg-raised text-secondary",
  pending_review: "border border-warning-border bg-warning-bg text-warning",
  approved: "border border-success-border bg-success-bg text-success",
  rejected: "border border-danger-border bg-danger-bg text-danger",
  archived: "border border-default bg-inset text-secondary",
};

type Filters = {
  q: string;
  sellerId: string;
  categoryId: string;
};

function messageFor(error: unknown): string {
  if (error instanceof ApiError && error.code === "AI_UNAVAILABLE") {
    return "AI review is unavailable for this deployment. Check the server AI settings and try again.";
  }
  if (error instanceof ApiError && error.code === "NOT_FOUND") {
    return "AI review is not enabled for this deployment. Ask the deployment administrator to enable it.";
  }
  return error instanceof Error
    ? error.message
    : "The request could not be completed. Try again.";
}

function fileSize(size: number): string {
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function StatusBadge({ status }: { status: SellerProductStatus }) {
  return (
    <span className={`inline-flex min-h-7 items-center px-2.5 text-meta ${STATUS_STYLES[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}

function actionLabel(action: AdminProductModerationAction): string {
  if (action === "approve") return "Approve product";
  if (action === "reject") return "Reject product";
  return "Take down product";
}

function successMessage(action: AdminProductModerationAction): string {
  if (action === "approve") return "Product approved and published.";
  if (action === "reject") return "Product rejected. The seller can review the reason and resubmit.";
  return "Product taken down from the public catalog.";
}

function detailIntro(action: AdminProductModerationAction): string {
  if (action === "approve") {
    return "Approval publishes this submission and saves a version snapshot.";
  }
  if (action === "reject") {
    return "The seller will see this reason and can edit and resubmit the product.";
  }
  return "This archives the approved product and removes it from public listings.";
}

export function AdminProductsWorkspace({
  initialStatus = "pending_review",
}: {
  initialStatus?: "all" | SellerProductStatus;
}) {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [pendingTotal, setPendingTotal] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<"all" | SellerProductStatus>(initialStatus);
  const [searchInput, setSearchInput] = useState("");
  const [sellerIdInput, setSellerIdInput] = useState("");
  const [categoryIdInput, setCategoryIdInput] = useState("");
  const [filters, setFilters] = useState<Filters>({ q: "", sellerId: "", categoryId: "" });
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<AdminProduct | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [decision, setDecision] = useState<AdminProductModerationAction | null>(null);
  const [reason, setReason] = useState("");
  const [decisionBusy, setDecisionBusy] = useState(false);
  const [categories, setCategories] = useState<CategoryPublic[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [categoryReloadKey, setCategoryReloadKey] = useState(0);
  const [approveCategoryId, setApproveCategoryId] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    void getPublicCategories({ signal: controller.signal })
      .then((result) => {
        if (!active) return;
        setCategories(result.data);
        setCategoriesError(null);
      })
      .catch((error: unknown) => {
        if (
          !active ||
          (error instanceof ApiError && error.code === "REQUEST_ABORTED")
        ) {
          return;
        }
        setCategoriesError(messageFor(error));
      })
      .finally(() => {
        if (active) setCategoriesLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [categoryReloadKey]);

  function retryCategories() {
    setCategoriesLoading(true);
    setCategoriesError(null);
    setCategoryReloadKey((value) => value + 1);
  }

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const query = {
      ...(status !== "all" ? { status } : {}),
      ...(filters.q !== "" ? { q: filters.q } : {}),
      ...(filters.sellerId !== "" ? { sellerId: filters.sellerId } : {}),
      ...(filters.categoryId !== "" ? { categoryId: filters.categoryId } : {}),
      page,
      limit: PAGE_SIZE,
    };
    const listRequest = getAdminProducts(query, { signal: controller.signal });
    const pendingRequest = status === "pending_review"
      ? null
      : getAdminProducts({ status: "pending_review", page: 1, limit: 1 }, {
          signal: controller.signal,
        });

    void Promise.all([
      listRequest,
      pendingRequest ?? Promise.resolve(null),
    ])
      .then(([result, pending]) => {
        if (!active) return;
        setProducts(result.data);
        setMeta(result.meta);
        setPendingTotal(status === "pending_review"
          ? result.meta.total
          : pending?.meta.total ?? 0);
        setListError(null);
      })
      .catch((error: unknown) => {
        if (!active || (error instanceof ApiError && error.code === "REQUEST_ABORTED")) return;
        setListError(messageFor(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [filters, page, reloadKey, status]);

  function refresh() {
    setLoading(true);
    setListError(null);
    setReloadKey((value) => value + 1);
  }

  async function openProduct(id: string) {
    setSelectedProduct(null);
    setDetailLoading(true);
    setDetailError(null);
    try {
      setSelectedProduct(await getAdminProduct(id));
    } catch (error) {
      setDetailError(messageFor(error));
    } finally {
      setDetailLoading(false);
    }
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = {
      q: searchInput.trim(),
      sellerId: sellerIdInput.trim(),
      categoryId: categoryIdInput.trim(),
    };
    setPage(1);
    setLoading(true);
    setListError(null);
    setFilters(next);
  }

  function changeStatus(value: "all" | SellerProductStatus) {
    if (value === status && page === 1) return;
    setStatus(value);
    setPage(1);
    setLoading(true);
    setListError(null);
  }

  async function confirmDecision() {
    if (selectedProduct === null || decision === null) return;
    const note = reason.trim();
    if (decision !== "approve" && note.length === 0) return;
    const currentCategoryId = selectedProduct.category?.id ?? null;
    const targetCategoryId =
      approveCategoryId !== ""
        ? approveCategoryId
        : currentCategoryId !== null &&
            categories.some((category) => category.id === currentCategoryId)
          ? currentCategoryId
          : "";
    if (decision === "approve" && targetCategoryId === "") return;
    setDecisionBusy(true);
    try {
      const categoryChanged =
        decision === "approve" && currentCategoryId !== targetCategoryId;
      const updated = await moderateAdminProduct(
        selectedProduct.id,
        decision,
        note.length > 0 ? note : undefined,
        categoryChanged ? targetCategoryId : undefined,
      );
      setSelectedProduct(updated);
      toast.success(
        categoryChanged
          ? "Product approved, reassigned to the new category and published."
          : successMessage(decision),
      );
      setDecision(null);
      setReason("");
      setApproveCategoryId("");
      refresh();
    } catch (error) {
      toast.error(messageFor(error));
    } finally {
      setDecisionBusy(false);
    }
  }

  function openApproveDecision(product: AdminProduct) {
    const currentCategoryId = product.category?.id ?? "";
    setReason("");
    setApproveCategoryId(
      categories.some((category) => category.id === currentCategoryId)
        ? currentCategoryId
        : "",
    );
    setDecision("approve");
  }

  const pageCount = meta?.totalPages ?? 0;
  const needsReason = decision === "reject" || decision === "unpublish";
  const currentApproveCategoryId = selectedProduct?.category?.id ?? null;
  const approveCategoryValue =
    approveCategoryId !== ""
      ? approveCategoryId
      : currentApproveCategoryId !== null &&
          categories.some((category) => category.id === currentApproveCategoryId)
        ? currentApproveCategoryId
        : "";

  return (
    <main id="main-content" className="container-dashboard px-gutter py-8 sm:py-12">
      <header className="relative overflow-hidden border-y border-default py-8 sm:py-10">
        <div className="absolute inset-y-0 left-0 w-1 bg-action-primary" aria-hidden="true" />
        <div className="pl-5 sm:pl-7">
          <div className="flex items-center gap-2 text-body-sm text-secondary">
            <ShieldCheck aria-hidden="true" className="size-4 text-secondary" />
            Admin governance
          </div>
          <h1 className="mt-3 max-w-measure font-heading text-display-l font-bold tracking-[-0.035em]">
            Product review
          </h1>
          <p className="mt-3 max-w-measure-deck text-body text-secondary">
            Inspect each submission before it reaches the marketplace.
          </p>
        </div>
      </header>

      <DashboardAnalytics role="admin" />

      <section aria-label="Moderation overview" className="mt-7 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-stretch">
        <div className="flex items-center gap-4 rounded-sm border border-default bg-surface px-5 py-4">
          <div className="flex size-11 shrink-0 items-center justify-center border border-warning-border bg-warning-bg text-warning">
            <FileCheck2 aria-hidden="true" className="size-5" />
          </div>
          <div>
            <p className="text-body-sm text-secondary">Waiting for review</p>
            <p className="mt-1 font-heading text-h2 font-semibold leading-none">
              {pendingTotal === null ? "—" : pendingTotal}
            </p>
          </div>
        </div>
        <div className="flex items-center rounded-sm border border-default bg-inset px-5 py-4 text-body-sm text-secondary">
          {meta === null
            ? "Loading moderation records"
            : `${meta.total} ${meta.total === 1 ? "record" : "records"} in this view`}
        </div>
      </section>

      <form onSubmit={applyFilters} className="mt-7 rounded-sm border border-default bg-surface p-4 sm:p-5">
        <div className="grid gap-4 md:grid-cols-[minmax(15rem,1fr)_14rem_auto] md:items-end">
          <label className="block text-label font-medium">
            Search products
            <span className="mt-2 flex gap-2">
              <Input
                value={searchInput}
                maxLength={100}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Product title or slug"
              />
              <Button type="submit" variant="outline" aria-label="Search moderation records">
                <Search aria-hidden="true" />
              </Button>
            </span>
          </label>
          <label className="block text-label font-medium" htmlFor="admin-product-status">
            Product status
            <Select value={status} onValueChange={changeStatus}>
              <SelectTrigger id="admin-product-status" className="mt-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending_review">Pending review</SelectItem>
                <SelectItem value="all">All statuses</SelectItem>
                {SELLER_PRODUCT_STATUSES.filter((value) => value !== "pending_review").map((value) => (
                  <SelectItem key={value} value={value}>{STATUS_LABELS[value]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <Button type="submit" variant="outline" className="h-11">
            Apply filters
          </Button>
        </div>
        <details className="mt-4 border-t border-subtle pt-3">
          <summary className="w-fit cursor-pointer text-body-sm font-medium text-secondary outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
            Seller and category filters
          </summary>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-label font-medium">
              Seller ID
              <Input
                className="mt-2"
                value={sellerIdInput}
                maxLength={24}
                onChange={(event) => setSellerIdInput(event.target.value)}
                placeholder="24-character product owner ID"
              />
            </label>
            <label className="block text-label font-medium">
              Category ID
              <Input
                className="mt-2"
                value={categoryIdInput}
                maxLength={24}
                onChange={(event) => setCategoryIdInput(event.target.value)}
                placeholder="24-character category ID"
              />
            </label>
          </div>
        </details>
      </form>

      <section id="review-queue" className="mt-7" aria-label="Product moderation records">
        <div className="flex flex-col justify-between gap-2 border-b border-default pb-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-heading text-h3 font-semibold">Review queue</h2>
            <p className="mt-1 text-body-sm text-secondary">
              {status === "pending_review"
                ? "Submissions are ordered by most recently updated."
                : "Open a record to inspect listing and seller details."}
            </p>
          </div>
          {meta !== null && (
            <p className="text-body-sm text-secondary" aria-live="polite">
              {meta.total === 0 ? "No records" : `Page ${meta.page} of ${pageCount || 1}`}
            </p>
          )}
        </div>

        <div className="border-b border-default">
          {loading ? (
            <div className="space-y-4 py-5" aria-busy="true" aria-label="Loading moderation records">
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="flex gap-4 border-b border-subtle py-4 last:border-0">
                  <div className="size-16 shrink-0 animate-pulse bg-raised motion-reduce:animate-none" />
                  <div className="flex-1 space-y-3">
                    <div className="h-4 w-2/5 animate-pulse bg-raised motion-reduce:animate-none" />
                    <div className="h-3 w-1/4 animate-pulse bg-raised motion-reduce:animate-none" />
                  </div>
                </div>
              ))}
              <p className="sr-only" role="status">Loading product moderation records…</p>
            </div>
          ) : listError !== null ? (
            <div role="alert" className="my-5 border border-danger-border bg-danger-bg p-5 text-danger">
              <h3 className="font-heading text-h4 font-semibold">Moderation records could not be loaded</h3>
              <p className="mt-2 text-body-sm">{listError}</p>
              <Button type="button" variant="outline" className="mt-4" onClick={refresh}>
                Try again
              </Button>
            </div>
          ) : products.length === 0 ? (
            <div className="py-16 text-center sm:py-20">
              <div className="mx-auto flex size-14 items-center justify-center border border-default bg-inset text-secondary">
                <Check aria-hidden="true" className="size-6" />
              </div>
              <h3 className="mt-5 font-heading text-h3 font-semibold">
                {status === "pending_review" &&
                filters.q === "" &&
                filters.sellerId === "" &&
                filters.categoryId === ""
                  ? "The queue is clear"
                  : "No matching products"}
              </h3>
              <p className="mx-auto mt-2 max-w-measure-deck text-body-sm text-secondary">
                {status === "pending_review"
                  ? "New seller submissions will appear here when they are ready for review."
                  : "Try another status or adjust the search and seller filters."}
              </p>
            </div>
          ) : (
            <ul aria-label="Products">
              {products.map((product) => {
                const cover = [...product.previewMedia].sort(
                  (left, right) => left.sortOrder - right.sortOrder,
                )[0] ?? null;
                return (
                  <li key={product.id} className="border-b border-subtle py-4 last:border-0 sm:py-5">
                    <div className="grid gap-4 sm:grid-cols-[5rem_minmax(0,1fr)_auto] sm:items-center">
                      <div className="size-20 overflow-hidden border border-default bg-inset">
                        <PreviewImage media={cover} alt={cover?.altText ?? ""} fallback="icon" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-3">
                          <h3 className="truncate font-heading text-h4 font-semibold">{product.title}</h3>
                          <StatusBadge status={product.status} />
                        </div>
                        <p className="mt-1 truncate text-body-sm text-secondary">
                          {product.seller.storeName || "Seller store"}
                          <span className="mx-2 text-muted-foreground" aria-hidden="true">/</span>
                          {product.category?.name ?? "Category unavailable"}
                          <span className="mx-2 text-muted-foreground" aria-hidden="true">/</span>
                          <span className="font-medium text-foreground">
                            {formatMoney(product.priceMinor, product.currency)}
                          </span>
                        </p>
                        <p className="mt-1 text-meta text-secondary">
                          {product.moderation.submittedAt !== null
                            ? `Submitted ${formatDate(product.moderation.submittedAt)}`
                            : `Updated ${formatDate(product.updatedAt)}`}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        className="h-10 sm:min-w-36"
                        onClick={() => void openProduct(product.id)}
                      >
                        <Eye aria-hidden="true" />
                        {product.status === "pending_review" ? "Review" : "Open details"}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {!loading && listError === null && meta !== null && pageCount > 1 && (
          <nav aria-label="Moderation pages" className="mt-5 flex items-center justify-between gap-4">
            <p className="text-body-sm text-secondary">Page {meta.page} of {pageCount}</p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={page <= 1}
                onClick={() => {
                  setPage((value) => Math.max(1, value - 1));
                  setLoading(true);
                }}
              >
                <ArrowLeft aria-hidden="true" />
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={page >= pageCount}
                onClick={() => {
                  setPage((value) => value + 1);
                  setLoading(true);
                }}
              >
                Next
                <ArrowRight aria-hidden="true" />
              </Button>
            </div>
          </nav>
        )}
      </section>

      <Dialog
        open={selectedProduct !== null || detailLoading || detailError !== null}
        onOpenChange={(open) => {
          if (!open && !decisionBusy) {
            setSelectedProduct(null);
            setDetailError(null);
          }
        }}
      >
        <DialogContent className="max-w-4xl p-0">
          <div className="max-h-[90dvh] overflow-y-auto p-5 sm:p-7">
            {detailLoading ? (
              <div className="flex min-h-48 items-center justify-center gap-3 text-secondary" role="status">
                <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
                Loading product details
              </div>
            ) : detailError !== null ? (
              <div role="alert" className="border border-danger-border bg-danger-bg p-5 text-danger">
                <h2 className="font-heading text-h4 font-semibold">Product details could not be loaded</h2>
                <p className="mt-2 text-body-sm">{detailError}</p>
              </div>
            ) : selectedProduct !== null ? (
              <>
                <ProductReviewDetails product={selectedProduct} />
                <ModerationAssistant productId={selectedProduct.id} />
              </>
            ) : null}
          </div>
          {selectedProduct !== null && !detailLoading && (
            <DialogFooter>
              {selectedProduct.status === "pending_review" && (
                <>
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={decisionBusy}
                    onClick={() => {
                      setReason("");
                      setDecision("reject");
                    }}
                  >
                    <X aria-hidden="true" />
                    Reject
                  </Button>
                  <Button
                    type="button"
                    disabled={decisionBusy}
                    onClick={() => openApproveDecision(selectedProduct)}
                  >
                    <Check aria-hidden="true" />
                    Approve
                  </Button>
                </>
              )}
              {selectedProduct.status === "approved" && (
                <Button
                  type="button"
                  variant="destructive"
                  disabled={decisionBusy}
                  onClick={() => {
                    setReason("");
                    setDecision("unpublish");
                  }}
                >
                  <TriangleAlert aria-hidden="true" />
                  Take down
                </Button>
              )}
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={decision !== null}
        onOpenChange={(open) => {
          if (!open && !decisionBusy) {
            setDecision(null);
            setReason("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{decision === null ? "Confirm decision" : actionLabel(decision)}</DialogTitle>
            <DialogDescription>
              {decision === null
                ? ""
                : `${detailIntro(decision)} ${selectedProduct?.title ?? ""}`}
            </DialogDescription>
          </DialogHeader>
          {decision === "approve" && (
            <div className="px-5 pb-5 sm:px-6">
              <label htmlFor="approve-category" className="block text-label font-medium">
                Category
                <span className="mt-2 block text-body-sm font-normal text-secondary">
                  Keep the seller’s category or reassign this product before publishing.
                </span>
              </label>
              {categoriesLoading ? (
                <p
                  role="status"
                  className="mt-3 flex items-center gap-2 text-body-sm text-secondary"
                >
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin motion-reduce:animate-none"
                  />
                  Loading active categories…
                </p>
              ) : categoriesError !== null ? (
                <div className="mt-3 flex flex-wrap items-center gap-3 text-body-sm text-danger">
                  <span>{categoriesError}</span>
                  <Button type="button" variant="outline" size="sm" onClick={retryCategories}>
                    Retry categories
                  </Button>
                </div>
              ) : (
                <Select
                  value={approveCategoryValue}
                  onValueChange={setApproveCategoryId}
                  disabled={decisionBusy || categories.length === 0}
                >
                  <SelectTrigger id="approve-category" className="mt-2">
                    <SelectValue placeholder="Choose a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {categoriesError === null &&
                !categoriesLoading &&
                categories.length === 0 && (
                  <p className="mt-2 text-body-sm text-danger">
                    No active categories are available. Add or re-enable one in category
                    governance before approving this product.
                  </p>
                )}
              {selectedProduct?.category != null && (
                <p className="mt-2 text-meta text-secondary">
                  Currently {selectedProduct.category.name}
                  {approveCategoryValue !== "" &&
                  approveCategoryValue !== selectedProduct.category.id
                    ? " · will be reassigned on approval"
                    : ""}
                </p>
              )}
            </div>
          )}
          {needsReason && (
            <div className="px-5 pb-5 sm:px-6">
              <label htmlFor="moderation-reason" className="block text-label font-medium">
                {decision === "reject" ? "Reason for rejection" : "Reason for takedown"}
                <span className="mt-2 block text-body-sm font-normal text-secondary">
                  The seller will be able to read this note.
                </span>
              </label>
              <textarea
                id="moderation-reason"
                value={reason}
                maxLength={1000}
                onChange={(event) => setReason(event.target.value)}
                rows={5}
                required
                className="mt-3 w-full resize-y rounded-sm border border-input bg-inset px-3 py-2 text-body text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
                placeholder="Explain what needs to change."
              />
              <p className="mt-1 text-right text-meta text-secondary">{reason.length}/1000</p>
            </div>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={decisionBusy}
              onClick={() => {
                setDecision(null);
                setReason("");
                setApproveCategoryId("");
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant={decision === "approve" ? "default" : "destructive"}
              disabled={
                decision === null ||
                decisionBusy ||
                (needsReason && reason.trim().length === 0) ||
                (decision === "approve" &&
                  (categoriesLoading ||
                    categoriesError !== null ||
                    approveCategoryValue === ""))
              }
              onClick={() => void confirmDecision()}
            >
              {decisionBusy ? (
                <>
                  <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
                  Saving…
                </>
              ) : (
                actionLabel(decision ?? "approve")
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}

function ModerationAssistant({ productId }: { productId: string }) {
  const [result, setResult] = useState<Awaited<ReturnType<typeof analyzeAdminProduct>> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function analyze() {
    setLoading(true);
    setError(null);
    try {
      setResult(await analyzeAdminProduct(productId));
    } catch (cause) {
      setError(messageFor(cause));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section aria-labelledby="ai-review-heading" className="mt-7 border border-info-border bg-info-bg/40 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-info" />
          <div>
            <h3 id="ai-review-heading" className="font-heading text-h4 font-semibold">AI review assistant</h3>
            <p className="mt-1 max-w-measure text-body-sm text-secondary">Advisory listing checks. You make and record every moderation decision.</p>
          </div>
        </div>
        <Button type="button" variant="outline" disabled={loading} onClick={() => void analyze()}>
          {loading ? <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" /> : <ShieldCheck aria-hidden="true" />}
          {loading ? "Analyzing…" : result !== null ? "Analyze again" : "Analyze with AI"}
        </Button>
      </div>
      {loading && <p role="status" className="mt-4 text-body-sm text-secondary">Reviewing the listing details…</p>}
      {error !== null && (
        <div role="alert" className="mt-4 border border-danger-border bg-danger-bg p-3 text-body-sm text-danger">
          <p>{error}</p>
          <Button type="button" variant="outline" size="sm" className="mt-3" disabled={loading} onClick={() => void analyze()}>Retry analysis</Button>
        </div>
      )}
      {result !== null && !loading && (
        <div className="mt-5 space-y-5 border-t border-info-border pt-5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-label font-medium">Risk level</span>
            <span className={`inline-flex min-h-7 items-center border px-2.5 text-meta font-medium ${result.riskLevel === "high" ? "border-danger-border bg-danger-bg text-danger" : result.riskLevel === "medium" ? "border-warning-border bg-warning-bg text-warning" : "border-success-border bg-success-bg text-success"}`}>
              {result.riskLevel[0]?.toUpperCase()}{result.riskLevel.slice(1)}
            </span>
            <span className="text-meta text-secondary">AI suggestion only</span>
          </div>
          <section>
            <h4 className="font-medium">Detected issues</h4>
            {result.detectedIssues.length === 0 ? (
              <p className="mt-1 text-body-sm text-secondary">No specific listing issues were identified.</p>
            ) : (
              <ul className="mt-2 space-y-3">
                {result.detectedIssues.map((issue, index) => (
                  <li key={`${issue.kind}-${index}`} className="border-l-2 border-info-border pl-3 text-body-sm">
                    <p className="font-medium">{issue.kind.replaceAll("_", " ")}</p>
                    <p className="mt-1 text-secondary"><span className="font-medium text-foreground">Evidence:</span> {issue.evidence}</p>
                    <p className="mt-1 text-secondary">{issue.explanation}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section>
            <h4 className="font-medium">Policy concerns</h4>
            {result.policyConcerns.length === 0 ? (
              <p className="mt-1 text-body-sm text-secondary">No documented marketplace policy rules were supplied for this review. Quality observations are not policy violations.</p>
            ) : <ul className="mt-1 list-disc space-y-1 pl-5 text-body-sm">{result.policyConcerns.map((item, index) => <li key={index}>{item}</li>)}</ul>}
          </section>
          {result.missingOrInconsistentInformation.length > 0 && (
            <section>
              <h4 className="font-medium">Missing or inconsistent information</h4>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-body-sm text-secondary">{result.missingOrInconsistentInformation.map((item, index) => <li key={index}>{item}</li>)}</ul>
            </section>
          )}
          {result.categorySuggestions.length > 0 && <section>
            <h4 className="font-medium">Possible categories</h4>
            <p className="mt-1 text-body-sm text-secondary">Suggestions use the active category list and listing text. They do not change the product.</p>
            <ul className="mt-2 flex flex-wrap gap-2">{result.categorySuggestions.map((category) => <li key={category.slug} className="rounded-full border border-info-border bg-info-bg px-3 py-1 text-body-sm">{category.name}</li>)}</ul>
          </section>}
          <section className="border-t border-info-border pt-4">
            <h4 className="font-medium">Suggested action: {result.suggestedAction.replaceAll("_", " ")}</h4>
            <p className="mt-1 text-body-sm text-secondary">{result.suggestionExplanation}</p>
            <p className="mt-3 text-meta font-medium text-info">This suggestion does not change the product or moderation record. Use the moderation controls to decide.</p>
          </section>
        </div>
      )}
    </section>
  );
}

function ProductReviewDetails({ product }: { product: AdminProduct }) {
  const media = [...product.previewMedia].sort((left, right) => left.sortOrder - right.sortOrder);
  return (
    <>
      <DialogHeader>
        <div className="flex flex-wrap items-center gap-3">
          <DialogTitle className="text-h2">{product.title}</DialogTitle>
          <StatusBadge status={product.status} />
        </div>
        <DialogDescription>
          Submitted {product.moderation.submittedAt === null
            ? "date unavailable"
            : formatDate(product.moderation.submittedAt)}
          {" · "}Version {product.currentVersion}
        </DialogDescription>
      </DialogHeader>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {media.length === 0 ? (
              <div className="col-span-full flex min-h-32 items-center justify-center border border-dashed border-default bg-inset text-body-sm text-secondary">
                No preview images are attached.
              </div>
            ) : media.map((image) => (
              <div key={`${image.sortOrder}-${image.url}`} className="aspect-[4/3] overflow-hidden border border-default bg-inset">
                <PreviewImage media={image} alt={image.altText} fallback="icon" />
              </div>
            ))}
          </div>

          <section className="mt-6 border-t border-subtle pt-5">
            <h3 className="font-heading text-h4 font-semibold">Product description</h3>
            <p className="mt-3 whitespace-pre-wrap text-body text-secondary">{product.description}</p>
          </section>

          {product.releaseNotes !== "" && (
            <section className="mt-6 border-t border-subtle pt-5">
              <h3 className="font-heading text-h4 font-semibold">Release notes</h3>
              <p className="mt-3 whitespace-pre-wrap text-body-sm text-secondary">{product.releaseNotes}</p>
            </section>
          )}

          {product.moderation.reason !== null && (
            <section className="mt-6 border-l-2 border-danger-border bg-danger-bg px-4 py-3">
              <h3 className="font-medium text-danger">Latest moderation note</h3>
              <p className="mt-1 text-body-sm text-danger">{product.moderation.reason}</p>
            </section>
          )}
        </div>

        <aside className="border-t border-default pt-5 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          <h3 className="font-heading text-h4 font-semibold">Seller and listing</h3>
          <dl className="mt-4 space-y-4 text-body-sm">
            <div>
              <dt className="text-secondary">Seller</dt>
              <dd className="mt-1 font-medium">{product.seller.storeName || "Store name unavailable"}</dd>
              <dd className="mt-1 break-all text-meta text-secondary">{product.seller.id}</dd>
            </div>
            <div>
              <dt className="text-secondary">Category</dt>
              <dd className="mt-1 font-medium">{product.category?.name ?? "Category unavailable"}</dd>
              {product.category !== null && (
                <>
                  <dd className="mt-1 text-meta text-secondary">{product.category.slug}</dd>
                  <dd className="mt-1 break-all text-meta text-secondary">{product.category.id}</dd>
                </>
              )}
            </div>
            <div>
              <dt className="text-secondary">Price</dt>
              <dd className="mt-1 font-medium">{formatMoney(product.priceMinor, product.currency)}</dd>
            </div>
            <div>
              <dt className="text-secondary">Private deliverable</dt>
              {product.deliverable === null ? (
                <dd className="mt-1 text-danger">No deliverable recorded</dd>
              ) : (
                <dd className="mt-2 flex items-start gap-2">
                  <FileText aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-secondary" />
                  <span className="min-w-0">
                    <span className="block break-all font-medium">{product.deliverable.originalFilename}</span>
                    <span className="mt-1 block text-meta text-secondary">
                      {product.deliverable.mimeType} · {fileSize(product.deliverable.sizeBytes)}
                    </span>
                    <span className="mt-1 block text-meta text-secondary">
                      Uploaded {formatDate(product.deliverable.uploadedAt)}
                    </span>
                  </span>
                </dd>
              )}
            </div>
            {product.moderation.reviewedAt !== null && (
              <div>
                <dt className="text-secondary">Last review</dt>
                <dd className="mt-1">{formatDate(product.moderation.reviewedAt)}</dd>
                {product.moderation.reviewedBy !== null && (
                  <dd className="mt-1 break-all text-meta text-secondary">
                    Admin {product.moderation.reviewedBy}
                  </dd>
                )}
              </div>
            )}
          </dl>
        </aside>
      </div>
    </>
  );
}
