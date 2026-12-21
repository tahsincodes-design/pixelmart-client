"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/errors";
import { getOrderStatus, reconcileOrderPayment } from "@/lib/api/orders";
import { getPaymentReturnState } from "@/lib/checkout/payment-status";
import type { OrderStatus } from "@/types/order";

type ReturnMode = "success" | "cancel";
type LoadState = "loading" | "ready" | "error" | "missing-order";

const POLL_INTERVAL_MS = 2_500;
const MAX_POLLS = 24;

function failureMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 401) {
    return "Sign in to check the payment status for this order.";
  }
  if (error instanceof ApiError && error.status === 404) {
    return "This order isn’t available for the signed-in account.";
  }
  if (error instanceof ApiError && error.status === 409) {
    return error.message;
  }
  if (error instanceof ApiError && error.status === 503) {
    return "Stripe verification is temporarily unavailable. Try again shortly.";
  }
  return "We couldn’t retrieve the latest order status. Try again shortly.";
}

export function CheckoutReturnStatus({
  mode,
  orderId,
  sessionId = null,
}: {
  mode: ReturnMode;
  orderId: string | null;
  sessionId?: string | null;
}) {
  const [order, setOrder] = useState<OrderStatus | null>(null);
  const [requestState, setRequestState] = useState<
    Exclude<LoadState, "missing-order">
  >("loading");
  const [message, setMessage] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const loadState: LoadState =
    orderId === null ? "missing-order" : requestState;

  useEffect(() => {
    const currentOrderId = orderId;
    if (currentOrderId === null) return;

    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let polls = 0;

    async function refresh(targetOrderId: string, reconcile: boolean) {
      try {
        // On the success return, ask the server to verify the stored Stripe
        // Checkout Session directly instead of waiting for webhook delivery.
        // Later polls only read the local order status.
        const latest = reconcile
          ? await reconcileOrderPayment(targetOrderId, sessionId)
          : await getOrderStatus(targetOrderId);
        if (!active) return;
        setOrder(latest);
        setRequestState("ready");
        setMessage(null);
        if (
          getPaymentReturnState(latest) === "pending" &&
          polls < MAX_POLLS
        ) {
          polls += 1;
          timer = setTimeout(
            () => void refresh(targetOrderId, false),
            POLL_INTERVAL_MS,
          );
        }

      } catch (error) {
        if (!active) return;
        setMessage(failureMessage(error));
        setRequestState("error");
      }
    }

    void refresh(currentOrderId, mode === "success");
    return () => {
      active = false;
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [mode, orderId, retry, sessionId]);

  const state = getPaymentReturnState(order);
  const heading =
    state === "success"
      ? "Payment confirmed"
      : state === "failed"
        ? "Payment failed"
        : state === "expired"
          ? "Checkout expired"
          : mode === "cancel"
            ? "Checkout wasn’t completed"
            : "Payment confirmation is pending";
  const description =
    state === "success"
      ? "Your payment and product access are confirmed."
      : state === "failed"
        ? "Stripe reported that this payment didn’t complete. No product access was granted."
        : state === "expired"
          ? "This checkout session expired before payment was confirmed. No product access was granted."
          : loadState === "error"
            ? message
            : loadState === "missing-order"
              ? "No order reference was provided. This page cannot confirm payment or grant product access."
              : mode === "cancel"
                ? "Stripe has not confirmed a completed payment. Your order status is shown here when available."
                : "We’re checking your order with PixelMart. Product access appears only after payment and fulfillment are verified.";
  const borderColor =
    state === "success"
      ? "border-action-primary"
      : state === "failed" || state === "expired"
        ? "border-warning-border"
        : "border-strong";

  return (
    <main id="main-content" className="container-page py-14 lg:py-20">
      <section
        aria-live="polite"
        className={`max-w-measure border-l-2 ${borderColor} pl-5 sm:pl-7`}
      >
        <h1 className="font-heading text-h1 font-bold tracking-[-0.035em] text-foreground">
          {heading}
        </h1>
        <p className="mt-4 text-body text-secondary">
          {loadState === "loading" ? "Checking your order…" : description}
        </p>
        {order !== null && (
          <p className="mt-3 text-body-sm text-secondary">
            Order {order.orderNumber}
          </p>
        )}
        {loadState === "error" && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setRetry((value) => value + 1)}
            className="mt-6 h-11 rounded-sm border-strong bg-surface px-4 text-button text-foreground hover:bg-raised"
          >
            Check again
          </Button>
        )}
        {state === "success" && order !== null && (
          <Button
            asChild
            variant="outline"
            className="mt-7 h-11 rounded-sm border-strong bg-raised px-4 text-button text-foreground hover:bg-inset"
          >
            <Link href={`/orders/${encodeURIComponent(order.orderId)}`}>
              View order details
            </Link>
          </Button>
        )}
        <Button
          asChild
          className="mt-7 h-11 rounded-sm bg-action-primary px-4 text-button text-action-foreground hover:bg-action-primary-hover"
        >
          <Link href={state === "success" ? "/products" : "/cart"}>
            {state === "success" ? "Continue shopping" : "Return to cart"}
          </Link>
        </Button>
      </section>
    </main>
  );
}

export function CheckoutReturnLoading() {
  return (
    <main id="main-content" className="container-page py-14 lg:py-20">
      <div
        role="status"
        aria-busy="true"
        className="max-w-measure border-l-2 border-strong pl-5 sm:pl-7"
      >
        <span className="sr-only">Checking your order…</span>
        <div className="pm-skeleton h-12 w-72 rounded-sm bg-raised" />
        <div className="pm-skeleton mt-4 h-6 w-full max-w-lg rounded-sm bg-raised" />
      </div>
    </main>
  );
}
