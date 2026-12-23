"use client";

import { useMemo, type MouseEvent as ReactMouseEvent } from "react";
import Link from "next/link";
import { useReducedMotion } from "motion/react";
import { ArrowDown, ArrowUpRight, Check, Sparkles } from "lucide-react";
import { Hero3DStack } from "@/components/hero/hero-3d-stack";
import { buildHeroCards } from "@/components/home/hero-data";
import { Button } from "@/components/ui/button";
import { useAuthSession } from "@/components/providers/auth-provider";
import { getLoginHref } from "@/lib/auth/redirect";
import type { CategoryPublic, PublicProductCard } from "@/types/catalog";

type CatalogStatus = "loading" | "error" | "success";

type HeroSectionProps = {
  products: PublicProductCard[];
  categories: CategoryPublic[];
  productsStatus: CatalogStatus;
  categoriesStatus: CatalogStatus;
};

const primaryActionClass =
  "hero-primary-action h-10 w-full rounded-xl border border-[var(--border-gold)] bg-[#5C1E22] px-5 text-button text-[#E4CCA0] hover:bg-[#73252B] active:bg-[#48171B] sm:w-auto";
const secondaryActionClass =
  "h-10 w-full rounded-xl border border-[var(--border)] bg-[#102235]/80 px-4 text-button text-[#D4B67B] hover:border-[var(--border-gold)] sm:w-auto";

const proofPoints = [
  "Instant downloads",
  "Secure checkout",
  "Creator-owned work",
] as const;

export function HeroSection({
  products,
  categories,
  productsStatus,
  categoriesStatus,
}: HeroSectionProps) {
  const { session } = useAuthSession();
  const reduceMotion = useReducedMotion() ?? false;
  const cards = useMemo(() => buildHeroCards(products), [products]);
  const sellingHref = session?.user.role === "seller"
    ? "/dashboard/seller#add-product"
    : session?.user.role === "admin"
      ? "/dashboard/admin"
      : session === null
        ? getLoginHref("/dashboard/buyer#seller-application")
        : "/dashboard/buyer#seller-application";
  const sellingLabel = session?.user.role === "seller"
    ? "Add a product"
    : session?.user.role === "admin"
      ? "Admin console"
      : "Start selling";

  function handleExplore(event: ReactMouseEvent<HTMLAnchorElement>) {
    const target = document.getElementById("catalog");
    if (target === null) return;
    event.preventDefault();
    target.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
    window.history.replaceState(null, "", "#catalog");
  }

  return (
    <section
      aria-labelledby="hero-heading"
      className="pm-hero relative isolate border-b border-[var(--border)] bg-[var(--background)]"
    >
      <div className="pm-hero-inner mx-auto max-w-6xl px-4 sm:px-6">
        <div className="pm-hero-copy">
          <p className="pm-hero-kicker pm-hero-reveal pm-hero-reveal-1 w-fit rounded-full border border-[var(--border)] bg-[rgba(215,168,156,0.08)] px-3 py-1 text-xs text-[var(--accent-blush)]">
            Digital goods from independent creators
          </p>

          <h1
            id="hero-heading"
            className="pm-hero-title pm-hero-reveal pm-hero-reveal-2 max-w-[15ch] text-[2.1rem] leading-[1.1] tracking-[-0.03em] sm:text-[2.5rem] lg:text-[2.95rem]"
          >
            <span className="block">Discover and sell</span>
            <span className="hero-title-shimmer block">digital work</span>
            <span className="block">worth keeping.</span>
          </h1>

          <p className="pm-hero-subtitle pm-hero-reveal pm-hero-reveal-3">
            Templates, art, audio, and tools from independent makers. Buy once,
            download instantly, and keep building.
          </p>

          <div className="pm-hero-actions pm-hero-reveal pm-hero-reveal-4">
            <Button asChild className={primaryActionClass}>
              <a href="#catalog" onClick={handleExplore}>
                <ArrowDown aria-hidden="true" className="size-4" strokeWidth={2} />
                Explore products
              </a>
            </Button>
            <Button asChild variant="outline" className={secondaryActionClass}>
              <Link href={sellingHref}>
                <ArrowUpRight aria-hidden="true" className="size-4" strokeWidth={2} />
                {sellingLabel}
              </Link>
            </Button>
            <Link
              href="/products?ai=1"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl px-2 text-sm text-[var(--accent-blush)] underline-offset-4 transition-colors duration-(--pm-motion-fast) ease-standard hover:text-[var(--foreground)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring sm:px-1"
            >
              <Sparkles
                aria-hidden="true"
                className="size-4 text-[var(--accent-blush)]"
                strokeWidth={1.75}
              />
              Ask the shopping assistant
            </Link>
          </div>

          <ul className="pm-hero-proof pm-hero-reveal pm-hero-reveal-5 mt-5 flex-nowrap">
            {proofPoints.map((point) => (
              <li key={point} className="pm-hero-proof-item">
                <Check
                  aria-hidden="true"
                  className="size-3.5 shrink-0 text-[var(--accent-gold)]"
                  strokeWidth={2}
                />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <div className="pm-hero-showcase pm-hero-reveal pm-hero-reveal-stage">
          <Hero3DStack
            cards={cards}
            categories={categoriesStatus === "success" ? categories : []}
            productsStatus={productsStatus}
          />
        </div>
      </div>
    </section>
  );
}
