"use client";

import { useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import { PreviewImage } from "@/components/catalog/preview-image";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { PreviewMedia } from "@/types/catalog";

type ProductGalleryProps = {
  title: string;
  media: PreviewMedia[];
};

/**
 * Product media gallery: 16:10 contained main frame on an inset surface,
 * optional thumbnail strip (up to 6 visible, scrollable beyond) and a Dialog
 * lightbox with counter, previous/next controls and arrow-key navigation.
 * Radix Dialog restores focus to the main preview trigger on close.
 */
export function ProductGallery({ title, media }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const count = media.length;
  const safeIndex = count === 0 ? 0 : Math.min(Math.max(activeIndex, 0), count - 1);
  const activeMedia = count === 0 ? null : (media[safeIndex] ?? null);
  const mainAlt = `${title} preview ${safeIndex + 1}`;

  function goTo(index: number) {
    if (count === 0) return;
    setActiveIndex(Math.min(Math.max(index, 0), count - 1));
  }

  function handleLightboxKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(safeIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(safeIndex + 1);
    }
  }

  return (
    <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
      <div>
        <div className="aspect-[16/10] w-full overflow-hidden rounded-sm border border-default bg-inset">
          {activeMedia === null ? (
            <PreviewImage media={null} alt="" fit="contain" fallback="tile" />
          ) : (
            // Trigger registers the opener so Radix Dialog returns focus here.
            <DialogTrigger asChild>
              <button
                type="button"
                aria-label={`Open larger preview of ${title}`}
                className="group relative block size-full cursor-zoom-in rounded-sm focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus-ring"
              >
                <PreviewImage
                  key={activeMedia.url}
                  media={activeMedia}
                  alt={mainAlt}
                  fit="contain"
                  eager
                  className="pm-gallery-image"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-3 inline-flex size-9 items-center justify-center rounded-sm border border-default bg-canvas/85 text-foreground"
                >
                  <Maximize2 className="size-4" strokeWidth={1.75} />
                </span>
              </button>
            </DialogTrigger>
          )}
        </div>

        {count > 1 && (
        <ul
          aria-label={`${title} preview images`}
          className="mt-3 flex max-w-full gap-2.5 overflow-x-auto pb-1"
        >
          {media.map((item, index) => {
            const isActive = index === safeIndex;
            return (
              <li key={`${item.url}-${index}`} className="shrink-0">
                <button
                  type="button"
                  onClick={() => goTo(index)}
                  aria-label={`Show preview ${index + 1} of ${count}`}
                  aria-current={isActive ? "true" : undefined}
                  className={cn(
                    "relative block aspect-[16/10] w-24 overflow-hidden rounded-sm border bg-inset transition-colors duration-(--pm-motion-fast) ease-standard focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
                    isActive
                      ? "border-strong"
                      : "border-default hover:border-strong",
                  )}
                >
                  <PreviewImage
                    media={item}
                    alt=""
                    fit="cover"
                    fallback="icon"
                  />
                  {isActive && (
                    <>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-action-primary"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 w-0.5 bg-action-primary"
                      />
                    </>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        )}

        <DialogContent
          className="max-w-5xl gap-0 p-0"
          closeLabel="Close preview"
          onKeyDown={handleLightboxKeyDown}
        >
          <DialogHeader className="border-b border-subtle px-5 py-4 pr-16 sm:px-6">
            <DialogTitle className="truncate">{title}</DialogTitle>
            <DialogDescription>
              Product preview image {safeIndex + 1} of {count}
            </DialogDescription>
          </DialogHeader>

          <div className="flex min-h-0 flex-1 items-center justify-center bg-inset p-4 sm:p-6">
            <div className="h-[min(60dvh,32rem)] w-full max-w-4xl">
              {activeMedia !== null && (
                <PreviewImage
                  media={activeMedia}
                  alt={`${title} preview ${safeIndex + 1}`}
                  fit="contain"
                  eager
                />
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-subtle px-4 py-3 sm:px-6">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => goTo(safeIndex - 1)}
              disabled={safeIndex <= 0}
              aria-label="Previous preview"
              className="size-11 rounded-sm border-strong bg-raised text-foreground hover:bg-inset"
            >
              <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </Button>

            <p
              aria-live="polite"
              className="text-body-sm text-secondary tabular-nums"
            >
              {safeIndex + 1} of {count}
            </p>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => goTo(safeIndex + 1)}
              disabled={safeIndex >= count - 1}
              aria-label="Next preview"
              className="size-11 rounded-sm border-strong bg-raised text-foreground hover:bg-inset"
            >
              <ChevronRight aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </Button>
          </div>
        </DialogContent>
      </div>
    </Dialog>
  );
}
