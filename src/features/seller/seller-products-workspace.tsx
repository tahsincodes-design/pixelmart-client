"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  FileCheck2,
  FileUp,
  ImagePlus,
  LoaderCircle,
  LockKeyhole,
  Pencil,
  Plus,
  Search,
  Send,
  X,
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
  uploadSellerProductDeliverable,
  unpublishSellerProduct,
  updateSellerProduct,
  type SellerDeliverableUploadResult,
} from "@/lib/api/seller";
import { ApiError, type PaginationMeta } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import type { CategoryPublic, PreviewMedia } from "@/types/catalog";
import {
  SELLER_PRODUCT_STATUSES,
  type SellerProduct,
  type SellerProductInput,
  type SellerProductStatus,
} from "@/types/seller";

const PAGE_SIZE = 24;
const MAX_DELIVERABLE_BYTES = 50 * 1024 * 1024;
const DELIVERABLE_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png", ".webp", ".mp3", ".mp4", ".webm"];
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

type PreviewDraft = {
  url: string;
  altText: string;
  width: string;
  height: string;
};

type ProductDraft = {
  title: string;
  slug: string;
  description: string;
  priceMinor: string;
  currency: string;
  categoryId: string;
  previewMedia: PreviewDraft[];
  releaseNotes: string;
};

function draftFromProduct(product: SellerProduct | null): ProductDraft {
  return {
    title: product?.title ?? "",
    slug: product?.slug ?? "",
    description: product?.description ?? "",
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

function apiErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "The request could not be completed. Try again.";
}

function formatFileSize(sizeBytes: number): string {
  if (sizeBytes < 1024 * 1024) return `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isAborted(error: unknown): boolean {
  return error instanceof ApiError && error.code === "REQUEST_ABORTED";
}

function fieldClassName(): string {
  return "block text-label font-medium text-foreground";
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

type ProductEditorProps = {
  open: boolean;
  product: SellerProduct | null;
  categories: CategoryPublic[];
  categoryError: string | null;
  busy: boolean;
  error: ApiError | null;
  onOpenChange: (open: boolean) => void;
  onSave: (input: SellerProductInput) => void;
  onRetryCategories: () => void;
  onUploadComplete: (result: SellerDeliverableUploadResult) => void;
};

function ProductEditor({
  open,
  product,
  categories,
  categoryError,
  busy,
  error,
  onOpenChange,
  onSave,
  onRetryCategories,
  onUploadComplete,
}: ProductEditorProps) {
  const [draft, setDraft] = useState<ProductDraft>(() => draftFromProduct(product));
  const [localError, setLocalError] = useState<string | null>(null);
  const [deliverable, setDeliverable] = useState(() => product?.deliverable ?? null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadComplete, setUploadComplete] = useState(false);
  const [confirmReplacement, setConfirmReplacement] = useState(false);

  function change<K extends keyof ProductDraft>(key: K, value: ProductDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function changeMedia(index: number, key: keyof PreviewDraft, value: string) {
    setDraft((current) => ({
      ...current,
      previewMedia: current.previewMedia.map((media, position) =>
        position === index ? { ...media, [key]: value } : media,
      ),
    }));
  }

  async function uploadFile(file: File) {
    if (product === null) return;
    setUploading(true);
    setUploadError(null);
    setUploadProgress(0);
    setUploadComplete(false);
    try {
      const result = await uploadSellerProductDeliverable(
        product.id,
        file,
        setUploadProgress,
      );
      setDeliverable(result.deliverable);
      setSelectedFile(null);
      setUploadComplete(true);
      onUploadComplete(result);
      toast.success("Private deliverable uploaded.");
    } catch (error) {
      setUploadError(apiErrorMessage(error));
      toast.error(apiErrorMessage(error));
    } finally {
      setUploading(false);
      setConfirmReplacement(false);
    }
  }

  function chooseFile(file: File | undefined) {
    if (file === undefined) return;
    setSelectedFile(file);
    setUploadError(null);
    setUploadComplete(false);
    const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    if (file.size < 1 || file.size > MAX_DELIVERABLE_BYTES) {
      setUploadError("Choose a non-empty file no larger than 50 MiB.");
      return;
    }
    if (!DELIVERABLE_EXTENSIONS.includes(extension)) {
      setUploadError("This filename type is not accepted. Choose PDF, JPEG, PNG, WebP, MP3, MP4 or WebM.");
      return;
    }
    if (deliverable !== null) {
      setConfirmReplacement(true);
      return;
    }
    void uploadFile(file);
  }

  const uploadPending =
    uploading ||
    confirmReplacement ||
    (selectedFile !== null && uploadError !== null);

  function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (uploadPending) {
      setLocalError("Finish or discard the selected file before saving this product.");
      return;
    }
    if (draft.categoryId === "") {
      setLocalError("Choose an active product category.");
      return;
    }
    setLocalError(null);
    const previewMedia: PreviewMedia[] = draft.previewMedia.map((media, sortOrder) => ({
      url: media.url.trim(),
      altText: media.altText.trim(),
      width: Number(media.width),
      height: Number(media.height),
      sortOrder,
    }));
    onSave({
      title: draft.title,
      slug: draft.slug,
      description: draft.description,
      priceMinor: Number(draft.priceMinor),
      ...(draft.currency.trim() !== "" ? { currency: draft.currency.trim() } : {}),
      categoryId: draft.categoryId,
      previewMedia,
      ...(draft.releaseNotes.trim() !== ""
        ? { releaseNotes: draft.releaseNotes }
        : {}),
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && uploading) return;
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{product === null ? "Create a product" : "Edit product"}</DialogTitle>
          <DialogDescription>
            Add the details buyers need to understand what they are getting.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submitForm} className="min-h-0 overflow-y-auto px-5 pb-5 sm:px-6">
          {error !== null && (
            <div role="alert" className="mb-5 rounded-sm border border-danger-border bg-danger-bg p-4 text-body-sm text-danger">
              <p>{error.message}</p>
              {error.details.length > 0 && (
                <ul className="mt-2 list-inside list-disc">
                  {error.details.map((detail, index) => (
                    <li key={`${detail.field}-${index}`}>
                      {detail.field}: {detail.message}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {localError !== null && (
            <p role="alert" className="mb-5 text-body-sm text-danger">
              {localError}
            </p>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <label className={fieldClassName()}>
              Product name
              <Input
                className="mt-2"
                required
                minLength={3}
                maxLength={120}
                value={draft.title}
                onChange={(event) => change("title", event.target.value)}
                autoComplete="off"
              />
            </label>
            <label className={fieldClassName()}>
              URL slug
              <Input
                className="mt-2"
                required
                minLength={3}
                maxLength={80}
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                value={draft.slug}
                onChange={(event) => change("slug", event.target.value)}
                autoComplete="off"
              />
              <span className="mt-1 block text-meta font-normal text-secondary">
                Use lowercase letters, numbers and hyphens.
              </span>
            </label>
            <label className="text-label font-medium text-foreground sm:col-span-2">
              Description
              <textarea
                className="mt-2 min-h-32 w-full rounded-sm border border-strong bg-inset px-3 py-2 text-body-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                required
                minLength={10}
                maxLength={10_000}
                value={draft.description}
                onChange={(event) => change("description", event.target.value)}
              />
            </label>

            <label className={fieldClassName()}>
              Price in minor units
              <Input
                className="mt-2"
                type="number"
                inputMode="numeric"
                min={1}
                max={2_147_483_647}
                step={1}
                required
                value={draft.priceMinor}
                onChange={(event) => change("priceMinor", event.target.value)}
              />
              <span className="mt-1 block text-meta font-normal text-secondary">
                Enter an integer amount in the marketplace’s smallest currency unit.
              </span>
            </label>
            <label className={fieldClassName()}>
              Currency code
              <Input
                className="mt-2 uppercase"
                minLength={3}
                maxLength={3}
                pattern="[A-Za-z]{3}"
                autoCapitalize="characters"
                placeholder="Use marketplace currency"
                value={draft.currency}
                onChange={(event) => change("currency", event.target.value)}
              />
              <span className="mt-1 block text-meta font-normal text-secondary">
                Leave blank to use the configured marketplace currency.
              </span>
            </label>
            <div className="sm:col-span-2">
              <span className={fieldClassName()}>Category</span>
              <Select
                value={draft.categoryId}
                onValueChange={(value) => {
                  change("categoryId", value);
                  setLocalError(null);
                }}
                disabled={categories.length === 0}
                required
              >
                <SelectTrigger className="mt-2" aria-label="Product category">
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
              {categoryError !== null ? (
                <div className="mt-2 flex flex-wrap items-center gap-3 text-body-sm text-danger">
                  <span>{categoryError}</span>
                  <Button type="button" variant="outline" size="sm" onClick={onRetryCategories}>
                    Retry categories
                  </Button>
                </div>
              ) : categories.length === 0 ? (
                <p className="mt-2 text-body-sm text-secondary">
                  No active categories are available. Try again later.
                </p>
              ) : null}
            </div>

            <div className="sm:col-span-2">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className="text-label font-semibold">Preview images</h3>
                  <p className="mt-1 text-meta text-secondary">
                    Add public image URLs and their accessible descriptions. Up to six.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={draft.previewMedia.length >= 6}
                  onClick={() =>
                    change("previewMedia", [
                      ...draft.previewMedia,
                      { url: "", altText: "", width: "", height: "" },
                    ])
                  }
                >
                  <ImagePlus aria-hidden="true" />
                  Add image
                </Button>
              </div>
              {draft.previewMedia.length === 0 ? (
                <p className="mt-3 border border-dashed border-default px-4 py-5 text-body-sm text-secondary">
                  No preview images added.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  {draft.previewMedia.map((media, index) => (
                    <fieldset
                      key={index}
                      className="grid gap-3 border border-default bg-subtle p-4 sm:grid-cols-2"
                    >
                      <legend className="sr-only">Preview image {index + 1}</legend>
                      <label className={fieldClassName()}>
                        Image URL
                        <Input
                          className="mt-2"
                          type="text"
                          inputMode="url"
                          required
                          maxLength={2048}
                          placeholder="https://… or /images/…"
                          value={media.url}
                          onChange={(event) => changeMedia(index, "url", event.target.value)}
                        />
                      </label>
                      <label className={fieldClassName()}>
                        Alt text
                        <Input
                          className="mt-2"
                          required
                          maxLength={160}
                          value={media.altText}
                          onChange={(event) => changeMedia(index, "altText", event.target.value)}
                        />
                      </label>
                      <label className={fieldClassName()}>
                        Width in pixels
                        <Input
                          className="mt-2"
                          type="number"
                          min={1}
                          max={10_000}
                          step={1}
                          required
                          value={media.width}
                          onChange={(event) => changeMedia(index, "width", event.target.value)}
                        />
                      </label>
                      <label className={fieldClassName()}>
                        Height in pixels
                        <Input
                          className="mt-2"
                          type="number"
                          min={1}
                          max={10_000}
                          step={1}
                          required
                          value={media.height}
                          onChange={(event) => changeMedia(index, "height", event.target.value)}
                        />
                      </label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="justify-self-start text-danger sm:col-span-2"
                        onClick={() =>
                          change(
                            "previewMedia",
                            draft.previewMedia.filter((_, position) => position !== index),
                          )
                        }
                      >
                        <X aria-hidden="true" />
                        Remove image
                      </Button>
                    </fieldset>
                  ))}
                </div>
              )}
            </div>

            <label className="text-label font-medium text-foreground sm:col-span-2">
              Release notes <span className="font-normal text-secondary">(optional)</span>
              <textarea
                className="mt-2 min-h-20 w-full rounded-sm border border-strong bg-inset px-3 py-2 text-body-sm text-foreground outline-none focus-visible:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                maxLength={1000}
                value={draft.releaseNotes}
                onChange={(event) => change("releaseNotes", event.target.value)}
              />
            </label>

            <section
              aria-labelledby="deliverable-title"
              className="sm:col-span-2 border-l-2 border-info-border bg-info-bg p-4 sm:p-5"
            >
              <div className="flex items-start gap-3">
                <LockKeyhole aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-info" />
                <div className="min-w-0 flex-1">
                  <h3 id="deliverable-title" className="text-label font-semibold text-foreground">
                    Private deliverable
                  </h3>
                  <p className="mt-1 max-w-measure-deck text-body-sm text-secondary">
                    Only buyers with a confirmed paid order can download this file. It is never shown publicly.
                  </p>
                  <p className="mt-2 text-meta text-secondary">
                    PDF, JPEG, PNG, WebP, MP3, MP4 or WebM · up to 50 MiB
                  </p>

                  {deliverable !== null ? (
                    <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-body-sm text-foreground">
                      <FileCheck2 aria-hidden="true" className="size-4 shrink-0 text-success" />
                      <span className="break-all font-medium">{deliverable.originalFilename}</span>
                      <span className="text-secondary">{formatFileSize(deliverable.sizeBytes)}</span>
                    </div>
                  ) : product === null ? (
                    <p className="mt-3 text-body-sm text-secondary">
                      Save this draft first. You can attach its private file as soon as it has been created.
                    </p>
                  ) : (
                    <p className="mt-3 text-body-sm text-secondary">
                      No private file attached. Add one before submitting for review.
                    </p>
                  )}

                  {product !== null && (
                    <div className="mt-4">
                      <label className="block text-label font-medium text-foreground">
                        {deliverable === null ? "Choose a file" : "Choose a replacement"}
                        <Input
                          className="mt-2 max-w-xl bg-surface"
                          type="file"
                          accept={DELIVERABLE_EXTENSIONS.join(",")}
                          disabled={uploading || busy}
                          onChange={(event) => {
                            chooseFile(event.currentTarget.files?.[0]);
                            event.currentTarget.value = "";
                          }}
                        />
                      </label>
                    </div>
                  )}

                  {confirmReplacement && selectedFile !== null && (
                    <div className="mt-3 border border-warning-border bg-surface p-3">
                      <p className="text-body-sm text-foreground">
                        Replace the current file with <strong>{selectedFile.name}</strong> ({formatFileSize(selectedFile.size)})?
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={uploading}
                          onClick={() => void uploadFile(selectedFile)}
                        >
                          Replace deliverable
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedFile(null);
                            setConfirmReplacement(false);
                          }}
                        >
                          Keep current file
                        </Button>
                      </div>
                    </div>
                  )}

                  {uploading && (
                    <div className="mt-3" aria-live="polite">
                      <div className="flex items-center justify-between gap-3 text-body-sm text-secondary">
                        <span>Uploading {selectedFile?.name ?? "file"}</span>
                        <span>{uploadProgress}%</span>
                      </div>
                      <div
                        className="mt-2 h-2 overflow-hidden bg-surface"
                        role="progressbar"
                        aria-label="Private file upload progress"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={uploadProgress}
                      >
                        <div
                          className="h-full bg-info transition-[width]"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {uploadComplete && (
                    <p role="status" className="mt-3 text-body-sm text-success">
                      Private deliverable uploaded.
                    </p>
                  )}
                  {uploadError !== null && (
                    <div className="mt-3 flex flex-wrap items-center gap-3" role="alert">
                      <p className="text-body-sm text-danger">{uploadError}</p>
                      {selectedFile !== null && !uploading && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedFile(null);
                            setUploadError(null);
                            setConfirmReplacement(false);
                          }}
                        >
                          Discard selection
                        </Button>
                      )}
                    </div>
                  )}
                </div>
                <FileUp aria-hidden="true" className="hidden size-5 shrink-0 text-secondary sm:block" />
              </div>
            </section>
          </div>
          <DialogFooter className="mx-[-1.25rem] mt-6 px-5 sm:mx-[-1.5rem] sm:px-6">
            <Button
              type="button"
              variant="outline"
              disabled={busy || uploading}
              onClick={() => onOpenChange(false)}
              className="h-11"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={busy || categories.length === 0 || uploadPending}
              className="h-11"
            >
              {busy ? (
                <>
                  <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
                  Saving…
                </>
              ) : product === null ? (
                "Save draft"
              ) : (
                "Save changes"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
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
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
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
        setCategoryError(null);
      })
      .catch((error: unknown) => {
        if (!isAborted(error)) setCategoryError(apiErrorMessage(error));
      });
    return () => controller.abort();
  }, [reloadKey]);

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

  function openCreate() {
    setEditorProduct(null);
    setSaveError(null);
    setEditorOpen(true);
  }

  async function openEdit(id: string) {
    setEditorLoading(true);
    setSaveError(null);
    try {
      const product = await getSellerProduct(id);
      setEditorProduct(product);
      setEditorOpen(true);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setEditorLoading(false);
    }
  }

  async function saveProduct(input: SellerProductInput) {
    setSaving(true);
    setSaveError(null);
    try {
      if (editorProduct === null) {
        const created = await createSellerProduct(input);
        setEditorProduct(created);
        toast.success("Draft saved. Add a private deliverable before submitting.");
        setLoading(true);
        setListError(null);
        setReloadKey((value) => value + 1);
        return;
      } else {
        await updateSellerProduct(editorProduct.id, input);
        toast.success("Product changes saved.");
      }
      setEditorOpen(false);
      setLoading(true);
      setListError(null);
      setPage(1);
      setReloadKey((value) => value + 1);
    } catch (error) {
      setSaveError(error instanceof ApiError ? error : null);
      if (!(error instanceof ApiError)) toast.error(apiErrorMessage(error));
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
    <main id="main-content" className="container-page py-10 sm:py-14">
      <div className="flex flex-col justify-between gap-6 border-b border-default pb-7 sm:flex-row sm:items-end">
        <div>
          <p className="text-body-sm text-secondary">Seller workspace</p>
          <h1 className="mt-2 font-heading text-display-l font-bold tracking-[-0.035em]">
            Your products
          </h1>
          <p className="mt-3 max-w-measure-deck text-body text-secondary">
            Keep your listings current, and see what stage each one has reached.
          </p>
        </div>
        <Button id="add-product" type="button" onClick={openCreate} className="h-11 shrink-0 px-4">
          <Plus aria-hidden="true" />
          Create product
        </Button>
      </div>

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
        key={`${editorOpen ? "open" : "closed"}-${editorProduct?.id ?? "new"}`}
        open={editorOpen}
        product={editorProduct}
        categories={categories}
        categoryError={categoryError}
        busy={saving}
        error={saveError}
        onOpenChange={(open) => {
          setEditorOpen(open);
          if (!open) setSaveError(null);
        }}
        onSave={(input) => void saveProduct(input)}
        onRetryCategories={refreshProducts}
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
