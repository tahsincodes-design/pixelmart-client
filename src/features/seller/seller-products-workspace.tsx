"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PreviewImage } from "@/components/catalog/preview-image";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getPublicCategories } from "@/lib/api/catalog";
import {
  archiveSellerProduct,
  createSellerProduct,
  getSellerProduct,
  getSellerProducts,
  submitSellerProduct,
  unpublishSellerProduct,
  updateSellerProduct,
} from "@/lib/api/seller";
import { ApiError, type PaginationMeta } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import type { CategoryPublic } from "@/types/catalog";
import {
  SELLER_PRODUCT_STATUSES,
  type SellerProduct,
  type SellerProductInput,
  type SellerProductStatus,
} from "@/types/seller";
import { ProductEditor, type SaveProductResult } from "./product-editor";
import { DashboardAnalytics } from "@/components/dashboard/analytics-charts";

const PAGE_SIZE = 24;
const STATUS_LABELS: Record<SellerProductStatus, string> = {
  draft: "Draft",
  pending_review: "In review",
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

function apiErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "The request could not be completed. Try again.";
}

function isAborted(error: unknown): boolean {
  return error instanceof ApiError && error.code === "REQUEST_ABORTED";
}

function StatusBadge({ status }: { status: SellerProductStatus }) {
  return (
    <span
      className={`inline-flex min-h-7 items-center rounded-sm px-2.5 text-meta ${STATUS_STYLES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

export function SellerProductsWorkspace() {
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [categories, setCategories] = useState<CategoryPublic[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<"all" | SellerProductStatus>("all");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [categoryReloadKey, setCategoryReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [categoryLoading, setCategoryLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorSession, setEditorSession] = useState(0);
  const [editorProduct, setEditorProduct] = useState<SellerProduct | null>(null);
  const [editorLoading, setEditorLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<ApiError | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<SellerProduct | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void getPublicCategories({ signal: controller.signal })
      .then((result) => {
        setCategories(result.data);
      })
      .catch((error: unknown) => {
        if (!isAborted(error)) setCategoryError(apiErrorMessage(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setCategoryLoading(false);
      });
    return () => controller.abort();
  }, [categoryReloadKey]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    void getSellerProducts(
      {
        page,
        limit: PAGE_SIZE,
        ...(status !== "all" ? { status } : {}),
        ...(search !== "" ? { q: search } : {}),
      },
      { signal: controller.signal },
    )
      .then((result) => {
        if (!active) return;
        setProducts(result.data);
        setMeta(result.meta);
      })
      .catch((error: unknown) => {
        if (active && !isAborted(error)) setListError(apiErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [page, reloadKey, search, status]);

  function refreshProducts() {
    setLoading(true);
    setListError(null);
    setReloadKey((value) => value + 1);
  }

  function retryCategories() {
    setCategoryLoading(true);
    setCategoryError(null);
    setCategories([]);
    setCategoryReloadKey((value) => value + 1);
  }

  function addCategory(category: CategoryPublic) {
    setCategories((current) =>
      [...current.filter((item) => item.id !== category.id), category].sort(
        (left, right) => left.name.localeCompare(right.name),
      ),
    );
  }

  function openCreate() {
    setEditorProduct(null);
    setSaveError(null);
    setEditorSession((value) => value + 1);
    setEditorOpen(true);
  }

  async function openEdit(id: string) {
    setEditorLoading(true);
    setSaveError(null);
    try {
      const product = await getSellerProduct(id);
      setEditorProduct(product);
      setEditorSession((value) => value + 1);
      setEditorOpen(true);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setEditorLoading(false);
    }
  }

  async function saveProduct(input: SellerProductInput): Promise<SaveProductResult> {
    setSaving(true);
    setSaveError(null);
    try {
      if (editorProduct === null) {
        const created = await createSellerProduct(input);
        setEditorProduct(created);
        setLoading(true);
        setListError(null);
        setReloadKey((value) => value + 1);
        return { ok: true, product: created, created: true };
      }
      const updated = await updateSellerProduct(editorProduct.id, input);
      setEditorProduct(updated);
      setLoading(true);
      setListError(null);
      setPage(1);
      setReloadKey((value) => value + 1);
      return { ok: true, product: updated, created: false };
    } catch (error) {
      if (error instanceof ApiError) {
        setSaveError(error);
      } else {
        toast.error(apiErrorMessage(error));
      }
      return { ok: false, error: error instanceof ApiError ? error : null };
    } finally {
      setSaving(false);
    }
  }

  async function performAction(
    product: SellerProduct,
    action: "submit" | "unpublish" | "archive",
  ) {
    setActionId(product.id);
    try {
      if (action === "submit") {
        await submitSellerProduct(product.id);
        toast.success("Product submitted for review.");
      } else if (action === "unpublish") {
        await unpublishSellerProduct(product.id);
        toast.success("Product unpublished.");
      } else {
        await archiveSellerProduct(product.id);
        toast.success("Product archived.");
        setArchiveTarget(null);
      }
      refreshProducts();
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setActionId(null);
    }
  }

  function searchProducts(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextSearch = searchInput.trim();
    if (nextSearch === search && page === 1) return;
    setLoading(true);
    setListError(null);
    setPage(1);
    setSearch(nextSearch);
  }

  function changeStatus(value: "all" | SellerProductStatus) {
    if (value === status && page === 1) return;
    setLoading(true);
    setListError(null);
    setStatus(value);
    setPage(1);
  }

  const pageCount = meta?.totalPages ?? 0;
  const showSubmissionBlocker = products.some(
    (product) =>
      (["draft", "rejected"].includes(product.status) ||
        (product.status === "approved" && !product.published)) &&
      (product.deliverable === null || product.previewMedia.length === 0),
  );

  return (
    <main id="main-content" className="container-page py-8 sm:py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs text-[#BA8F84]">Seller workspace</p>
          <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-0.025em] text-[var(--foreground)] sm:text-3xl">
            Your products
          </h1>
          <p className="mt-2 max-w-measure-deck text-sm text-[#D7A89C]">
            Keep your listings current, and see what stage each one has reached.
          </p>
        </div>
        <Button id="add-product" type="button" onClick={openCreate} className="h-9 shrink-0 rounded-lg border border-[var(--border-gold)] bg-[#5C1E22] px-3.5 text-xs font-semibold text-[#E4CCA0] hover:bg-[#73252B]">
          <Plus aria-hidden="true" />
          Create product
        </Button>
      </div>

      <DashboardAnalytics role="seller" />

      <div className="mt-7 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <form onSubmit={searchProducts} className="w-full sm:w-80">
            <label htmlFor="seller-product-search" className="mb-2 block text-label font-medium">
              Search products
            </label>
            <div className="flex gap-2">
              <Input
                id="seller-product-search"
                value={searchInput}
                maxLength={100}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Name or slug"
              />
              <Button type="submit" variant="outline" aria-label="Search products">
                <Search aria-hidden="true" />
              </Button>
            </div>
          </form>
          <div id="seller-status" className="w-full sm:w-52">
            <label htmlFor="seller-product-status" className="mb-2 block text-label font-medium">
              Status
            </label>
            <Select
              value={status}
              onValueChange={changeStatus}
            >
              <SelectTrigger id="seller-product-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {SELLER_PRODUCT_STATUSES.map((value) => (
                  <SelectItem key={value} value={value}>
                    {STATUS_LABELS[value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <p className="text-body-sm text-secondary" aria-live="polite">
          {meta === null ? "Loading listings" : `${meta.total} ${meta.total === 1 ? "product" : "products"}`}
        </p>
      </div>

      {showSubmissionBlocker && (
        <div className="mt-6 border-l-2 border-info-border bg-info-bg px-4 py-3 text-body-sm text-info">
          A private deliverable and at least one preview image are required before a product can be submitted for review.
        </div>
      )}

      <div id="seller-products" className="mt-6 border-y border-default">
        {loading ? (
          <div className="space-y-3 py-4" aria-busy="true" aria-label="Loading products">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="flex items-center gap-4 border-b border-subtle py-4 last:border-0">
                <div className="size-16 shrink-0 animate-pulse bg-raised motion-reduce:animate-none" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-4 w-2/5 animate-pulse bg-raised motion-reduce:animate-none" />
                  <div className="h-3 w-1/4 animate-pulse bg-raised motion-reduce:animate-none" />
                </div>
              </div>
            ))}
            <p className="sr-only" role="status">Loading your products…</p>
          </div>
        ) : listError !== null ? (
          <div role="alert" className="my-5 border border-danger-border bg-danger-bg p-5 text-danger">
            <h2 className="font-heading text-h4 font-semibold">Products could not be loaded</h2>
            <p className="mt-2 text-body-sm">{listError}</p>
            <Button
              type="button"
              variant="outline"
              className="mt-4"
              onClick={refreshProducts}
            >
              Try again
            </Button>
          </div>
        ) : products.length === 0 ? (
          <div className="py-16 text-center sm:py-20">
            <div className="mx-auto flex size-14 items-center justify-center border border-default bg-surface text-secondary">
              <ImagePlus aria-hidden="true" className="size-6" />
            </div>
            <h2 className="mt-5 font-heading text-h3 font-semibold">
              {search !== "" || status !== "all" ? "No matching products" : "Your product list is empty"}
            </h2>
            <p className="mx-auto mt-2 max-w-measure-deck text-body-sm text-secondary">
              {search !== "" || status !== "all"
                ? "Try another search or status filter."
                : "Create a draft to start building your first listing."}
            </p>
            {search === "" && status === "all" && (
              <Button type="button" className="mt-5 h-11" onClick={openCreate}>
                <Plus aria-hidden="true" />
                Create product
              </Button>
            )}
          </div>
        ) : (
          <ul id="deliverables" aria-label="Your products and private deliverables">
            {products.map((product) => {
              const cover = [...product.previewMedia].sort(
                (left, right) => left.sortOrder - right.sortOrder,
              )[0] ?? null;
              const canSubmit =
                ["draft", "rejected"].includes(product.status) ||
                (product.status === "approved" && !product.published);
              const busy = actionId === product.id;

              return (
                <li key={product.id} className="border-b border-subtle py-4 last:border-0 sm:py-5">
                  <div className="grid gap-4 sm:grid-cols-[5rem_minmax(0,1fr)_auto] sm:items-center">
                    <div className="h-20 w-20 overflow-hidden border border-default bg-inset">
                      <PreviewImage
                        media={cover}
                        alt={cover?.altText ?? ""}
                        fallback="icon"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-3">
                        <h2 className="truncate font-heading text-h4 font-semibold">
                          {product.title}
                        </h2>
                        <StatusBadge status={product.status} />
                      </div>
                      <p className="mt-1 truncate text-body-sm text-secondary">
                        {categories.find((category) => category.id === product.categoryId)?.name ??
                          "Category unavailable"}
                        <span className="mx-2 text-muted-foreground" aria-hidden="true">/</span>
                        <span className="font-medium text-foreground">
                          {formatMoney(product.priceMinor, product.currency)}
                        </span>
                      </p>
                      {product.status === "rejected" && product.moderation.reason !== null && (
                        <p className="mt-2 text-body-sm text-danger">
                          Review note: {product.moderation.reason}
                        </p>
                      )}
                      {product.status === "pending_review" && product.moderation.submittedAt !== null && (
                        <p className="mt-2 text-body-sm text-warning">
                          Submitted {formatDate(product.moderation.submittedAt)} · waiting for admin review.
                        </p>
                      )}
                      {product.status === "approved" && (
                        <p className="mt-2 text-body-sm text-success">
                          {product.published
                            ? "Approved and visible in the marketplace."
                            : "Approved but not public. Submit again to request publication."}
                        </p>
                      )}
                      <p className="mt-1 text-meta text-secondary">
                        Updated {formatDate(product.updatedAt)}
                      </p>
                      <p className="mt-1 text-meta text-secondary">
                        {product.deliverable === null
                          ? "No private deliverable attached."
                          : "Private deliverable attached."}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 sm:justify-end">
                      {canSubmit && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busy || product.deliverable === null || product.previewMedia.length === 0}
                          onClick={() => void performAction(product, "submit")}
                          title={
                            product.deliverable === null
                              ? "A private deliverable is required before submission."
                              : undefined
                          }
                        >
                          {busy ? (
                            <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
                          ) : (
                            <Send aria-hidden="true" />
                          )}
                          Submit
                        </Button>
                      )}
                      {product.status === "approved" && product.published && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => void performAction(product, "unpublish")}
                        >
                          Unpublish
                        </Button>
                      )}
                      {product.status !== "archived" && (
                        <>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={editorLoading}
                            onClick={() => void openEdit(product.id)}
                          >
                            {editorLoading ? (
                              <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
                            ) : (
                              <Pencil aria-hidden="true" />
                            )}
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-danger hover:text-danger"
                            disabled={busy}
                            onClick={() => setArchiveTarget(product)}
                          >
                            <Archive aria-hidden="true" />
                            Archive
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {meta !== null && pageCount > 1 && (
        <nav aria-label="Product pages" className="mt-5 flex items-center justify-between gap-4">
          <p className="text-body-sm text-secondary">
            Page {meta.page} of {pageCount}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={page <= 1 || loading}
              onClick={() => {
                setLoading(true);
                setPage((value) => Math.max(1, value - 1));
              }}
            >
              <ArrowLeft aria-hidden="true" />
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={page >= pageCount || loading}
              onClick={() => {
                setLoading(true);
                setPage((value) => value + 1);
              }}
            >
              Next
              <ArrowRight aria-hidden="true" />
            </Button>
          </div>
        </nav>
      )}

      <ProductEditor
        key={`${editorOpen ? "open" : "closed"}-${editorSession}`}
        open={editorOpen}
        product={editorProduct}
        categories={categories}
        categoryError={categoryError}
        categoryLoading={categoryLoading}
        busy={saving}
        error={saveError}
        onOpenChange={(open) => {
          setEditorOpen(open);
          if (!open) setSaveError(null);
        }}
        onSave={saveProduct}
        onClearError={() => setSaveError(null)}
        onRetryCategories={retryCategories}
        onCategoryCreated={addCategory}
        onUploadComplete={(result) => {
          setEditorProduct((current) =>
            current === null
              ? current
              : {
                  ...current,
                  deliverable: result.deliverable,
                  status: result.status,
                  published: result.published,
                },
          );
          refreshProducts();
        }}
      />

      <Dialog
        open={archiveTarget !== null}
        onOpenChange={(open) => {
          if (!open && actionId === null) setArchiveTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Archive this product?</DialogTitle>
            <DialogDescription>
              {archiveTarget === null
                ? "This product will no longer be publicly available."
                : `“${archiveTarget.title}” will no longer be publicly available. Existing buyer entitlements are not removed.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={actionId !== null}
              onClick={() => setArchiveTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={archiveTarget === null || actionId !== null}
              onClick={() => {
                if (archiveTarget !== null) void performAction(archiveTarget, "archive");
              }}
            >
              {actionId !== null ? (
                <>
                  <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
                  Archiving…
                </>
              ) : (
                "Archive product"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
