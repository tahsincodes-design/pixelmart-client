"use client";

import { useMemo, type MouseEvent as ReactMouseEvent } from "react";
import Link from "next/link";
import { useReducedMotion } from "motion/react";
import { ArrowDown, ArrowUpRight, Check, Sparkles } from "lucide-react";
import { HeroShowcase } from "@/components/home/hero-showcase";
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
  "h-12 w-full rounded-sm bg-action-primary px-5 text-button text-action-foreground hover:bg-action-primary-hover active:bg-action-primary-active sm:w-auto";
const secondaryActionClass =
  "h-12 w-full rounded-sm border border-strong bg-raised px-5 text-button text-foreground hover:bg-inset sm:w-auto";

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
      className="pm-hero relative isolate border-b border-default bg-canvas"
    >
      <div className="container-page pm-hero-inner">
        <div className="pm-hero-copy">
          <p className="pm-hero-kicker pm-hero-reveal pm-hero-reveal-1 text-label text-secondary">
            Digital goods from independent creators
          </p>

          <h1
            id="hero-heading"
            className="pm-hero-title pm-hero-reveal pm-hero-reveal-2"
          >
            Discover and sell digital work worth keeping.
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
              className="inline-flex min-h-12 items-center gap-2 rounded-sm px-2 text-label text-secondary underline-offset-4 transition-colors duration-(--pm-motion-fast) ease-standard hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring sm:px-1"
            >
              <Sparkles
                aria-hidden="true"
                className="size-4 text-info"
                strokeWidth={1.75}
              />
              Ask the shopping assistant
            </Link>
          </div>

          <ul className="pm-hero-proof pm-hero-reveal pm-hero-reveal-5">
            {proofPoints.map((point) => (
              <li key={point} className="pm-hero-proof-item">
                <Check
                  aria-hidden="true"
                  className="size-3.5 shrink-0 text-foreground"
                  strokeWidth={2}
                />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <div className="pm-hero-showcase pm-hero-reveal pm-hero-reveal-stage">
          <HeroShowcase
            cards={cards}
            categories={categoriesStatus === "success" ? categories : []}
            productsStatus={productsStatus}
          />
        </div>
      </div>
    </section>
  );
}
