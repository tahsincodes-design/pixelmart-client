import { getCategoryCatalogHref } from "@/features/catalog/url-state";
import type {
  CategoryPublic,
  PublicProductCard,
} from "@/types/catalog";

/** Brand-coloured SVG art variants used when no live cover image is available. */
export type HeroArtVariant =
  | "pixel-grid"
  | "waveform"
  | "layout"
  | "typography"
  | "orbit"
  | "blocks"
  | "poster"
  | "ui-kit";

export interface HeroCard {
  id: string;
  title: string;
  category: { name: string; slug: string };
  priceMinor: number;
  currency: string;
  /** Live cover from the catalog API; preview cards render brand art instead. */
  cover: PublicProductCard["cover"];
  href: string;
  sellerName: string;
  art: HeroArtVariant;
  isPreview: boolean;
}

export interface HeroTab {
  /** `null` is the "All" tab. */
  slug: string | null;
  label: string;
  count: number;
}

const PREVIEW_SELLER = "Preview collection";
const PREVIEW_CURRENCY = "USD";

function previewCard(
  id: string,
  title: string,
  categoryName: string,
  categorySlug: string,
  priceMinor: number,
  art: HeroArtVariant,
): HeroCard {
  return {
    id,
    title,
    category: { name: categoryName, slug: categorySlug },
    priceMinor,
    currency: PREVIEW_CURRENCY,
    cover: null,
    href: getCategoryCatalogHref(categorySlug),
    sellerName: PREVIEW_SELLER,
    art,
    isPreview: true,
  };
}

/**
 * Curated preview cards shown only when the live catalog cannot fill the deck
 * (offline API, empty catalog, or fewer than four live products). They use
 * generated brand art so no external image can fail, and link to the matching
 * real category in the catalog.
 */
export const HERO_PREVIEW_CARDS: readonly HeroCard[] = [
  previewCard(
    "preview-orbit",
    "Orbit Wallpaper Pack",
    "Digital Art",
    "digital-art",
    1200,
    "orbit",
  ),
  previewCard(
    "preview-lumen",
    "Lumen Icon Set",
    "Icons & UI Graphics",
    "icons-ui-graphics",
    2400,
    "pixel-grid",
  ),
  previewCard(
    "preview-night-shift",
    "Night Shift Lo-Fi",
    "Audio & Music",
    "audio-music",
    1800,
    "waveform",
  ),
  previewCard(
    "preview-studio-grid",
    "Studio Grid Portfolio Kit",
    "Graphics & Design",
    "graphics-design",
    3200,
    "layout",
  ),
  previewCard(
    "preview-prism",
    "Prism Texture Pack",
    "Digital Art",
    "digital-art",
    1900,
    "blocks",
  ),
  previewCard(
    "preview-mono",
    "Mono UI Kit",
    "Icons & UI Graphics",
    "icons-ui-graphics",
    3600,
    "ui-kit",
  ),
  previewCard(
    "preview-field-notes",
    "Field Notes SFX",
    "Audio & Music",
    "audio-music",
    2200,
    "poster",
  ),
  previewCard(
    "preview-brutalist",
    "Brutalist Poster Pack",
    "Graphics & Design",
    "graphics-design",
    1600,
    "typography",
  ),
  previewCard(
    "preview-type-pairing",
    "Editorial Type Pairing Guide",
    "E-books & Guides",
    "ebooks-guides",
    1500,
    "typography",
  ),
  previewCard(
    "preview-launch-week",
    "Launch Week Social Kit",
    "Business & Marketing",
    "business-marketing",
    2800,
    "blocks",
  ),
];

const MAX_LIVE_CARDS = 6;
const MIN_DECK_WITH_LIVE = 8;
const MIN_DECK_OFFLINE = HERO_PREVIEW_CARDS.length;

function toHeroCard(product: PublicProductCard): HeroCard {
  return {
    id: product.id,
    title: product.title,
    category: {
      name: product.category.name,
      slug: product.category.slug,
    },
    priceMinor: product.priceMinor,
    currency: product.currency,
    cover: product.cover,
    href: `/products/${product.slug}`,
    sellerName: product.seller.storeName.trim() || "Independent seller",
    art: "pixel-grid",
    isPreview: false,
  };
}

/**
 * Builds the showcase deck. Live products always come first; preview cards only
 * fill in when the live catalog has fewer than four usable products.
 */
export function buildHeroCards(
  products: readonly PublicProductCard[],
): HeroCard[] {
  const live = products.slice(0, MAX_LIVE_CARDS).map(toHeroCard);
  if (live.length >= 4) return live;

  const usedIds = new Set(live.map((card) => card.id));
  const target = live.length === 0 ? MIN_DECK_OFFLINE : MIN_DECK_WITH_LIVE;
  const cards = [...live];

  for (const preview of HERO_PREVIEW_CARDS) {
    if (cards.length >= target) break;
    if (usedIds.has(preview.id)) continue;
    cards.push(preview);
  }

  return cards;
}

const MAX_CATEGORY_TABS = 4;

/**
 * Builds "All" plus up to four category tabs that actually contain cards.
 * API categories control the order and display names when available; card
 * categories are the fallback when the categories request failed.
 */
export function buildHeroTabs(
  cards: readonly HeroCard[],
  categories: readonly CategoryPublic[],
): HeroTab[] {
  const counts = new Map<string, { name: string; count: number }>();
  for (const card of cards) {
    const existing = counts.get(card.category.slug);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(card.category.slug, {
        name: card.category.name,
        count: 1,
      });
    }
  }

  const apiNames = new Map(
    categories.map((category) => [category.slug, category.name]),
  );
  const orderedSlugs: string[] = [];
  const seen = new Set<string>();

  for (const category of categories) {
    if (counts.has(category.slug) && !seen.has(category.slug)) {
      orderedSlugs.push(category.slug);
      seen.add(category.slug);
    }
  }
  for (const card of cards) {
    if (!seen.has(card.category.slug)) {
      orderedSlugs.push(card.category.slug);
      seen.add(card.category.slug);
    }
  }

  const tabs: HeroTab[] = [{ slug: null, label: "All", count: cards.length }];
  for (const slug of orderedSlugs.slice(0, MAX_CATEGORY_TABS)) {
    const entry = counts.get(slug);
    if (!entry) continue;
    tabs.push({
      slug,
      label: apiNames.get(slug) ?? entry.name,
      count: entry.count,
    });
  }

  return tabs;
}

/** Shortest signed distance between two indexes on a wrapping deck. */
export function deckOffset(
  index: number,
  activeIndex: number,
  count: number,
): number {
  if (count <= 1) return 0;
  const raw = (index - activeIndex + count) % count;
  return raw > count / 2 ? raw - count : raw;
}

export function heroTabId(slug: string | null): string {
  return `hero-tab-${slug ?? "all"}`;
}
