"use client";

import Link from "next/link";
import type { PointerEvent } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { PackageSearch } from "lucide-react";
import { PreviewImage } from "@/components/catalog/preview-image";
import { formatMoney } from "@/lib/format";
import { motionTransitions } from "@/styles/motion";
import type { PublicProductCard } from "@/types/catalog";

type ProductShelfProps = {
  status: "loading" | "error" | "success";
  products: PublicProductCard[];
};

export function ProductShelf({ status, products }: ProductShelfProps) {
  const reduceMotion = useReducedMotion();
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const rotateX = useSpring(pointerY, { stiffness: 140, damping: 22 });
  const rotateY = useSpring(pointerX, { stiffness: 140, damping: 22 });

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (reduceMotion || event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    pointerX.set(x * 7);
    pointerY.set(y * -7);
  }

  function resetPointer() {
    pointerX.set(0);
    pointerY.set(0);
  }

  const showProducts = status === "success" && products.length > 0;

  return (
    <motion.div
      className="pm-hero-stage"
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={motionTransitions.reveal}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPointer}
    >
      <motion.div
        className={`pm-hero-art${showProducts ? ` pm-hero-art--${Math.min(products.length, 3)}` : ""}`}
        style={{ rotateX, rotateY, transformPerspective: 1100 }}
        aria-label={showProducts ? "Recent products from the catalog" : undefined}
        role={showProducts ? "group" : undefined}
      >
        {showProducts ? (
          products.slice(0, 3).map((product, index) => (
            <Link
              key={product.id}
              href={`/products/${product.slug}`}
              aria-label={`View ${product.title}`}
              className={`pm-hero-tile pm-hero-tile-${index + 1}`}
            >
              <span className="pm-hero-card-media">
                <PreviewImage
                  media={product.cover}
                  alt={product.cover?.altText.trim() || `${product.title} preview`}
                  eager={index === 0}
                />
              </span>
              <span className="pm-hero-card-copy">
                <span className="block truncate text-meta text-secondary">
                  {product.category.name}
                </span>
                <span className="mt-1 block line-clamp-2 font-heading text-label font-semibold text-foreground">
                  {product.title}
                </span>
                <span className="mt-1 block text-meta font-medium text-foreground">
                  {formatMoney(product.priceMinor, product.currency)}
                </span>
              </span>
            </Link>
          ))
        ) : status === "loading" ? (
          <div className="pm-hero-loading" aria-label="Loading catalog previews">
            <span className="pm-skeleton" />
            <span className="pm-skeleton" />
            <span className="pm-skeleton" />
          </div>
        ) : (
          <div className="pm-hero-empty" role={status === "error" ? "status" : "group"}>
            <span className="flex size-11 items-center justify-center bg-inset text-secondary">
              <PackageSearch aria-hidden="true" className="size-5" />
            </span>
            <h2 className="mt-5 max-w-[16ch] font-heading text-h3 font-semibold">
              {status === "error"
                ? "The catalog preview is unavailable."
                : "A new collection starts with one good idea."}
            </h2>
            <p className="mt-2 max-w-[32ch] text-body-sm text-secondary">
              {status === "error"
                ? "Browse the catalog to try loading products again."
                : "There are no published products yet. Check back as creators share their work."}
            </p>
            <Link
              href="/products"
              className="mt-5 inline-flex min-h-11 items-center text-label font-medium text-link underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              Explore the catalog
            </Link>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
