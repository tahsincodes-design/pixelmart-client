"use client";

import { AlertTriangle, LoaderCircle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ApiErrorInfo } from "@/features/catalog/error-message";

type ErrorPanelProps = {
  title: string;
  error: ApiErrorInfo;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
};

/** Inline/section error for failed catalog reads: safe copy + explicit Retry. */
export function ErrorPanel({
  title,
  error,
  onRetry,
  retrying = false,
  className = "",
}: ErrorPanelProps) {
  return (
    <div
      role="alert"
      className={`rounded-sm border border-danger-border bg-danger-bg p-5 text-danger sm:p-6 ${className}`.trim()}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0"
          strokeWidth={1.75}
        />
        <div className="min-w-0">
          <h2 className="font-heading text-h4 font-semibold tracking-[-0.015em] text-danger">
            {title}
          </h2>
          <p className="mt-1.5 text-body-sm text-danger">{error.message}</p>
          {error.reference !== null && (
            <p className="mt-2 text-meta text-danger">
              Reference: <span className="tabular-nums">{error.reference}</span>
            </p>
          )}
          {onRetry !== undefined && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={retrying}
              onClick={onRetry}
              className="mt-4 h-11 rounded-sm border-danger-border bg-surface px-4 text-button text-foreground hover:bg-raised sm:h-9"
            >
              {retrying ? (
                <>
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin motion-reduce:animate-none"
                  />
                  Trying again…
                </>
              ) : (
                <>
                  <RotateCw aria-hidden="true" className="size-3.5" />
                  Try again
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
