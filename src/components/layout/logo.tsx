import type { SVGProps } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

type LogoMarkVariant = "color" | "monochrome";
type LogoVariant = "horizontal" | "stacked" | "wordmark" | "icon";
type LogoTone = "color" | "monochrome";

type LogoMarkProps = Omit<SVGProps<SVGSVGElement>, "children"> & {
  variant?: LogoMarkVariant;
  /** Accessible name for icon-only usage. Omit when the mark is decorative. */
  label?: string;
};

/**
 * Pixel Grid mark: four 10×10 squares in a 32×32 viewBox.
 * Three upright neutrals and one Sunset Peach square rotated 45° around its
 * center at (21.5, 21.5).
 */
export function LogoMark({
  variant = "color",
  label,
  className,
  ...props
}: LogoMarkProps) {
  const isMonochrome = variant === "monochrome";
  const neutralFill = isMonochrome ? "currentColor" : "var(--foreground)";
  const accentFill = isMonochrome ? "currentColor" : "var(--accent-blush)";
  const isDecorative = label === undefined;

  return (
    <svg
      viewBox="0 0 32 32"
      preserveAspectRatio="xMidYMid meet"
      className={cn("size-8 shrink-0", className)}
      role={isDecorative ? undefined : "img"}
      aria-label={label}
      aria-hidden={isDecorative ? true : undefined}
      focusable="false"
      {...props}
    >
      <rect
        x="3.5"
        y="3.5"
        width="10"
        height="10"
        fill={neutralFill}
      />
      <rect
        x="16.5"
        y="3.5"
        width="10"
        height="10"
        fill={neutralFill}
      />
      <rect
        x="3.5"
        y="16.5"
        width="10"
        height="10"
        fill={neutralFill}
      />
      <rect
        x="16.5"
        y="16.5"
        width="10"
        height="10"
        fill={accentFill}
        transform="rotate(45 21.5 21.5)"
      />
    </svg>
  );
}

type LogoProps = {
  variant?: LogoVariant;
  tone?: LogoTone;
  /** Accessible name for the icon-only variant. Defaults to "PixelMart". */
  label?: string;
  className?: string;
  markClassName?: string;
  wordmarkClassName?: string;
};

const WORDMARK = "PixelMart";
const WORDMARK_BASE = "font-heading font-bold leading-none tracking-[-0.04em]";

export function Logo({
  variant = "horizontal",
  tone = "color",
  label,
  className,
  markClassName,
  wordmarkClassName,
}: LogoProps) {
  const isMonochrome = tone === "monochrome";
  const markVariant: LogoMarkVariant = isMonochrome ? "monochrome" : "color";
  const toneClass = isMonochrome ? undefined : "text-[var(--foreground)]";

  if (variant === "icon") {
    return (
      <LogoMark
        variant={markVariant}
        label={label ?? WORDMARK}
        className={cn("size-8", markClassName)}
      />
    );
  }

  if (variant === "wordmark") {
    return (
      <span
        className={cn(
          "inline-block text-xl",
          WORDMARK_BASE,
          toneClass,
          wordmarkClassName,
        )}
      >
        {WORDMARK}
      </span>
    );
  }

  if (variant === "stacked") {
    return (
      <span
        className={cn(
          "inline-flex flex-col items-center gap-4",
          toneClass,
          className,
        )}
      >
        <LogoMark
          variant={markVariant}
          className={cn("size-8", markClassName)}
        />
        <span className={cn(WORDMARK_BASE, "text-xl", wordmarkClassName)}>
          {WORDMARK}
        </span>
      </span>
    );
  }

  return (
    <span
      className={cn("inline-flex h-12 w-[104px] shrink-0 items-center justify-center overflow-hidden", toneClass, className)}
      role="img"
      aria-label={label ?? WORDMARK}
    >
      {/* Static first frame of the brand animation, trimmed to 312×86 (~11 KB
          vs ~633 KB for the 30-frame WebP). The header logo is on every page,
          so an animated asset here costs far more than it adds. The original
          animated artwork stays at /pixelmart-logo.webp. */}
      <Image
        src="/pixelmart-logo-mark.webp"
        alt=""
        width={312}
        height={86}
        unoptimized
        draggable={false}
        className={cn(
          "h-auto w-[104px] max-w-none shrink-0 select-none",
          markClassName,
        )}
      />
    </span>
  );
}
