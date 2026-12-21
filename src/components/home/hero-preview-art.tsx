import type { ReactNode } from "react";
import type { HeroArtVariant } from "@/components/home/hero-data";

const BLUE = "var(--pm-powder-blue)";
const PEACH = "var(--pm-sunset-peach)";
const LAVENDER = "var(--pm-soft-lavender-white)";
const CHARCOAL = "var(--pm-charcoal)";
const SILVER = "var(--pm-silver)";

function PixelGridArt() {
  const cells: ReactNode[] = [];
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      const isAccent = row === 2 && col === 3;
      cells.push(
        <rect
          key={`${row}-${col}`}
          x={66 + col * 56}
          y={58 + row * 52}
          width={26}
          height={26}
          fill={isAccent ? PEACH : BLUE}
          opacity={isAccent ? 1 : 0.9 - row * 0.16}
          transform={isAccent ? "rotate(45 225 187)" : undefined}
        />,
      );
    }
  }
  return (
    <>
      <rect width="400" height="260" fill={CHARCOAL} />
      <g stroke={LAVENDER} strokeOpacity="0.12" strokeWidth="1">
        <path d="M0 52H400M0 104H400M0 156H400M0 208H400" />
        <path d="M66 0V260M122 0V260M178 0V260M234 0V260M290 0V260M346 0V260" />
      </g>
      {cells}
      <rect x="318" y="58" width="18" height="18" fill={SILVER} opacity="0.85" />
    </>
  );
}

function WaveformArt() {
  const bars = [38, 78, 120, 56, 148, 96, 172, 64, 132, 84, 110, 46, 92, 140, 70, 104];
  return (
    <>
      <rect width="400" height="260" fill={BLUE} />
      <circle cx="322" cy="72" r="34" fill={PEACH} />
      <g fill={CHARCOAL}>
        {bars.map((height, index) => (
          <rect
            key={index}
            x={36 + index * 21}
            y={214 - height}
            width="11"
            height={height}
            rx="2"
          />
        ))}
      </g>
      <rect x="36" y="228" width="328" height="2" fill={CHARCOAL} opacity="0.35" />
    </>
  );
}

function LayoutArt() {
  return (
    <>
      <rect width="400" height="260" fill={LAVENDER} />
      <rect x="48" y="36" width="304" height="188" fill="#ffffff" stroke={CHARCOAL} strokeWidth="2" />
      <rect x="48" y="36" width="304" height="26" fill={CHARCOAL} />
      <circle cx="64" cy="49" r="4" fill={PEACH} />
      <rect x="76" y="46" width="44" height="6" fill={SILVER} />
      <rect x="64" y="78" width="76" height="130" fill={BLUE} />
      <rect x="76" y="92" width="44" height="8" fill={CHARCOAL} />
      <rect x="76" y="110" width="52" height="5" fill={CHARCOAL} opacity="0.5" />
      <rect x="76" y="124" width="36" height="5" fill={CHARCOAL} opacity="0.5" />
      <rect x="156" y="78" width="176" height="70" fill={PEACH} />
      <rect x="156" y="160" width="82" height="48" fill={CHARCOAL} />
      <rect x="250" y="160" width="82" height="48" fill={BLUE} />
      <circle cx="300" cy="108" r="20" fill={CHARCOAL} />
    </>
  );
}

function TypographyArt() {
  return (
    <>
      <rect width="400" height="260" fill={CHARCOAL} />
      <rect x="44" y="44" width="2" height="172" fill={PEACH} />
      <text
        x="66"
        y="186"
        fill={LAVENDER}
        fontFamily="var(--font-space-grotesk), sans-serif"
        fontSize="148"
        fontWeight="700"
        letterSpacing="-8"
      >
        Aa
      </text>
      <rect x="286" y="70" width="70" height="8" fill={BLUE} />
      <rect x="286" y="90" width="52" height="6" fill={SILVER} opacity="0.7" />
      <rect x="286" y="106" width="62" height="6" fill={SILVER} opacity="0.45" />
      <rect x="286" y="122" width="42" height="6" fill={SILVER} opacity="0.3" />
      <rect x="286" y="188" width="26" height="26" fill={PEACH} transform="rotate(45 299 201)" />
    </>
  );
}

function OrbitArt() {
  return (
    <>
      <rect width="400" height="260" fill={CHARCOAL} />
      <g fill="none" stroke={BLUE}>
        <circle cx="268" cy="130" r="132" strokeOpacity="0.18" />
        <circle cx="268" cy="130" r="96" strokeOpacity="0.32" />
        <circle cx="268" cy="130" r="60" strokeOpacity="0.55" />
        <circle cx="268" cy="130" r="28" strokeOpacity="0.9" />
      </g>
      <circle cx="268" cy="130" r="12" fill={PEACH} />
      <circle cx="172" cy="52" r="7" fill={LAVENDER} />
      <rect x="40" y="196" width="20" height="20" fill={BLUE} />
      <rect x="72" y="196" width="20" height="20" fill={BLUE} opacity="0.55" />
      <rect x="104" y="196" width="20" height="20" fill={PEACH} transform="rotate(45 114 206)" />
    </>
  );
}

function BlocksArt() {
  return (
    <>
      <rect width="400" height="260" fill={PEACH} />
      <rect x="36" y="36" width="112" height="88" fill={CHARCOAL} />
      <rect x="160" y="36" width="88" height="88" fill={LAVENDER} />
      <rect x="260" y="36" width="104" height="42" fill={CHARCOAL} />
      <rect x="260" y="90" width="104" height="34" fill={BLUE} />
      <rect x="36" y="136" width="74" height="88" fill={BLUE} />
      <rect x="122" y="136" width="150" height="88" fill={CHARCOAL} />
      <circle cx="304" cy="180" r="44" fill={LAVENDER} />
      <circle cx="304" cy="180" r="18" fill={CHARCOAL} />
      <rect x="58" y="58" width="68" height="6" fill={PEACH} />
      <rect x="58" y="74" width="46" height="6" fill={SILVER} opacity="0.65" />
    </>
  );
}

function PosterArt() {
  return (
    <>
      <rect width="400" height="260" fill={BLUE} />
      <rect x="52" y="34" width="296" height="192" fill={CHARCOAL} />
      <rect x="76" y="58" width="120" height="14" fill={LAVENDER} />
      <rect x="76" y="82" width="84" height="14" fill={LAVENDER} />
      <rect x="76" y="106" width="104" height="14" fill={PEACH} />
      <circle cx="276" cy="100" r="38" fill={PEACH} />
      <circle cx="276" cy="100" r="16" fill={BLUE} />
      <rect x="76" y="162" width="244" height="2" fill={SILVER} opacity="0.45" />
      <rect x="76" y="180" width="64" height="6" fill={SILVER} opacity="0.7" />
      <rect x="76" y="194" width="92" height="6" fill={SILVER} opacity="0.4" />
      <rect x="318" y="180" width="18" height="18" fill={PEACH} transform="rotate(45 327 189)" />
    </>
  );
}

function UiKitArt() {
  return (
    <>
      <rect width="400" height="260" fill={CHARCOAL} />
      <rect x="44" y="40" width="312" height="180" rx="4" fill="#202840" stroke={SILVER} strokeOpacity="0.4" />
      <rect x="44" y="40" width="312" height="26" rx="4" fill={SILVER} fillOpacity="0.14" />
      <circle cx="62" cy="53" r="4" fill={PEACH} />
      <circle cx="76" cy="53" r="4" fill={BLUE} />
      <circle cx="90" cy="53" r="4" fill={SILVER} opacity="0.5" />
      <rect x="60" y="82" width="74" height="122" rx="2" fill={BLUE} fillOpacity="0.16" />
      <rect x="72" y="96" width="44" height="7" fill={LAVENDER} />
      <rect x="72" y="114" width="50" height="5" fill={SILVER} opacity="0.4" />
      <rect x="72" y="128" width="36" height="5" fill={SILVER} opacity="0.4" />
      <rect x="150" y="82" width="96" height="58" rx="2" fill={BLUE} />
      <rect x="162" y="96" width="46" height="8" fill={CHARCOAL} />
      <rect x="162" y="112" width="62" height="5" fill={CHARCOAL} opacity="0.55" />
      <rect x="258" y="82" width="82" height="26" rx="2" fill={PEACH} />
      <rect x="274" y="92" width="50" height="6" fill={CHARCOAL} />
      <rect x="258" y="120" width="82" height="20" rx="2" fill={SILVER} fillOpacity="0.22" />
      <rect x="150" y="152" width="190" height="52" rx="2" fill={LAVENDER} fillOpacity="0.08" />
      <rect x="164" y="166" width="110" height="6" fill={SILVER} opacity="0.6" />
      <rect x="164" y="182" width="72" height="6" fill={SILVER} opacity="0.35" />
    </>
  );
}

const ART: Record<HeroArtVariant, () => ReactNode> = {
  "pixel-grid": PixelGridArt,
  waveform: WaveformArt,
  layout: LayoutArt,
  typography: TypographyArt,
  orbit: OrbitArt,
  blocks: BlocksArt,
  poster: PosterArt,
  "ui-kit": UiKitArt,
};

type HeroPreviewArtProps = {
  variant: HeroArtVariant;
};

/** Decorative, brand-palette preview art for cards without a live cover. */
export function HeroPreviewArt({ variant }: HeroPreviewArtProps) {
  const Art = ART[variant];
  return (
    <svg
      viewBox="0 0 400 260"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
      className="size-full select-none"
    >
      <Art />
    </svg>
  );
}
