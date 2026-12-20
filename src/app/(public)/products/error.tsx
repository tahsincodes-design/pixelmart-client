"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

type ProductsErrorProps = {
  error: unknown;
  retry: () => void;
};

export default function ProductsError({ error, retry }: ProductsErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main-content" className="container-page py-8 lg:py-10">
      <div className="max-w-measure">
        <div
          role="alert"
          className="rounded-sm border border-danger-border bg-danger-bg p-5 text-danger sm:p-6"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0"
              strokeWidth={1.75}
            />
            <div className="min-w-0">
              <h1 className="font-heading text-h2 font-bold text-danger">
                Something went wrong on our side
              </h1>
              <p className="mt-2 text-body-sm text-danger">
                Try again. If it keeps happening, return to the catalog and
                browse products.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => retry()}
                className="mt-4 h-11 rounded-sm border-danger-border bg-surface px-4 text-button text-foreground hover:bg-raised"
              >
                <RotateCw aria-hidden="true" className="size-3.5" />
                Try again
              </Button>
            </div>
          </div>
        </div>

        <p className="mt-5 text-body-sm text-secondary">
          <Link
            href="/products"
            className="rounded-sm text-link underline underline-offset-4 hover:text-link-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
          >
            Browse products
          </Link>
        </p>
      </div>
    </main>
  );
}
