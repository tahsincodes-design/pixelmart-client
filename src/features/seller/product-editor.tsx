"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  FileCheck2,
  FileUp,
  ImagePlus,
  LoaderCircle,
  LockKeyhole,
  Plus,
  X,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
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
import { ApiError } from "@/lib/api";
import {
  createSellerCategory,
  searchSellerCategories,
  uploadSellerProductDeliverable,
  type SellerDeliverableUploadResult,
} from "@/lib/api/seller";
import { cn } from "@/lib/utils";
import { generateListingDraft } from "@/lib/api/ai";
import type { ListingAssistantDraft } from "@/types/ai";
import type { CategoryPublic } from "@/types/catalog";
import type { SellerProduct, SellerProductInput } from "@/types/seller";
import {
  DELIVERABLE_EXTENSIONS,
  MAX_PREVIEW_MEDIA,
  MAX_RELEASE_NOTES_LENGTH,
  draftFromProduct,
  toSellerProductInput,
  validateDeliverableFile,
  validateProductDraft,
  type PreviewDraft,
  type ProductDraft,
  type ProductFieldErrors,
} from "./product-form";

const MAX_PRICE_MINOR = 2_147_483_647;

const FIELD_LABELS: Record<string, string> = {
  title: "Product name",
  slug: "URL slug",
  description: "Description",
  priceMinor: "Price",
  currency: "Currency",
  categoryId: "Category",
  previewMedia: "Preview images",
  releaseNotes: "Release notes",
  deliverable: "Private deliverable",
};

const FIELD_IDS: Record<string, string> = {
  title: "product-title",
  slug: "product-slug",
  description: "product-description",
  priceMinor: "product-price-minor",
  currency: "product-currency",
  categoryId: "product-category",
  previewMedia: "product-add-preview",
  releaseNotes: "product-release-notes",
  deliverable: "product-deliverable-file",
};

const PREVIEW_FIELD_KEY = /^previewMedia\.(\d+)\.(url|altText|width|height)$/;

function fieldElementId(key: string): string | null {
  if (key in FIELD_IDS) return FIELD_IDS[key] ?? null;
  const match = PREVIEW_FIELD_KEY.exec(key);
  return match === null ? null : `product-preview-${match[1]}-${match[2]}`;
}

function fieldLabel(key: string): string {
  if (key in FIELD_LABELS) return FIELD_LABELS[key] ?? key;
  const match = PREVIEW_FIELD_KEY.exec(key);
  if (match === null) return key;
  const names: Record<string, string> = {
    url: "URL",
    altText: "alt text",
    width: "width",
    height: "height",
  };
  return `Preview image ${Number(match[1]) + 1} ${names[match[2] ?? ""] ?? "field"}`;
}

function focusFirstError(errors: ProductFieldErrors): void {
  const ids = Object.keys(errors)
    .map(fieldElementId)
    .filter((id): id is string => id !== null);
  if (ids.length === 0 || typeof window === "undefined") return;

  window.setTimeout(() => {
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element instanceof HTMLElement);
    elements.sort((left, right) =>
      left.compareDocumentPosition(right) & Node.DOCUMENT_POSITION_FOLLOWING
        ? -1
        : 1,
    );
    const first = elements[0];
    if (first === undefined) return;
    first.focus({ preventScroll: true });
    first.scrollIntoView({ behavior: "smooth", block: "center" });
  }, 0);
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

function fieldClassName(): string {
  return "block text-label font-medium text-foreground";
}

const textareaClassName =
  "mt-2 min-h-32 w-full rounded-sm border border-strong bg-inset px-3 py-2 text-body-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring aria-invalid:border-danger aria-invalid:ring-2 aria-invalid:ring-danger/20";

function FieldError({
  id,
  message,
}: {
  id: string;
  message: string | undefined;
}) {
  if (message === undefined) return null;
  return (
    <p id={id} className="mt-1.5 text-meta text-danger">
      {message}
    </p>
  );
}

export type SaveProductResult =
  | { ok: true; product: SellerProduct; created: boolean }
  | { ok: false; error: ApiError | null };

type ProductEditorProps = {
  open: boolean;
  product: SellerProduct | null;
  categories: CategoryPublic[];
  categoryError: string | null;
  categoryLoading: boolean;
  busy: boolean;
  error: ApiError | null;
  onOpenChange: (open: boolean) => void;
  onSave: (input: SellerProductInput) => Promise<SaveProductResult>;
  onClearError: () => void;
  onRetryCategories: () => void;
  onCategoryCreated: (category: CategoryPublic) => void;
  onUploadComplete: (result: SellerDeliverableUploadResult) => void;
};

export function ProductEditor({
  open,
  product,
  categories,
  categoryError,
  categoryLoading,
  busy,
  error,
  onOpenChange,
  onSave,
  onClearError,
  onRetryCategories,
  onCategoryCreated,
  onUploadComplete,
}: ProductEditorProps) {
  const [draft, setDraft] = useState<ProductDraft>(() => draftFromProduct(product));
  const [fieldErrors, setFieldErrors] = useState<ProductFieldErrors>({});
  const [localError, setLocalError] = useState<string | null>(null);
  const [deliverable, setDeliverable] = useState(() => product?.deliverable ?? null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadComplete, setUploadComplete] = useState(false);
  const [confirmReplacement, setConfirmReplacement] = useState(false);
  const [createdInSession, setCreatedInSession] = useState(false);
  const [categoryFormOpen, setCategoryFormOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDescription, setNewCategoryDescription] = useState("");
  const [categoryFormError, setCategoryFormError] = useState<string | null>(null);
  const [categorySaving, setCategorySaving] = useState(false);
  const [categoryQuery, setCategoryQuery] = useState("");
  const [categorySearchResults, setCategorySearchResults] = useState<CategoryPublic[]>([]);
  const [categorySearching, setCategorySearching] = useState(false);
  const [categorySearchError, setCategorySearchError] = useState<string | null>(null);
  const [aiFeatures, setAiFeatures] = useState("");
  const [aiDraft, setAiDraft] = useState<ListingAssistantDraft | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const normalizedCategoryQuery = categoryQuery.trim();
  const categoryMatches = normalizedCategoryQuery ? categorySearchResults : categories;

  useEffect(() => {
    if (normalizedCategoryQuery === "") return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setCategorySearching(true);
      setCategorySearchError(null);
      void searchSellerCategories(normalizedCategoryQuery, { signal: controller.signal })
        .then((results) => setCategorySearchResults(results))
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          setCategorySearchResults([]);
          setCategorySearchError(apiErrorMessage(error));
        })
        .finally(() => { if (!controller.signal.aborted) setCategorySearching(false); });
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [normalizedCategoryQuery]);

  const selectedCategory = categories.find((category) => category.id === draft.categoryId)
    ?? categoryMatches.find((category) => category.id === draft.categoryId);

  async function generateDraft() {
    if (aiBusy) return;
    const category = categories.find((item) => item.id === draft.categoryId);
    const features = aiFeatures.split("\n").map((item) => item.trim()).filter(Boolean);
    if (!draft.title.trim() || category === undefined || features.length === 0) {
      setAiError("Enter a product name, choose a category, and add at least one key feature.");
      return;
    }
    setAiBusy(true); setAiError(null); setAiDraft(null);
    try {
      setAiDraft(await generateListingDraft({ name: draft.title, category: category.name, keyFeatures: features, ...(draft.description.trim() ? { description: draft.description } : {}), tone: "professional" }));
    } catch (error) { setAiError(apiErrorMessage(error)); }
    finally { setAiBusy(false); }
  }

  const listingChecks = [
    { label: "Product name", done: draft.title.trim().length >= 2 },
    { label: "Description", done: draft.description.trim().length >= 10 },
    { label: "Active category", done: Boolean(draft.categoryId) },
    { label: "Preview image", done: draft.previewMedia.length > 0 },
    { label: "Private download file", done: deliverable !== null },
  ];

  function closeCategoryForm() {
    if (categorySaving) return;
    setCategoryFormOpen(false);
    setNewCategoryName("");
    setNewCategoryDescription("");
    setCategoryFormError(null);
  }

  async function submitCategory() {
    if (categorySaving) return;
    const name = newCategoryName.trim();
    const description = newCategoryDescription.trim();
    if (name.length < 2) {
      setCategoryFormError("Enter a category name with at least 2 characters.");
      return;
    }
    if (name.length > 60) {
      setCategoryFormError("Category names can be up to 60 characters.");
      return;
    }
    if (description.length > 300) {
      setCategoryFormError("Descriptions can be up to 300 characters.");
      return;
    }
    setCategorySaving(true);
    setCategoryFormError(null);
    try {
      const created = await createSellerCategory({
        name,
        ...(description !== "" ? { description } : {}),
      });
      onCategoryCreated(created);
      setDraft((current) => ({ ...current, categoryId: created.id }));
      clearFieldError("categoryId");
      setLocalError(null);
      onClearError();
      setNewCategoryName("");
      setNewCategoryDescription("");
      setCategoryFormOpen(false);
      toast.success(`Category “${created.name}” added and selected.`);
    } catch (error) {
      setCategoryFormError(apiErrorMessage(error));
    } finally {
      setCategorySaving(false);
    }
  }

  function clearFieldError(key: string) {
    setFieldErrors((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function clearPreviewErrors() {
    setFieldErrors((current) => {
      const next = { ...current };
      let changed = false;
      for (const key of Object.keys(next)) {
        if (key === "previewMedia" || key.startsWith("previewMedia.")) {
          delete next[key];
          changed = true;
        }
      }
      return changed ? next : current;
    });
  }

  function change<K extends keyof ProductDraft>(key: K, value: ProductDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    clearFieldError(key);
    setLocalError(null);
    onClearError();
  }

  function changeMedia(index: number, key: keyof PreviewDraft, value: string) {
    setDraft((current) => ({
      ...current,
      previewMedia: current.previewMedia.map((media, position) =>
        position === index ? { ...media, [key]: value } : media,
      ),
    }));
    clearFieldError(`previewMedia.${index}.${key}`);
    clearFieldError("previewMedia");
    setLocalError(null);
    onClearError();
  }

  function addPreviewMedia() {
    if (draft.previewMedia.length >= MAX_PREVIEW_MEDIA) return;
    change("previewMedia", [
      ...draft.previewMedia,
      { url: "", altText: "", width: "", height: "" },
    ]);
  }

  function removePreviewMedia(index: number) {
    change(
      "previewMedia",
      draft.previewMedia.filter((_, position) => position !== index),
    );
    clearPreviewErrors();
  }

  async function uploadFile(
    file: File,
    productId: string,
    options: { closeOnSuccess?: boolean; successMessage?: string } = {},
  ): Promise<boolean> {
    const validationError = validateDeliverableFile(file);
    if (validationError !== null) {
      setUploadError(validationError);
      return false;
    }

    setUploading(true);
    setUploadError(null);
    setUploadProgress(0);
    setUploadComplete(false);
    try {
      const result = await uploadSellerProductDeliverable(
        productId,
        file,
        setUploadProgress,
      );
      setDeliverable(result.deliverable);
      setSelectedFile(null);
      setUploadComplete(true);
      clearFieldError("deliverable");
      onUploadComplete(result);
      toast.success(
        options.successMessage ??
          (createdInSession
            ? "Draft saved and private deliverable uploaded."
            : "Private deliverable uploaded."),
      );
      if (options.closeOnSuccess === true) onOpenChange(false);
      return true;
    } catch (error) {
      const message = apiErrorMessage(error);
      setUploadError(message);
      toast.error(message);
      return false;
    } finally {
      setUploading(false);
      setConfirmReplacement(false);
    }
  }

  function chooseFile(file: File | undefined) {
    if (file === undefined) return;
    setUploadComplete(false);
    onClearError();

    const validationError = validateDeliverableFile(file);
    if (validationError !== null) {
      setSelectedFile(file);
      setUploadError(validationError);
      return;
    }

    setUploadError(null);
    setSelectedFile(file);
    if (product === null) {
      // The file is uploaded right after "Save draft" creates the product.
      return;
    }
    if (deliverable !== null) {
      setConfirmReplacement(true);
      return;
    }
    void uploadFile(file, product.id, { closeOnSuccess: createdInSession });
  }

  function discardSelection() {
    setSelectedFile(null);
    setUploadError(null);
    setUploadProgress(0);
    setConfirmReplacement(false);
    setUploadComplete(false);
    clearFieldError("deliverable");
  }

  function retryUpload() {
    if (product === null || selectedFile === null) return;
    void uploadFile(selectedFile, product.id, { closeOnSuccess: createdInSession });
  }

  function applyApiError(apiError: ApiError) {
    const mapped: ProductFieldErrors = {};
    for (const detail of apiError.details) {
      if (fieldElementId(detail.field) !== null) {
        mapped[detail.field] = detail.message;
      }
    }
    if (Object.keys(mapped).length > 0) {
      setFieldErrors((current) => ({ ...current, ...mapped }));
      focusFirstError(mapped);
      return;
    }
    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        const alert = document.getElementById("product-save-error");
        if (!(alert instanceof HTMLElement)) return;
        alert.focus({ preventScroll: true });
        alert.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 0);
    }
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || uploading) return;
    if (confirmReplacement) {
      setLocalError("Confirm or cancel the replacement file before saving this product.");
      return;
    }

    const errors = validateProductDraft(draft, categories);
    if (selectedFile !== null && uploadError !== null) {
      errors.deliverable =
        validateDeliverableFile(selectedFile) ??
        "Retry or discard the selected file before saving this product.";
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setLocalError("Please fix the highlighted fields before saving.");
      focusFirstError(errors);
      return;
    }

    setFieldErrors({});
    setLocalError(null);
    const result = await onSave(toSellerProductInput(draft));
    if (!result.ok) {
      if (result.error !== null) applyApiError(result.error);
      return;
    }

    if (result.created) setCreatedInSession(true);

    if (product === null) {
      if (selectedFile !== null) {
        await uploadFile(selectedFile, result.product.id, {
          closeOnSuccess: true,
          successMessage: "Draft saved and private deliverable uploaded.",
        });
        return;
      }
      toast.success("Draft saved. Add a private deliverable before submitting.");
      onOpenChange(false);
      return;
    }

    toast.success("Product changes saved.");
    onOpenChange(false);
  }

  const hasUnresolvedDeliverable = selectedFile !== null && uploadError !== null;
  const submitDisabled =
    busy ||
    uploading ||
    confirmReplacement ||
    categoryLoading ||
    categoryError !== null ||
    categories.length === 0 ||
    hasUnresolvedDeliverable;
  const deliverableErrorText = uploadError ?? fieldErrors.deliverable ?? null;

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && (uploading || busy)) return;
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {product === null || createdInSession ? "Create a product" : "Edit product"}
          </DialogTitle>
          <DialogDescription>
            Add the details buyers need to understand what they are getting.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={(event) => void submitForm(event)}
          className="min-h-0 overflow-y-auto px-5 pb-5 sm:px-6"
        >
          {error !== null && (
            <div
              id="product-save-error"
              tabIndex={-1}
              role="alert"
              className="mb-5 rounded-sm border border-danger-border bg-danger-bg p-4 text-body-sm text-danger outline-none"
            >
              <p>{error.message}</p>
              {error.details.length > 0 && (
                <ul className="mt-2 list-inside list-disc">
                  {error.details.map((detail, index) => (
                    <li key={`${detail.field}-${index}`}>
                      {fieldLabel(detail.field)}: {detail.message}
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
            <div>
              <label htmlFor="product-title" className={fieldClassName()}>
                Product name
              </label>
              <Input
                id="product-title"
                className="mt-2"
                maxLength={120}
                value={draft.title}
                onChange={(event) => change("title", event.target.value)}
                autoComplete="off"
                aria-invalid={fieldErrors.title ? true : undefined}
                aria-describedby={fieldErrors.title ? "product-title-error" : undefined}
              />
              <FieldError id="product-title-error" message={fieldErrors.title} />
            </div>
            <div>
              <label htmlFor="product-slug" className={fieldClassName()}>
                URL slug
              </label>
              <Input
                id="product-slug"
                className="mt-2"
                maxLength={80}
                value={draft.slug}
                onChange={(event) => change("slug", event.target.value)}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={fieldErrors.slug ? true : undefined}
                aria-describedby={
                  fieldErrors.slug ? "product-slug-error" : "product-slug-help"
                }
              />
              <span
                id="product-slug-help"
                className="mt-1 block text-meta font-normal text-secondary"
              >
                Use lowercase letters, numbers and hyphens.
              </span>
              <FieldError id="product-slug-error" message={fieldErrors.slug} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="product-description" className={fieldClassName()}>
                Description
              </label>
              <textarea
                id="product-description"
                className={textareaClassName}
                maxLength={10_000}
                value={draft.description}
                onChange={(event) => change("description", event.target.value)}
                aria-invalid={fieldErrors.description ? true : undefined}
                aria-describedby={
                  fieldErrors.description ? "product-description-error" : undefined
                }
              />
              <FieldError
                id="product-description-error"
                message={fieldErrors.description}
              />
            </div>

            <section className="sm:col-span-2 rounded-sm border border-default bg-surface p-4" aria-label="Listing completeness">
              <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="text-body-sm font-semibold">Listing completeness</h3><span className="text-meta text-secondary">{listingChecks.filter((item) => item.done).length} of {listingChecks.length} required items</span></div>
              <ul className="mt-3 grid gap-2 text-body-sm sm:grid-cols-2">{listingChecks.map((item) => <li key={item.label} className={item.done ? "text-success" : "text-secondary"}><span aria-hidden="true" className="mr-2">{item.done ? "✓" : "○"}</span>{item.label}: {item.done ? "Ready" : "Needed"}</li>)}</ul>
              <p className="mt-2 text-meta text-secondary">This checklist uses the details entered here and does not change product status.</p>
            </section>

            <section className="sm:col-span-2 rounded-sm border border-subtle bg-inset p-4" aria-label="AI listing assistant">
              <div className="flex items-center gap-2 text-body-sm font-semibold"><Sparkles size={16} /> AI listing assistant</div>
              <p className="mt-1 text-meta text-secondary">Generate editable listing copy from the product details. Nothing is saved until you save the form.</p>
              <label htmlFor="listing-ai-features" className={`${fieldClassName()} mt-3`}>Key features, one per line</label>
              <textarea id="listing-ai-features" className={`${textareaClassName} min-h-20`} value={aiFeatures} onChange={(event) => setAiFeatures(event.target.value)} />
              <Button type="button" variant="outline" className="mt-3" disabled={aiBusy} onClick={() => void generateDraft()}>
                {aiBusy ? <LoaderCircle className="animate-spin motion-reduce:animate-none" /> : <Sparkles />} {aiBusy ? "Generating…" : aiDraft ? "Retry generation" : "Generate draft"}
              </Button>
              {aiError && <p role="alert" className="mt-2 text-body-sm text-danger">{aiError}</p>}
              {aiDraft && <div className="mt-3 rounded-sm border border-subtle bg-surface p-3 text-body-sm">
                <p className="font-medium">{aiDraft.title}</p><p className="mt-1 whitespace-pre-wrap text-secondary">{aiDraft.description}</p>
                <p className="mt-2 text-meta text-secondary">Tags: {aiDraft.tags.join(", ")}</p>
                <Button type="button" className="mt-3" onClick={() => {
                  change("title", aiDraft.title); change("description", aiDraft.description); change("tags", aiDraft.tags.join(", "));
                  const suggested = categories.find((item) => item.slug === aiDraft.categorySlug);
                  if (suggested) change("categoryId", suggested.id);
                }}>Apply draft to form</Button>
              </div>}
            </section>

            <div className="sm:col-span-2">
              <label htmlFor="product-tags" className={fieldClassName()}>Tags</label>
              <Input id="product-tags" className="mt-2" value={draft.tags} onChange={(event) => change("tags", event.target.value)} placeholder="Separate tags with commas" />
              <span className="mt-1 block text-meta text-secondary">Use up to 10 tags, separated by commas.</span>
            </div>

            <div>
              <label htmlFor="product-price-minor" className={fieldClassName()}>
                Price in minor units
              </label>
              <Input
                id="product-price-minor"
                className="mt-2"
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_PRICE_MINOR}
                step={1}
                value={draft.priceMinor}
                onChange={(event) => change("priceMinor", event.target.value)}
                aria-invalid={fieldErrors.priceMinor ? true : undefined}
                aria-describedby={
                  fieldErrors.priceMinor
                    ? "product-price-minor-error"
                    : "product-price-minor-help"
                }
              />
              <span
                id="product-price-minor-help"
                className="mt-1 block text-meta font-normal text-secondary"
              >
                Enter an integer amount in the marketplace’s smallest currency unit.
              </span>
              <FieldError
                id="product-price-minor-error"
                message={fieldErrors.priceMinor}
              />
            </div>
            <div>
              <label htmlFor="product-currency" className={fieldClassName()}>
                Currency code
              </label>
              <Input
                id="product-currency"
                className="mt-2 uppercase"
                maxLength={3}
                autoCapitalize="characters"
                placeholder="Use marketplace currency"
                value={draft.currency}
                onChange={(event) => change("currency", event.target.value)}
                aria-invalid={fieldErrors.currency ? true : undefined}
                aria-describedby={
                  fieldErrors.currency
                    ? "product-currency-error"
                    : "product-currency-help"
                }
              />
              <span
                id="product-currency-help"
                className="mt-1 block text-meta font-normal text-secondary"
              >
                Leave blank to use the configured marketplace currency.
              </span>
              <FieldError id="product-currency-error" message={fieldErrors.currency} />
            </div>
            <div className="sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="product-category" className={fieldClassName()}>
                  Category
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={categoryLoading || categoryError !== null || categorySaving}
                  aria-expanded={categoryFormOpen}
                  aria-controls="product-new-category"
                  onClick={() => {
                    if (categoryFormOpen) {
                      closeCategoryForm();
                    } else {
                      setCategoryFormOpen(true);
                      setCategoryFormError(null);
                    }
                  }}
                >
                  <Plus aria-hidden="true" />
                  New category
                </Button>
              </div>
              <Input
                id="product-category-search"
                className="mt-2"
                type="search"
                value={categoryQuery}
                onChange={(event) => setCategoryQuery(event.target.value)}
                placeholder="Search active categories"
                disabled={categoryLoading || categoryError !== null}
                aria-label="Search categories"
                aria-controls="product-category-results"
                aria-describedby={fieldErrors.categoryId ? "product-category-error" : undefined}
              />
              {selectedCategory && (
                <p className="mt-2 flex items-center gap-2 text-body-sm text-secondary">
                  <span className="size-2 rounded-full bg-action-primary" aria-hidden="true" />
                  Selected: <strong className="font-medium text-foreground">{selectedCategory.name}</strong>
                </p>
              )}
              <ul id="product-category-results" aria-label="Matching categories" className="mt-2 max-h-44 overflow-y-auto rounded-sm border border-default bg-surface">
                {normalizedCategoryQuery !== "" && categorySearching ? <li role="status" className="px-3 py-2 text-body-sm text-secondary">Searching categories…</li>
                  : normalizedCategoryQuery !== "" && categorySearchError ? <li role="alert" className="px-3 py-2 text-body-sm text-danger">{categorySearchError}</li>
                    : categoryMatches.length === 0 ? <li role="status" className="px-3 py-2 text-body-sm text-secondary">No matching active categories. Try another search.</li>
                      : categoryMatches.map((category) => <li key={category.id}><button type="button" aria-pressed={draft.categoryId === category.id} onClick={() => { change("categoryId", category.id); setCategoryQuery(""); }} className={cn("flex min-h-10 w-full items-center justify-between px-3 text-left text-body-sm hover:bg-raised focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-focus-ring", draft.categoryId === category.id && "bg-raised font-medium")}>
                        <span>{category.name}</span><span className="text-meta text-secondary">{draft.categoryId === category.id ? "Selected" : "Select"}</span>
                      </button></li>)}
              </ul>
              <FieldError id="product-category-error" message={fieldErrors.categoryId} />
              {categoryLoading ? (
                <p
                  role="status"
                  className="mt-2 flex items-center gap-2 text-body-sm text-secondary"
                >
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin motion-reduce:animate-none"
                  />
                  Loading active categories…
                </p>
              ) : categoryError !== null ? (
                <div className="mt-2 flex flex-wrap items-center gap-3 text-body-sm text-danger">
                  <span>{categoryError}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onRetryCategories}
                  >
                    Retry categories
                  </Button>
                </div>
              ) : categories.length === 0 ? (
                <p className="mt-2 text-body-sm text-secondary">
                  No active product categories are available yet. Add a custom
                  category to get started.
                </p>
              ) : null}
              {categoryFormOpen && (
                <div
                  id="product-new-category"
                  role="group"
                  aria-labelledby="product-new-category-title"
                  className="mt-4 border border-default bg-subtle p-4 sm:p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3
                        id="product-new-category-title"
                        className="text-label font-semibold text-foreground"
                      >
                        Add a custom category
                      </h3>
                      <p className="mt-1 max-w-measure-deck text-meta text-secondary">
                        Can’t find a fit? Suggest a focused category. It is saved
                        immediately, selected for this product, and available for
                        admin review.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label="Close new category form"
                      disabled={categorySaving}
                      onClick={closeCategoryForm}
                    >
                      <X aria-hidden="true" />
                    </Button>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="new-category-name"
                        className="block text-label font-medium text-foreground"
                      >
                        Category name
                      </label>
                      <Input
                        id="new-category-name"
                        className="mt-2 bg-surface"
                        value={newCategoryName}
                        maxLength={60}
                        autoComplete="off"
                        autoFocus
                        placeholder="e.g. Hand Lettering"
                        disabled={categorySaving}
                        aria-invalid={categoryFormError !== null ? true : undefined}
                        aria-describedby={
                          categoryFormError !== null
                            ? "new-category-error"
                            : "new-category-name-help"
                        }
                        onChange={(event) => {
                          setNewCategoryName(event.target.value);
                          setCategoryFormError(null);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            void submitCategory();
                          }
                        }}
                      />
                      <span
                        id="new-category-name-help"
                        className="mt-1 block text-meta text-secondary"
                      >
                        2–60 characters. The URL slug is created automatically.
                      </span>
                    </div>
                    <div>
                      <label
                        htmlFor="new-category-description"
                        className="block text-label font-medium text-foreground"
                      >
                        Description{" "}
                        <span className="font-normal text-secondary">(optional)</span>
                      </label>
                      <Input
                        id="new-category-description"
                        className="mt-2 bg-surface"
                        value={newCategoryDescription}
                        maxLength={300}
                        autoComplete="off"
                        placeholder="What belongs in this category?"
                        disabled={categorySaving}
                        onChange={(event) => {
                          setNewCategoryDescription(event.target.value);
                          setCategoryFormError(null);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            void submitCategory();
                          }
                        }}
                      />
                      <span className="mt-1 block text-meta text-secondary">
                        Up to 300 characters.
                      </span>
                    </div>
                  </div>
                  {categoryFormError !== null && (
                    <p
                      id="new-category-error"
                      role="alert"
                      className="mt-3 text-body-sm text-danger"
                    >
                      {categoryFormError}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={categorySaving || newCategoryName.trim().length < 2}
                      onClick={() => void submitCategory()}
                    >
                      {categorySaving ? (
                        <>
                          <LoaderCircle
                            aria-hidden="true"
                            className="animate-spin motion-reduce:animate-none"
                          />
                          Saving…
                        </>
                      ) : (
                        "Save category"
                      )}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={categorySaving}
                      onClick={closeCategoryForm}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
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
                  id="product-add-preview"
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={draft.previewMedia.length >= MAX_PREVIEW_MEDIA}
                  onClick={addPreviewMedia}
                >
                  <ImagePlus aria-hidden="true" />
                  Add image
                </Button>
              </div>
              {fieldErrors.previewMedia !== undefined && (
                <p id="product-preview-error" className="mt-2 text-meta text-danger">
                  {fieldErrors.previewMedia}
                </p>
              )}
              {draft.previewMedia.length === 0 ? (
                <p className="mt-3 border border-dashed border-default px-4 py-5 text-body-sm text-secondary">
                  No preview images added.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  {draft.previewMedia.map((media, index) => {
                    const urlError = fieldErrors[`previewMedia.${index}.url`];
                    const altError = fieldErrors[`previewMedia.${index}.altText`];
                    const widthError = fieldErrors[`previewMedia.${index}.width`];
                    const heightError = fieldErrors[`previewMedia.${index}.height`];
                    const mediaHasError =
                      urlError !== undefined ||
                      altError !== undefined ||
                      widthError !== undefined ||
                      heightError !== undefined;

                    return (
                      <fieldset
                        key={index}
                        className={cn(
                          "grid gap-3 border bg-subtle p-4 sm:grid-cols-2",
                          mediaHasError ? "border-danger" : "border-default",
                        )}
                      >
                        <legend className="sr-only">Preview image {index + 1}</legend>
                        <div>
                          <label
                            htmlFor={`product-preview-${index}-url`}
                            className={fieldClassName()}
                          >
                            Image URL
                          </label>
                          <Input
                            id={`product-preview-${index}-url`}
                            className="mt-2"
                            type="text"
                            inputMode="url"
                            maxLength={2048}
                            placeholder="https://… or /images/…"
                            value={media.url}
                            onChange={(event) =>
                              changeMedia(index, "url", event.target.value)
                            }
                            aria-invalid={urlError ? true : undefined}
                            aria-describedby={
                              urlError ? `product-preview-${index}-url-error` : undefined
                            }
                          />
                          <FieldError
                            id={`product-preview-${index}-url-error`}
                            message={urlError}
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`product-preview-${index}-altText`}
                            className={fieldClassName()}
                          >
                            Alt text
                          </label>
                          <Input
                            id={`product-preview-${index}-altText`}
                            className="mt-2"
                            maxLength={160}
                            value={media.altText}
                            onChange={(event) =>
                              changeMedia(index, "altText", event.target.value)
                            }
                            aria-invalid={altError ? true : undefined}
                            aria-describedby={
                              altError
                                ? `product-preview-${index}-altText-error`
                                : undefined
                            }
                          />
                          <FieldError
                            id={`product-preview-${index}-altText-error`}
                            message={altError}
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`product-preview-${index}-width`}
                            className={fieldClassName()}
                          >
                            Width in pixels
                          </label>
                          <Input
                            id={`product-preview-${index}-width`}
                            className="mt-2"
                            type="number"
                            min={1}
                            max={10_000}
                            step={1}
                            value={media.width}
                            onChange={(event) =>
                              changeMedia(index, "width", event.target.value)
                            }
                            aria-invalid={widthError ? true : undefined}
                            aria-describedby={
                              widthError
                                ? `product-preview-${index}-width-error`
                                : undefined
                            }
                          />
                          <FieldError
                            id={`product-preview-${index}-width-error`}
                            message={widthError}
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`product-preview-${index}-height`}
                            className={fieldClassName()}
                          >
                            Height in pixels
                          </label>
                          <Input
                            id={`product-preview-${index}-height`}
                            className="mt-2"
                            type="number"
                            min={1}
                            max={10_000}
                            step={1}
                            value={media.height}
                            onChange={(event) =>
                              changeMedia(index, "height", event.target.value)
                            }
                            aria-invalid={heightError ? true : undefined}
                            aria-describedby={
                              heightError
                                ? `product-preview-${index}-height-error`
                                : undefined
                            }
                          />
                          <FieldError
                            id={`product-preview-${index}-height-error`}
                            message={heightError}
                          />
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="justify-self-start text-danger sm:col-span-2"
                          onClick={() => removePreviewMedia(index)}
                        >
                          <X aria-hidden="true" />
                          Remove image
                        </Button>
                      </fieldset>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="product-release-notes" className={fieldClassName()}>
                Release notes{" "}
                <span className="font-normal text-secondary">(optional)</span>
              </label>
              <textarea
                id="product-release-notes"
                className={cn(textareaClassName, "min-h-20")}
                maxLength={MAX_RELEASE_NOTES_LENGTH}
                value={draft.releaseNotes}
                onChange={(event) => change("releaseNotes", event.target.value)}
                aria-invalid={fieldErrors.releaseNotes ? true : undefined}
                aria-describedby={
                  fieldErrors.releaseNotes ? "product-release-notes-error" : undefined
                }
              />
              <FieldError
                id="product-release-notes-error"
                message={fieldErrors.releaseNotes}
              />
            </div>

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
                    Only buyers with a confirmed paid order can download this file. It is
                    never shown publicly.
                  </p>
                  <p className="mt-2 text-meta text-secondary">
                    PDF, JPEG, PNG, WebP, MP3, MP4 or WebM · up to 50 MiB
                  </p>

                  {deliverable !== null ? (
                    <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-body-sm text-foreground">
                      <FileCheck2 aria-hidden="true" className="size-4 shrink-0 text-success" />
                      <span className="break-all font-medium">
                        {deliverable.originalFilename}
                      </span>
                      <span className="text-secondary">
                        {formatFileSize(deliverable.sizeBytes)}
                      </span>
                    </div>
                  ) : product === null ? (
                    <p className="mt-3 text-body-sm text-secondary">
                      Choose a private file now and it will be uploaded right after this
                      draft is created. You can also save the draft and attach it later.
                    </p>
                  ) : (
                    <p className="mt-3 text-body-sm text-secondary">
                      No private file attached. Add one before submitting for review.
                    </p>
                  )}

                  <div className="mt-4">
                    <label
                      htmlFor="product-deliverable-file"
                      className="block text-label font-medium text-foreground"
                    >
                      {deliverable === null ? "Choose a private file" : "Choose a replacement"}
                      <Input
                        id="product-deliverable-file"
                        className="mt-2 max-w-xl bg-surface"
                        type="file"
                        accept={DELIVERABLE_EXTENSIONS.join(",")}
                        disabled={uploading || busy}
                        onChange={(event) => {
                          chooseFile(event.currentTarget.files?.[0]);
                          event.currentTarget.value = "";
                        }}
                        aria-invalid={
                          deliverableErrorText !== null ? true : undefined
                        }
                        aria-describedby={
                          deliverableErrorText !== null
                            ? "product-deliverable-error"
                            : undefined
                        }
                      />
                    </label>
                  </div>

                  {selectedFile !== null &&
                    product === null &&
                    uploadError === null &&
                    !uploading && (
                      <p role="status" className="mt-3 text-body-sm text-secondary">
                        <span className="break-all font-medium text-foreground">
                          {selectedFile.name}
                        </span>{" "}
                        ({formatFileSize(selectedFile.size)}) will upload after the draft is
                        saved.
                      </p>
                    )}

                  {confirmReplacement && selectedFile !== null && (
                    <div className="mt-3 border border-warning-border bg-surface p-3">
                      <p className="text-body-sm text-foreground">
                        Replace the current file with{" "}
                        <strong>{selectedFile.name}</strong> (
                        {formatFileSize(selectedFile.size)})?
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={uploading || product === null}
                          onClick={() => {
                            if (product !== null) void uploadFile(selectedFile, product.id);
                          }}
                        >
                          Replace deliverable
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={discardSelection}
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
                  {deliverableErrorText !== null && (
                    <div
                      id="product-deliverable-error"
                      role="alert"
                      className="mt-3 flex flex-wrap items-center gap-3"
                    >
                      <p className="text-body-sm text-danger">{deliverableErrorText}</p>
                      {selectedFile !== null && !uploading && (
                        <div className="flex flex-wrap gap-2">
                          {product !== null &&
                            validateDeliverableFile(selectedFile) === null && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={retryUpload}
                              >
                                <FileUp aria-hidden="true" />
                                Retry upload
                              </Button>
                            )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={discardSelection}
                          >
                            Discard selection
                          </Button>
                        </div>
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
            <Button type="submit" disabled={submitDisabled} className="h-11">
              {busy ? (
                <>
                  <LoaderCircle
                    aria-hidden="true"
                    className="animate-spin motion-reduce:animate-none"
                  />
                  Saving…
                </>
              ) : uploading ? (
                <>
                  <LoaderCircle
                    aria-hidden="true"
                    className="animate-spin motion-reduce:animate-none"
                  />
                  Uploading…
                </>
              ) : product === null || createdInSession ? (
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
