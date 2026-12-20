"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PreviewMedia } from "@/types/catalog";

/** Only root-relative paths and absolute http(s) URLs are rendered as media. */
function isRenderablePreviewUrl(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed === "") return false;
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");

  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

type PreviewImageProps = {
  media: PreviewMedia | null | undefined;
  alt: string;
  /** `cover` for cards, `contain` for product gallery frames. */
  fit?: "cover" | "contain";
  eager?: boolean;
  /** `tile` shows the labeled neutral fallback; `icon` is for compact thumbnails. */
  fallback?: "tile" | "icon";
  className?: string;
};

/**
 * Public preview renderer with a neutral fallback tile. Uses a plain responsive
 * `<img>` because preview URLs come from the API (root-relative or remote) and
 * no image-host allowlist is configured in `next.config.ts`.
 */
export function PreviewImage({
  media,
  alt,
  fit = "cover",
  eager = false,
  fallback = "tile",
  className,
}: PreviewImageProps) {
  const src = media?.url.trim() ?? "";
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const usable =
    src !== "" && isRenderablePreviewUrl(src) && failedSrc !== src;
  const dimensions =
    media !== null &&
    media !== undefined &&
    media.width > 0 &&
    media.height > 0
      ? { width: media.width, height: media.height }
      : {};

  return (
    <div
      className={cn(
        "relative flex h-full w-full items-center justify-center overflow-hidden",
        className,
      )}
    >
      {usable ? (
        // eslint-disable-next-line @next/next/no-img-element -- preview media URLs may use arbitrary public hosts and next.config.ts has no image remotePatterns allowlist.
        <img
          src={src}
          alt={alt}
          {...dimensions}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          onError={() => setFailedSrc(src)}
          className={cn(
            "h-full w-full select-none",
            fit === "contain" ? "object-contain" : "object-cover",
          )}
        />
      ) : fallback === "icon" ? (
        <span className="flex size-full items-center justify-center bg-inset text-muted-foreground">
          <ImageOff aria-hidden="true" className="size-5" strokeWidth={1.5} />
          <span className="sr-only">Preview unavailable</span>
        </span>
      ) : (
        <span className="flex size-full flex-col items-center justify-center gap-2 bg-inset px-3 text-center text-muted-foreground">
          <ImageOff aria-hidden="true" className="size-7" strokeWidth={1.5} />
          <span className="text-meta">Preview unavailable</span>
        </span>
      )}
    </div>
  );
}
