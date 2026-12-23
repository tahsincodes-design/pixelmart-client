import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type EmptyStateProps = {
  icon?: LucideIcon;
  heading: string;
  body: string;
  actions?: ReactNode;
  headingLevel?: "h2" | "h3";
  className?: string;
};

/** Catalog-style empty state: honest copy, optional 44px icon plate, at most two actions. */
export function EmptyState({
  icon: Icon,
  heading,
  body,
  actions,
  headingLevel = "h2",
  className = "",
}: EmptyStateProps) {
  const Heading = headingLevel;

  return (
    <div
      className={`rounded-xl border border-default bg-surface p-4 sm:p-5 ${className}`.trim()}
    >
      {Icon !== undefined && (
        <div className="mb-5 flex size-11 items-center justify-center rounded-sm bg-inset text-secondary">
          <Icon aria-hidden="true" className="size-6" strokeWidth={1.75} />
        </div>
      )}
      <Heading className="font-heading text-h4 font-semibold tracking-[-0.015em] text-foreground">
        {heading}
      </Heading>
      <p className="mt-2 max-w-measure-deck text-body-sm text-secondary">
        {body}
      </p>
      {actions !== undefined && (
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          {actions}
        </div>
      )}
    </div>
  );
}
