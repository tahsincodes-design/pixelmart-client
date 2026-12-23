"use client";

import { HeroShowcase } from "@/components/home/hero-showcase";
import type { HeroCard } from "@/components/home/hero-data";
import type { CategoryPublic } from "@/types/catalog";

type Hero3DStackProps = {
  cards: HeroCard[];
  categories: CategoryPublic[];
  productsStatus: "loading" | "error" | "success";
};

/** Compact 3D product deck used by the homepage hero. */
export function Hero3DStack(props: Hero3DStackProps) {
  return (
    <div className="hero-3d-stack perspective-[1100px] [transform-style:preserve-3d]">
      <HeroShowcase {...props} />
    </div>
  );
}
