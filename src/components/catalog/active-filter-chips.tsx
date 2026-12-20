"use client";

import { X } from "lucide-react";

export interface ActiveFilterChip {
  key: string;
  label: string;
  onRemove: () => void;
}

type ActiveFilterChipsProps = {
  chips: ActiveFilterChip[];
  onClearAll: () => void;
};

/** Removable active-filter chips shown above the results on every breakpoint. */
export function ActiveFilterChips({
  chips,
  onClearAll,
}: ActiveFilterChipsProps) {
  if (chips.length === 0) return null;

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <ul
        aria-label="Active filters"
        className="flex min-w-0 flex-wrap items-center gap-2"
      >
        {chips.map((chip) => (
          <li key={chip.key} className="min-w-0 max-w-full">
            <span className="inline-flex min-h-9 max-w-full items-center gap-1 rounded-xs border border-default bg-raised pl-3 pr-1 text-body-sm text-foreground">
              <span
                className="truncate"
                title={chip.label}
              >
                {chip.label}
              </span>
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={`Remove filter: ${chip.label}`}
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-xs text-secondary transition-colors duration-(--pm-motion-fast) ease-standard hover:bg-inset hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
              >
                <X aria-hidden="true" className="size-3.5" strokeWidth={2} />
              </button>
            </span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onClearAll}
        className="inline-flex min-h-9 items-center rounded-sm px-2 text-body-sm font-medium text-link underline-offset-4 transition-colors duration-(--pm-motion-fast) ease-standard hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
      >
        Clear all
      </button>
    </div>
  );
}
