"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, PackageCheck, ReceiptText } from "lucide-react";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorPanel } from "@/components/feedback/error-panel";
import { ProductDownloadButton } from "@/components/orders/product-download-button";
import { Button } from "@/components/ui/button";
import {
  describeApiError,
  type ApiErrorInfo,
} from "@/features/catalog/error-message";
import { getOrderStatusPresentation } from "@/features/orders/order-presentation";
import { ApiError, getOrder } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import type { OrderView } from "@/types/order";

type DetailResult =
  | { status: "success"; order: OrderView }
  | { status: "error"; error: ApiErrorInfo };

const statusClass = {
  success: "border-success-border bg-success-bg text-success",
  warning: "border-warning-border bg-warning-bg text-warning",
  danger: "border-danger-border bg-danger-bg text-danger",
  neutral: "border-default bg-raised text-secondary",
} as const;

function OrderLoading() {
  return (
    <div role="status" aria-busy="true" className="mt-10">
      <span className="sr-only">Loading order details…</span>
      <div className="pm-skeleton h-10 w-64 rounded-sm bg-raised" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="pm-skeleton h-72 rounded-sm bg-raised" />
        <div className="pm-skeleton h-56 rounded-sm bg-raised" />
      </div>
    </div>
  );
}

function OrderContents({ order }: { order: OrderView }) {
  const presentation = getOrderStatusPresentation(order);
  const hasCompletedPurchase = presentation.complete;

  return (
    <>
      <div className="mt-8 flex flex-col justify-between gap-5 border-b border-default pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-body-sm text-secondary">
            Order placed {formatDate(order.createdAt)}
          </p>
          <h1 className="mt-2 break-words font-heading text-h1 font-bold tracking-[-0.035em] text-foreground">
            {order.orderNumber}
          </h1>
        </div>
        <span
          className={`inline-flex min-h-8 w-fit items-center border px-3 text-label font-medium ${statusClass[presentation.tone]}`}
        >
          {presentation.label}
        </span>
      </div>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section aria-labelledby="order-items-heading">
          <h2
            id="order-items-heading"
            className="font-heading text-h3 font-semibold tracking-[-0.02em] text-foreground"
          >
            Products in this order
          </h2>
          <ul className="mt-4 border-t border-default">
            {order.items.map((item, index) => (
              <li
                key={`${item.productId}-${index}`}
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 border-b border-default py-5 sm:gap-8"
              >
                <div className="min-w-0">
                  <h3 className="break-words font-heading text-label font-semibold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-body-sm text-secondary">
                    Quantity {item.quantity}
                  </p>
                  <p className="mt-1 text-meta text-secondary">
                    {formatMoney(item.unitPriceMinor, item.currency)} each
                  </p>
                  <div className="mt-3">
                    <ProductDownloadButton
                      productId={item.productId}
                      title={item.title}
                      available={item.downloadAvailable}
                    />
                  </div>
                </div>
                <p className="whitespace-nowrap pt-0.5 text-right text-label font-medium tabular-nums text-foreground">
                  {formatMoney(item.lineTotalMinor, item.currency)}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <aside className="rounded-sm border border-default bg-surface p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <ReceiptText
              aria-hidden="true"
              className="size-5 text-secondary"
              strokeWidth={1.75}
            />
            <h2 className="font-heading text-h4 font-semibold text-foreground">
              Payment details
            </h2>
          </div>
          <dl className="mt-5 space-y-4 text-body-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-secondary">Payment status</dt>
              <dd className="text-right font-medium text-foreground">
                {presentation.label}
              </dd>
            </div>
            {order.paidAt !== null && (
              <div className="flex justify-between gap-4">
                <dt className="text-secondary">Paid on</dt>
                <dd className="text-right text-foreground">
                  {formatDate(order.paidAt)}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-4 border-t border-subtle pt-4">
              <dt className="text-secondary">Subtotal</dt>
              <dd className="text-right tabular-nums text-foreground">
                {formatMoney(order.subtotalMinor, order.currency)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-default pt-4">
              <dt className="font-medium text-foreground">Total</dt>
              <dd className="font-heading text-price font-semibold tabular-nums text-foreground">
                {formatMoney(order.totalMinor, order.currency)}
              </dd>
            </div>
          </dl>
          {hasCompletedPurchase ? (
            <p className="mt-5 flex items-start gap-2 border-t border-subtle pt-4 text-body-sm text-success">
              <PackageCheck
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              Payment and product fulfillment are confirmed.
            </p>
          ) : order.status === "paid" && order.paymentStatus === "paid" ? (
            <p className="mt-5 border-t border-subtle pt-4 text-body-sm text-warning">
              Payment is confirmed. Product fulfillment is still being verified.
            </p>
          ) : (
            <p className="mt-5 border-t border-subtle pt-4 text-body-sm text-secondary">
              Product access is shown only after payment and fulfillment are confirmed.
            </p>
          )}
        </aside>
      </div>
    </>
  );
}

export function OrderDetail({ orderId }: { orderId: string }) {
  const [result, setResult] = useState<DetailResult | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    getOrder(orderId, { signal: controller.signal })
      .then((order) => {
        if (active) setResult({ status: "success", order });
      })
      .catch((error: unknown) => {
        if (
          !active ||
          (error instanceof ApiError && error.code === "REQUEST_ABORTED")
        ) {
          return;
        }
        setResult({
          status: "error",
          error: describeApiError(
            error,
            "We couldn’t load this order. Try again.",
          ),
        });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [orderId, reload]);

  return (
    <main id="main-content" className="container-page py-10 sm:py-14 lg:py-16">
      <div className="max-w-5xl">
        <Link
          href="/orders"
          className="inline-flex min-h-11 items-center gap-2 text-label text-secondary underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to orders
        </Link>
        {result === null ? (
          <OrderLoading />
        ) : result.status === "error" ? (
          <div className="mt-8 space-y-6">
            <ErrorPanel
              title="Order details could not be loaded"
              error={result.error}
              onRetry={() => {
                setResult(null);
                setReload((value) => value + 1);
              }}
            />
            <EmptyState
              icon={ReceiptText}
              heading="Return to your order history"
              body="You can try opening this order again from your list."
              actions={
                <Button asChild variant="outline">
                  <Link href="/orders">View order history</Link>
                </Button>
              }
            />
          </div>
        ) : (
          <OrderContents order={result.order} />
        )}
      </div>
    </main>
  );
}
