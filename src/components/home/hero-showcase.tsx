"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Link from "next/link";
import {
  motion,
  useAnimationControls,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import { PreviewImage } from "@/components/catalog/preview-image";
import {
  buildHeroTabs,
  deckOffset,
  heroTabId,
  type HeroCard,
  type HeroTab,
} from "@/components/home/hero-data";
import { HeroPreviewArt } from "@/components/home/hero-preview-art";
import { HOME_REPLAY_EVENT } from "@/features/home/home-replay";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { motionEasings } from "@/styles/motion";
import type { CategoryPublic } from "@/types/catalog";

type ProductsStatus = "loading" | "error" | "success";

type HeroShowcaseProps = {
  cards: HeroCard[];
  categories: CategoryPublic[];
  productsStatus: ProductsStatus;
};

type ShowcaseCardStyle = CSSProperties & {
  "--pm-card-offset": number;
  "--pm-card-abs": number;
  "--pm-card-index": number;
  zIndex: number;
};

type CatalogNoteTone = "live" | "mixed" | "preview" | "loading";

const DRAG_START_PX = 8;
const DRAG_CYCLE_PX = 44;
const DOUBLE_TAP_MS = 320;
const MAX_VISIBLE_OFFSET = 2;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function catalogNoteFor(
  cards: readonly HeroCard[],
  productsStatus: ProductsStatus,
): { text: string; tone: CatalogNoteTone } {
  const previewCount = cards.filter((card) => card.isPreview).length;
  const liveCount = cards.length - previewCount;

  if (productsStatus === "loading") {
    return { text: "Loading live catalog…", tone: "loading" };
  }
  if (productsStatus === "error") {
    return { text: "Offline preview collection", tone: "preview" };
  }
  if (liveCount === 0) {
    return { text: "Preview collection", tone: "preview" };
  }
  if (previewCount > 0) {
    return { text: "Live picks + previews", tone: "mixed" };
  }
  return { text: "Live catalog picks", tone: "live" };
}

export function HeroShowcase({
  cards,
  categories,
  productsStatus,
}: HeroShowcaseProps) {
  const reduceMotion = useReducedMotion() ?? false;

  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [shuffledIds, setShuffledIds] = useState<string[] | null>(null);
  const [motionPaused, setMotionPaused] = useState(false);
  const [dragging, setDragging] = useState(false);

  const tabs = useMemo(() => buildHeroTabs(cards, categories), [cards, categories]);
  const effectiveCategory = tabs.some((tab) => tab.slug === activeCategory)
    ? activeCategory
    : null;
  const activeTab: HeroTab =
    tabs.find((tab) => tab.slug === effectiveCategory) ?? tabs[0]!;

  const orderedCards = useMemo(() => {
    if (shuffledIds === null) return cards;
    const order = new Map(shuffledIds.map((id, index) => [id, index]));
    return [...cards].sort(
      (left, right) =>
        (order.get(left.id) ?? Number.MAX_SAFE_INTEGER) -
        (order.get(right.id) ?? Number.MAX_SAFE_INTEGER),
    );
  }, [cards, shuffledIds]);

  const filteredCards = useMemo(
    () =>
      effectiveCategory === null
        ? orderedCards
        : orderedCards.filter((card) => card.category.slug === effectiveCategory),
    [effectiveCategory, orderedCards],
  );

  const count = filteredCards.length;
  const preferredVisualIndex = filteredCards.findIndex((card) =>
    /pulseui|slate horizon/i.test(card.title),
  );
  const visualFirstIndex = filteredCards.findIndex((card) => card.cover !== null);
  const initialIndex = productsStatus === "success"
    ? preferredVisualIndex >= 0
      ? preferredVisualIndex
      : visualFirstIndex > 0
        ? visualFirstIndex
        : 0
    : 0;
  const safeIndex = count === 0
    ? 0
    : Math.min(selectedIndex ?? initialIndex, count - 1);
  const activeCard = count === 0 ? undefined : filteredCards[safeIndex];
  const note = catalogNoteFor(cards, productsStatus);

  // Pointer tilt (desktop mouse only) and drag translation.
  const tiltXValue = useMotionValue(0);
  const tiltYValue = useMotionValue(0);
  const rotateX = useSpring(tiltXValue, { stiffness: 150, damping: 20, mass: 0.6 });
  const rotateY = useSpring(tiltYValue, { stiffness: 150, damping: 20, mass: 0.6 });
  const dragXValue = useMotionValue(0);
  const dragX = useSpring(dragXValue, { stiffness: 280, damping: 28, mass: 0.5 });
  const replayAnimation = useAnimationControls();

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const lastTapRef = useRef(0);

  useEffect(() => {
    if (!reduceMotion) return;
    tiltXValue.set(0);
    tiltYValue.set(0);
    dragXValue.set(0);
  }, [reduceMotion, tiltXValue, tiltYValue, dragXValue]);

  useEffect(() => {
    function replayShowcase() {
      tiltXValue.set(0);
      tiltYValue.set(0);
      dragXValue.set(0);
      setActiveCategory(null);
      const nextOrder = orderedCards.map((card) => card.id);
      for (let index = nextOrder.length - 1; index > 0; index -= 1) {
        const swapIndex = Math.floor(Math.random() * (index + 1));
        const current = nextOrder[index];
        const swap = nextOrder[swapIndex];
        if (current !== undefined && swap !== undefined) {
          nextOrder[index] = swap;
          nextOrder[swapIndex] = current;
        }
      }
      if (
        nextOrder.length > 1 &&
        nextOrder.every((id, index) => id === orderedCards[index]?.id)
      ) {
        const first = nextOrder[0];
        const second = nextOrder[1];
        if (first !== undefined && second !== undefined) {
          nextOrder[0] = second;
          nextOrder[1] = first;
        }
      }
      setShuffledIds(nextOrder);
      setSelectedIndex(0);

      if (!reduceMotion) {
        void replayAnimation.start({
          y: [0, 14, -5, 0],
          transition: { duration: 0.52, ease: motionEasings.standard },
        });
      }
    }

    window.addEventListener(HOME_REPLAY_EVENT, replayShowcase);
    return () => window.removeEventListener(HOME_REPLAY_EVENT, replayShowcase);
  }, [
    orderedCards,
    dragXValue,
    reduceMotion,
    replayAnimation,
    tiltXValue,
    tiltYValue,
  ]);

  function resetTilt() {
    tiltXValue.set(0);
    tiltYValue.set(0);
    dragXValue.set(0);
  }

  function selectCategory(slug: string | null) {
    setActiveCategory(slug);
    setSelectedIndex(0);
    resetTilt();
  }

  function goTo(index: number) {
    if (count === 0) return;
    const wrapped = ((index % count) + count) % count;
    setSelectedIndex(wrapped);
  }

  function cycle(delta: number) {
    goTo(safeIndex + delta);
  }

  function resetShowcase() {
    resetTilt();
    setActiveCategory(null);
    setSelectedIndex(null);
    setShuffledIds(null);
  }

  function handleTabKeyDown(
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = tabs.length - 1;
    if (nextIndex === null) return;

    event.preventDefault();
    const nextTab = tabs[nextIndex];
    if (!nextTab) return;
    selectCategory(nextTab.slug);
    document.getElementById(heroTabId(nextTab.slug))?.focus();
  }

  function handleSceneKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      cycle(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      cycle(1);
    } else if (event.key === "Home") {
      event.preventDefault();
      goTo(0);
    } else if (event.key === "End") {
      event.preventDefault();
      goTo(count - 1);
    } else if (event.key === "Escape") {
      event.preventDefault();
      resetShowcase();
    }
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    suppressClickRef.current = false;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    };
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (drag !== null && drag.pointerId === event.pointerId) {
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;

      if (
        !drag.moved &&
        Math.abs(dx) > DRAG_START_PX &&
        Math.abs(dx) > Math.abs(dy)
      ) {
        drag.moved = true;
        suppressClickRef.current = true;
        setDragging(true);
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Pointer capture can fail if the pointer was already released.
        }
      }

      if (drag.moved) {
        if (!reduceMotion) {
          dragXValue.set(clamp(dx * 0.3, -28, 28));
        }
        return;
      }
    }

    if (reduceMotion || event.pointerType !== "mouse" || dragging) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    tiltYValue.set(clamp(x * 16, -8, 8));
    tiltXValue.set(clamp(y * -16, -8, 8));
    event.currentTarget.style.setProperty("--pointer-x", `${(x + 0.5) * 100}%`);
    event.currentTarget.style.setProperty("--pointer-y", `${(y + 0.5) * 100}%`);
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (drag === null || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    const moved = drag.moved;
    dragRef.current = null;
    setDragging(false);
    dragXValue.set(0);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (moved) {
      if (Math.abs(dx) > DRAG_CYCLE_PX && Math.abs(dx) > Math.abs(dy)) {
        cycle(dx < 0 ? 1 : -1);
      }
      return;
    }

    if (event.pointerType !== "mouse") {
      const now = event.timeStamp;
      if (now - lastTapRef.current < DOUBLE_TAP_MS) {
        lastTapRef.current = 0;
        resetTilt();
      } else {
        lastTapRef.current = now;
      }
    }
  }

  function handlePointerCancel(event: ReactPointerEvent<HTMLDivElement>) {
    dragRef.current = null;
    setDragging(false);
    dragXValue.set(0);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function handlePointerLeave(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragRef.current?.moved === true) return;
    if (event.pointerType === "mouse") resetTilt();
  }

  function handleClickCapture(event: ReactMouseEvent<HTMLDivElement>) {
    if (!suppressClickRef.current) return;
    suppressClickRef.current = false;
    event.preventDefault();
    event.stopPropagation();
  }

  const announcement =
    activeCard === undefined
      ? "No featured products to show."
      : `Showing ${safeIndex + 1} of ${count}: ${activeCard.title}, ${activeCard.category.name}, ${formatMoney(activeCard.priceMinor, activeCard.currency)}${activeCard.isPreview ? " (preview card)" : ""}.`;

  const viewLabel = activeCard?.isPreview
    ? `Browse ${activeCard.category.name}`
    : "View product";

  return (
    <motion.div
      className="pm-showcase"
      data-motion-paused={motionPaused ? "true" : undefined}
      animate={replayAnimation}
    >
      <h2 id="hero-showcase-heading" className="sr-only">
        Featured products
      </h2>

      <div
        role="tablist"
        aria-label="Filter featured products by category"
        className="pm-showcase-tabs"
      >
        {tabs.map((tab, index) => {
          const selected = tab.slug === effectiveCategory;
          return (
            <button
              key={tab.slug ?? "all"}
              id={heroTabId(tab.slug)}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="hero-showcase-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => selectCategory(tab.slug)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className="pm-showcase-tab"
            >
              {selected && <motion.span layoutId="hero-category-pill" className="pm-showcase-tab-active" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <span className="relative z-10">{tab.label}</span>
              <span className="pm-showcase-tab-count relative z-10" aria-hidden="true">
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      <p className="pm-showcase-note" data-tone={note.tone} role="status">
        {note.text}
      </p>

      <div
        id="hero-showcase-panel"
        role="tabpanel"
        aria-labelledby={heroTabId(activeTab.slug)}
        aria-busy={productsStatus === "loading" ? "true" : undefined}
        className="pm-showcase-panel"
      >
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {announcement}
        </p>

        <div
          className={cn("pm-showcase-scene", dragging && "is-dragging")}
          role="region"
          aria-roledescription="carousel"
          aria-label="Featured product showcase. Click a card to bring it forward, drag horizontally to cycle through products, or use the previous and next buttons. Double-click or double-tap to reset the view."
          tabIndex={0}
          onKeyDown={handleSceneKeyDown}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onPointerLeave={handlePointerLeave}
          onDoubleClick={resetTilt}
          onClickCapture={handleClickCapture}
        >
          <motion.div
            className="pm-showcase-tilt"
            style={{ rotateX, rotateY, x: dragX }}
          >
            <div className="pm-showcase-float">
              <div className="pm-showcase-deck">
                {filteredCards.map((card, index) => {
                  const offset = deckOffset(index, safeIndex, count);
                  const absOffset = Math.abs(offset);
                  const hidden = absOffset > MAX_VISIBLE_OFFSET;
                  const isActive = index === safeIndex;
                  const cardStyle: ShowcaseCardStyle = {
                    "--pm-card-offset": offset,
                    "--pm-card-abs": absOffset,
                    "--pm-card-index": index,
                    zIndex: 20 - absOffset,
                  };

                  return (
                    <div
                      key={card.id}
                      className={cn(
                        "pm-showcase-card",
                        isActive && "is-active",
                      )}
                      data-hidden={hidden ? "true" : undefined}
                      style={cardStyle}
                    >
                      <div className="pm-showcase-card-inner" aria-hidden="true">
                        <div className="pm-showcase-media">
                          {card.cover !== null ? (
                            <PreviewImage
                              media={card.cover}
                              alt=""
                              fit="cover"
                              eager={isActive && index < 3}
                            />
                          ) : (
                            <HeroPreviewArt variant={card.art} />
                          )}
                          <span
                            className={cn(
                              "pm-showcase-category translate-z-[20px]",
                              card.isPreview && "is-preview",
                            )}
                          >
                            {card.category.name}
                          </span>
                          {card.isPreview && (
                            <span className="pm-showcase-preview">Preview</span>
                          )}
                        </div>
                        <div className="pm-showcase-copy">
                          <span className="pm-showcase-title">{card.title}</span>
                          <span className="pm-showcase-meta">
                            <span className="pm-showcase-seller">
                              {card.sellerName}
                            </span>
                            <span className="pm-showcase-price translate-z-[20px]">
                              {formatMoney(card.priceMinor, card.currency)}
                            </span>
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="pm-showcase-card-hit"
                        aria-label={`${card.title}, ${card.category.name}, ${formatMoney(card.priceMinor, card.currency)}${card.isPreview ? ", preview card" : ""}. ${isActive ? "Selected" : "Show in showcase"}.`}
                        aria-pressed={isActive}
                        tabIndex={isActive && !hidden ? 0 : -1}
                        onClick={() => goTo(index)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </div>

        <div className="pm-showcase-footer">
          <div className="pm-showcase-controls">
            <button
              type="button"
              className="pm-showcase-control"
              aria-label="Show previous product"
              onClick={() => cycle(-1)}
              disabled={count < 2}
            >
              <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              className="pm-showcase-control"
              aria-label="Show next product"
              onClick={() => cycle(1)}
              disabled={count < 2}
            >
              <ChevronRight aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              className="pm-showcase-control"
              aria-label="Reset showcase view"
              onClick={resetShowcase}
            >
              <RotateCcw aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              className="pm-showcase-control pm-showcase-motion-toggle"
              aria-label={
                motionPaused ? "Resume ambient motion" : "Pause ambient motion"
              }
              aria-pressed={motionPaused}
              onClick={() => setMotionPaused((paused) => !paused)}
            >
              {motionPaused ? (
                <Play aria-hidden="true" className="size-4" strokeWidth={1.75} />
              ) : (
                <Pause aria-hidden="true" className="size-4" strokeWidth={1.75} />
              )}
            </button>
          </div>

          <p className="pm-showcase-counter" aria-hidden="true">
            <span>{String(safeIndex + 1).padStart(2, "0")}</span>
            <span className="pm-showcase-counter-sep">/</span>
            <span>{String(count).padStart(2, "0")}</span>
          </p>

          {activeCard !== undefined && (
            <Link
              href={activeCard.href}
              className="pm-showcase-view-link"
              aria-label={`${viewLabel}: ${activeCard.title}`}
            >
              {viewLabel}
              <ArrowUpRight aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </Link>
          )}
        </div>
      </div>
    </motion.div>
  );
}
