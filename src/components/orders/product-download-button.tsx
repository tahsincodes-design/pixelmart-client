"use client";

import { useState } from "react";
import { Check, Download, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  describeApiError,
  type ApiErrorInfo,
} from "@/features/catalog/error-message";
import { downloadProduct } from "@/lib/api";

function saveDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

export function ProductDownloadButton({
  productId,
  title,
  available,
}: {
  productId: string;
  title: string;
  available: boolean;
}) {
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [error, setError] = useState<ApiErrorInfo | null>(null);

  async function handleDownload() {
    setError(null);
    setDownloaded(false);
    setDownloading(true);
    try {
      const result = await downloadProduct(productId);
      saveDownload(result.blob, result.filename);
      setDownloaded(true);
    } catch (downloadError: unknown) {
      setError(
        describeApiError(
          downloadError,
          "The file could not be downloaded. Try again.",
        ),
      );
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="min-w-0">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!available || downloading}
        aria-busy={downloading}
        aria-label={
          downloading
            ? `Downloading ${title}`
              : downloaded
                ? `${title} downloaded`
                : available
              ? `Download ${title}`
              : `Download unavailable for ${title}`
        }
        onClick={handleDownload}
        className="h-9 max-w-full rounded-sm border-default px-3 text-label text-foreground"
      >
        {downloading ? (
          <LoaderCircle
            aria-hidden="true"
            className="size-4 animate-spin motion-reduce:animate-none"
          />
        ) : downloaded ? (
          <Check aria-hidden="true" className="pm-download-success size-4 text-success" />
        ) : (
          <Download aria-hidden="true" className="size-4" />
        )}
        <span className="truncate">
          {downloading
            ? "Preparing download…"
              : downloaded
                ? "Downloaded"
                : available
              ? "Download"
              : "Download unavailable"}
        </span>
      </Button>
      {!available && (
        <p className="mt-1 max-w-xs text-meta text-secondary">
          Downloads unlock after payment and fulfillment are confirmed.
        </p>
      )}
      {error !== null && (
        <p role="alert" className="mt-1 max-w-xs text-meta text-danger">
          {error.message} Select “Download” to retry.
        </p>
      )}
    </div>
  );
}
