"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BadgeCheck, Check, LoaderCircle } from "lucide-react";
import { ApiError } from "@/lib/api/errors";
import {
  cancelSellerSubscription,
  confirmSellerSubscription,
  createSellerSubscriptionCheckout,
  getSellerSubscription,
  type PaidSubscriptionPlan,
  type SellerSubscriptionOverview,
} from "@/lib/api/subscriptions";
import {
  MAX_SUBSCRIPTION_RETURN_POLLS,
  SUBSCRIPTION_RETURN_POLL_MS,
  parseSellerSubscriptionReturn,
  shouldPollSubscriptionReturn,
} from "@/lib/checkout/seller-subscription-return";
import { formatMoney } from "@/lib/format";
import { Button } from "@/components/ui/button";
import {
  getSubscriptionPlanCardState,
  isCancelActionLoading,
  isPurchasedActivePlan,
  subscriptionStatusNotice,
  type SubscriptionAction,
} from "./subscription-state";

export function SellerSubscriptionPanel() {
  const [data, setData] = useState<SellerSubscriptionOverview | null>(null);
  const [action, setAction] = useState<SubscriptionAction>(null);

  async function refresh() {
    try {
      setData(await getSellerSubscription());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load plan details.");
    }
  }

  useEffect(() => {
    let mounted = true;
    let timer: number | undefined;
    let errorNotified = false;
    let retryableError = true;
    const returnState = parseSellerSubscriptionReturn(window.location.search);
    if (returnState.cancelled) {
      toast.info("Checkout cancelled. Your plan was not changed.");
    }
    let attempts = 0;

    const load = async () => {
      if (!mounted) return;
      retryableError = true;
      try {
        let latest: SellerSubscriptionOverview;
        if (returnState.returnedFromCheckout) {
          try {
            latest = await confirmSellerSubscription(returnState.sessionId);
          } catch (error) {
            if (
              error instanceof ApiError &&
              (error.status === 400 || error.status === 409)
            ) {
              retryableError = false;
              throw error;
            }
            // Stripe verification can be temporarily unavailable. The webhook
            // may still activate the plan, so fall back to the overview and
            // keep polling until the backend confirms it.
            latest = await getSellerSubscription();
          }
        } else {
          latest = await getSellerSubscription();
        }
        if (!mounted) return;
        setData(latest);
        attempts += 1;
        if (
          returnState.returnedFromCheckout &&
          shouldPollSubscriptionReturn(latest.status, attempts)
        ) {
          timer = window.setTimeout(() => {
            void load();
          }, SUBSCRIPTION_RETURN_POLL_MS);
        }
      } catch (error) {
        if (!mounted) return;
        if (!errorNotified) {
          errorNotified = true;
          toast.error(
            error instanceof Error ? error.message : "Could not load plan details.",
          );
        }
        if (returnState.returnedFromCheckout && retryableError) {
          attempts += 1;
          if (
            shouldPollSubscriptionReturn(
              "pending",
              attempts,
              MAX_SUBSCRIPTION_RETURN_POLLS,
            )
          ) {
            timer = window.setTimeout(() => {
              void load();
            }, SUBSCRIPTION_RETURN_POLL_MS);
          }
        }
      }
    };

    void load();
    return () => {
      mounted = false;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, []);

  async function upgrade(plan: PaidSubscriptionPlan) {
    setAction({ type: "checkout", plan });
    try {
      const result = await createSellerSubscriptionCheckout(plan);
      if (result.checkoutUrl) window.location.assign(result.checkoutUrl);
      else toast.error("Stripe did not return a checkout link.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start checkout.");
    } finally {
      setAction(null);
    }
  }

  async function cancel() {
    setAction({ type: "cancel" });
    try {
      await cancelSellerSubscription();
      await refresh();
      toast.success("Cancellation is set for the end of this billing period.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update subscription.");
    } finally {
      setAction(null);
    }
  }

  const usedPercent = data
    ? Math.min(100, (data.usage.used / Math.max(1, data.usage.limit)) * 100)
    : 0;
  const cancelling = isCancelActionLoading(action);
  const statusNotice = data ? subscriptionStatusNotice(data) : null;

  return (
    <main id="main-content" className="container-page py-8 sm:py-10">
      <p className="text-xs text-secondary">Seller account</p>
      <h1 className="mt-1.5 font-heading text-2xl font-bold text-[var(--foreground)] sm:text-3xl">Plan and listings</h1>
      {!data ? (
        <div className="mt-5 flex items-center gap-3 rounded-xl border border-[var(--border)] pm-dark-chrome bg-[#102235]/90 p-4 text-[#D7A89C]" role="status">
          <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> Loading plan details…
        </div>
      ) : <>
        <section className="mt-5 grid gap-4 rounded-xl border border-[var(--border)] pm-dark-chrome bg-[#102235]/90 p-4 sm:p-5 lg:grid-cols-[1fr_1.1fr]" aria-labelledby="current-plan">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#D7A89C]"><BadgeCheck className="size-4 text-[#D4B67B]" aria-hidden="true" /> Your subscription</div>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
              <div><h2 id="current-plan" className="font-heading text-xl font-semibold capitalize text-[var(--foreground)] sm:text-2xl">{data.plan}</h2>
                <p className="mt-1 text-xs capitalize text-[#BA8F84]">{data.status}{data.currentPeriodEnd ? ` · ${data.cancelAtPeriodEnd ? "Ends" : "Renews"} ${new Date(data.currentPeriodEnd).toLocaleDateString()}` : ""}</p>
                {statusNotice && <p className="mt-2 text-body-sm text-[#D7A89C]" role="status">{statusNotice}</p>}
                {data.cancelAtPeriodEnd && <p className="mt-2 text-body-sm text-warning">Renewal is cancelled for the next billing date.</p>}
              </div>
              {isPurchasedActivePlan(data, data.plan) && !data.cancelAtPeriodEnd && <Button disabled={cancelling} variant="outline" onClick={() => void cancel()} className="h-8 rounded-lg border-[var(--border)] bg-[#162E47]/70 px-3 text-xs text-[#D7A89C] hover:border-[var(--border-gold)] hover:text-[#E4CCA0]">{cancelling && <LoaderCircle className="size-3.5 animate-spin motion-reduce:animate-none" />} Cancel renewal</Button>}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[#0F2117]/60 p-4">
            <div className="flex justify-between gap-3 text-xs"><span className="text-[#D7A89C]">Listings used</span><span className="font-mono tabular-nums text-[#E4CCA0]">{data.usage.used} / {data.usage.limit}</span></div>
            <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[#0A1622]" role="progressbar" aria-label="Monthly listing usage" aria-valuemin={0} aria-valuemax={data.usage.limit} aria-valuenow={data.usage.used}>
              <div className="usage-progress-fill h-full rounded-full transition-[width] duration-700 ease-standard motion-reduce:transition-none" style={{ width: `${usedPercent}%` }} />
            </div>
            <p className="mt-2 text-[10px] text-[#BA8F84]">{data.usage.remaining} remaining · Resets at the start of each UTC month</p>
          </div>
        </section>

        <section className="mt-7" aria-labelledby="plans-heading">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[11px] uppercase tracking-wider text-secondary">Choose your capacity</p><h2 id="plans-heading" className="mt-1 font-heading text-xl font-semibold text-[var(--foreground)] sm:text-2xl">Plans for your shop</h2></div><p className="max-w-measure text-xs text-secondary">Listing limits and benefits are provided by your account.</p></div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {(["free", "pro", "premium"] as const).map((plan) => {
              const card = getSubscriptionPlanCardState(data, plan, action);
              const details = data.plans[plan];
              const benefits = "benefits" in details ? details.benefits : [];
              return <article key={plan} className={`subscription-plan-card relative flex flex-col rounded-xl border p-4 transition-[transform,box-shadow,border-color] duration-(--pm-motion-base) ease-standard sm:p-5 ${plan === "pro" ? "plan-pro-card pm-dark-chrome border-[var(--border-gold)]/65 bg-[#102235]/95 md:scale-[1.02]" : "border-[var(--border)] pm-dark-chrome bg-[#102235]/90"}`}>
                {plan === "pro" && <span className="absolute right-3 top-3 rounded-full border border-[var(--border-gold)]/70 bg-[#5C1E22] px-2 py-1 text-[9px] font-bold tracking-wider text-[#E4CCA0]">MOST POPULAR</span>}
                <h3 className="flex flex-wrap items-center gap-2 font-heading text-lg font-semibold capitalize text-[var(--foreground)]">{plan}{card.current && <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-gold)]/65 bg-[#5C1E22]/80 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#E4CCA0]"><Check className="size-2.5" aria-hidden="true" /> Current</span>}</h3>
                <p className="mt-1 font-heading text-xl font-semibold text-[var(--foreground)]">{"monthlyPriceMinor" in details ? <>{formatMoney(details.monthlyPriceMinor, details.currency)} <span className="text-xs font-normal text-[#BA8F84]">/ month</span></> : "Free"}</p>
                <p className="mt-1.5 text-xs text-[#BA8F84]">{details.monthlyListingLimit} new listings each month</p>
                <ul className="mt-4 flex-1 space-y-1.5 border-t border-[var(--border)] pt-3 text-xs leading-relaxed text-[#D7A89C]">
                  <li className="flex gap-2"><Check className="mt-0.5 size-3.5 shrink-0 text-[#D4B67B]" aria-hidden="true" /> {details.monthlyListingLimit} monthly listings</li>
                  {benefits.map((benefit) => <li key={benefit} className="flex gap-2"><Check className="mt-0.5 size-3.5 shrink-0 text-[#D4B67B]" aria-hidden="true" /> {benefit}</li>)}
                </ul>
                {plan !== "free" && <Button className="mt-4 h-9 min-h-9 rounded-lg border border-[var(--border-gold)] bg-[#5C1E22] text-xs font-semibold text-[#E4CCA0] hover:bg-[#73252B]" disabled={card.disabled} onClick={() => void upgrade(plan)}>{card.loading && <LoaderCircle className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />} {card.label}</Button>}
              </article>;
            })}
          </div>
        </section>

        <section className="mt-7 rounded-xl border border-[var(--border)] pm-dark-chrome bg-[#102235]/90 p-4 sm:p-5" aria-labelledby="billing-heading">
          <div className="flex items-center justify-between gap-3"><h2 id="billing-heading" className="font-heading text-h3 font-semibold">Billing history</h2><span className="text-meta text-secondary">{data.billingHistory.length} {data.billingHistory.length === 1 ? "payment" : "payments"}</span></div>
          {data.billingHistory.length === 0 ? <p className="mt-4 border-t border-subtle pt-4 text-body-sm text-secondary">No subscription payments recorded yet.</p> : <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[480px] text-left text-body-sm"><thead><tr className="border-y border-subtle text-meta text-secondary"><th scope="col" className="py-3 pr-4 font-medium">Date</th><th scope="col" className="py-3 pr-4 font-medium">Status</th><th scope="col" className="py-3 text-right font-medium">Amount</th></tr></thead><tbody>{data.billingHistory.map((row) => <tr key={row.stripeInvoiceId} className="border-b border-subtle last:border-0"><td className="py-3 pr-4">{row.createdAt ? new Date(row.createdAt).toLocaleDateString() : "Payment"}</td><td className="py-3 pr-4 capitalize text-secondary">{row.status ?? "—"}</td><td className="py-3 text-right tabular-nums">{row.currency} {((row.amountPaid ?? 0) / 100).toFixed(2)}</td></tr>)}</tbody></table></div>}
        </section>
      </>}
    </main>
  );
}
