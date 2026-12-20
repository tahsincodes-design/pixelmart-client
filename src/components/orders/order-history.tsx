"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, ReceiptText } from "lucide-react";
import { CatalogPagination } from "@/components/catalog/catalog-pagination";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorPanel } from "@/components/feedback/error-panel";
import { ProductDownloadButton } from "@/components/orders/product-download-button";
import { Button } from "@/components/ui/button";
import {
  describeApiError,
  type ApiErrorInfo,
} from "@/features/catalog/error-message";
import { getOrderStatusPresentation } from "@/features/orders/order-presentation";
import { ApiError, getOrders, type PaginationMeta } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import type { OrderView } from "@/types/order";

const PAGE_SIZE = 10;
const ALLOWED_STATUSES = ["pending", "paid", "failed", "expired"] as const;
type OrderFilter = (typeof ALLOWED_STATUSES)[number] | "all";

type HistoryResult =
  | {
      key: string;
      status: "success";
      orders: OrderView[];
      meta: PaginationMeta;
    }
  | { key: string; status: "error"; error: ApiErrorInfo };

function readPage(value: string | null): number {
  if (value === null || !/^\d+$/.test(value)) return 1;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1;
}

function readFilter(value: string | null): OrderFilter {
  return ALLOWED_STATUSES.find((status) => status === value) ?? "all";
}

function ordersHref(page: number, status: OrderFilter): string {
  const params = new URLSearchParams();
  if (page > 1) params.set("page", String(page));
  if (status !== "all") params.set("status", status);
  const query = params.toString();
  return query === "" ? "/orders" : `/orders?${query}`;
}

const statusClass = {
  success: "border-success-border bg-success-bg text-success",
  warning: "border-warning-border bg-warning-bg text-warning",
  danger: "border-danger-border bg-danger-bg text-danger",
  neutral: "border-default bg-raised text-secondary",
} as const;

function OrderStatusBadge({ order }: { order: OrderView }) {
  const presentation = getOrderStatusPresentation(order);
  return (
    <span
      className={`inline-flex min-h-7 items-center border px-2.5 text-meta font-medium ${statusClass[presentation.tone]}`}
    >
      {presentation.label}
    </span>
  );
}

function OrderEntry({ order }: { order: OrderView }) {
  const names = order.items.map((item) => item.title);
  const summary = names.slice(0, 2).join(", ");
  const remainder = names.length - 2;

  return (
    <li className="grid gap-5 border-b border-default py-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-8">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link
            href={`/orders/${encodeURIComponent(order.orderId)}`}
            className="font-heading text-h4 font-semibold tracking-[-0.015em] text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus-ring"
          >
            {order.orderNumber}
          </Link>
          <OrderStatusBadge order={order} />
        </div>
        <p className="mt-2 text-body-sm text-secondary">
          {formatDate(order.createdAt)}
        </p>
        <p className="mt-3 break-words text-body-sm text-foreground">
          {summary}
          {remainder > 0 && (
            <span className="text-secondary">
              {" "}
              and {remainder} {remainder === 1 ? "more item" : "more items"}
            </span>
          )}
        </p>
        <ul className="mt-3 grid gap-2">
          {order.items.map((item, index) => (
            <li
              key={`${item.productId}-${index}`}
              className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="min-w-0 break-words text-body-sm text-secondary">
                {item.title}
              </span>
              <ProductDownloadButton
                productId={item.productId}
                title={item.title}
                available={item.downloadAvailable}
              />
            </li>
          ))}
        </ul>
      </div>
      <div className="flex items-center justify-between gap-5 sm:flex-col sm:items-end">
        <p className="font-heading text-price font-semibold tabular-nums text-foreground">
          {formatMoney(order.totalMinor, order.currency)}
        </p>
        <Link
          href={`/orders/${encodeURIComponent(order.orderId)}`}
          className="inline-flex min-h-11 items-center gap-2 text-label text-link underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
        >
          View order <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </li>
  );
}

export function OrderHistory() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const page = useMemo(
    () => readPage(new URLSearchParams(queryString).get("page")),
    [queryString],
  );
  const status = useMemo(
    () => readFilter(new URLSearchParams(queryString).get("status")),
    [queryString],
  );
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState<HistoryResult | null>(null);
  const requestKey = `${page}:${status}:${reload}`;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const query = {
      page,
      limit: PAGE_SIZE,
      ...(status === "all" ? {} : { status }),
    };

    getOrders(query, { signal: controller.signal })
      .then(({ data, meta }) => {
        if (active) {
          setResult({ key: requestKey, status: "success", orders: data, meta });
        }
      })
      .catch((error: unknown) => {
        if (
          !active ||
          (error instanceof ApiError && error.code === "REQUEST_ABORTED")
        ) {
          return;
        }
        setResult({
          key: requestKey,
          status: "error",
          error: describeApiError(
            error,
            "We couldn’t load your orders. Try again.",
          ),
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [page, reload, requestKey, status]);

  const current = result?.key === requestKey ? result : null;
  const isLoading = current === null;

  function changeFilter(value: string) {
    const nextStatus = readFilter(value);
    router.push(ordersHref(1, nextStatus), { scroll: false });
  }

  return (
    <main id="main-content" className="container-page py-10 sm:py-14 lg:py-16">
      <div className="max-w-5xl">
        <Link
          href="/products"
          className="inline-flex min-h-11 items-center gap-2 text-label text-secondary underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to products
        </Link>
        <div className="mt-8 flex flex-col justify-between gap-5 border-b border-default pb-6 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-heading text-h1 font-bold tracking-[-0.035em] text-foreground">
              Your orders
            </h1>
            <p className="mt-3 max-w-measure-deck text-body text-secondary">
              Review payments and product details from your purchases.
            </p>
          </div>
          <label className="flex flex-col gap-1.5 text-label text-secondary">
            Show
            <select
              value={status}
              onChange={(event) => changeFilter(event.target.value)}
              className="h-11 min-w-44 rounded-sm border border-strong bg-surface px-3 text-body-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              <option value="all">All orders</option>
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="failed">Failed</option>
              <option value="expired">Expired</option>
            </select>
          </label>
        </div>

        {isLoading ? (
          <OrderHistoryLoading />
        ) : current.status === "error" ? (
          <ErrorPanel
            title="Orders could not be loaded"
            error={current.error}
            onRetry={() => setReload((value) => value + 1)}
            className="mt-8"
          />
        ) : current.orders.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            heading={status === "all" ? "No orders yet" : "No matching orders"}
            body={
              status === "all"
                ? "Your purchases will appear here after you place an order."
                : "Try another status filter to see more of your order history."
            }
            className="mt-8"
            actions={
              <Button
                asChild
                className="h-11 rounded-sm bg-action-primary px-4 text-button text-action-foreground hover:bg-action-primary-hover"
              >
                <Link href="/products">Browse products</Link>
              </Button>
            }
          />
        ) : (
          <>
            <p className="mt-6 text-body-sm text-secondary tabular-nums">
              {current.meta.total === 1
                ? "1 order"
                : `${current.meta.total} orders`}
            </p>
            <ul id="orders-results" className="mt-2 border-t border-default">
              {current.orders.map((order) => (
                <OrderEntry key={order.orderId} order={order} />
              ))}
            </ul>
            <CatalogPagination
              meta={current.meta}
              currentPage={page}
              buildHref={(nextPage) => ordersHref(nextPage, status)}
              onNavigate={() =>
                document.getElementById("orders-results")?.scrollIntoView()
              }
            />
          </>
        )}
      </div>
    </main>
  );
}

export function OrderHistoryLoading() {
  return (
    <div role="status" aria-busy="true" className="mt-8">
      <span className="sr-only">Loading your orders…</span>
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="flex flex-col gap-4 border-b border-default py-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-3">
            <div className="pm-skeleton h-6 w-52 rounded-sm bg-raised" />
            <div className="pm-skeleton h-4 w-36 rounded-sm bg-raised" />
            <div className="pm-skeleton h-4 w-64 max-w-full rounded-sm bg-raised" />
          </div>
          <div className="pm-skeleton h-5 w-28 rounded-sm bg-raised" />
        </div>
      ))}
    </div>
  );
}
