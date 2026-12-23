"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BadgeCheck, Check, LoaderCircle } from "lucide-react";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/button";

type Overview = {
  plan: string;
  status: string;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  usage: { month: string; used: number; limit: number; remaining: number };
  plans: {
    free: { monthlyListingLimit: number };
    pro: { monthlyListingLimit: number; benefits: readonly string[] };
    premium: { monthlyListingLimit: number; benefits: readonly string[] };
  };
  billingHistory: Array<{
    stripeInvoiceId?: string;
    amountPaid?: number;
    currency?: string;
    status?: string;
    createdAt?: string;
  }>;
};

export function SellerSubscriptionPanel() {
  const [data, setData] = useState<Overview | null>(null);
  const [busy, setBusy] = useState(false);

  async function refresh() {
    try {
      setData(await api.get<Overview>("/seller/subscription/me", { authenticated: true }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load plan details.");
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => { void refresh(); }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function upgrade(plan: "pro" | "premium") {
    setBusy(true);
    try {
      const result = await api.post<{ checkoutUrl: string | null }>("/seller/subscription/checkout", { body: { plan }, authenticated: true });
      if (result.checkoutUrl) window.location.assign(result.checkoutUrl);
      else toast.error("Stripe did not return a checkout link.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start checkout.");
    } finally { setBusy(false); }
  }

  async function cancel() {
    setBusy(true);
    try {
      await api.post("/seller/subscription/cancel", { body: {}, authenticated: true });
      await refresh();
      toast.success("Cancellation is set for the end of this billing period.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update subscription.");
    } finally { setBusy(false); }
  }

  const usedPercent = data ? Math.min(100, data.usage.used / Math.max(1, data.usage.limit) * 100) : 0;

  return (
    <main id="main-content" className="container-page py-10 sm:py-14">
      <p className="text-body-sm text-secondary">Seller account</p>
      <h1 className="mt-2 font-heading text-display-l font-bold">Plan and listings</h1>
      {!data ? (
        <div className="mt-8 flex items-center gap-3 border border-default bg-surface p-6 text-secondary" role="status">
          <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> Loading plan details…
        </div>
      ) : <>
        <section className="mt-8 grid gap-6 rounded-md border border-default bg-surface p-6 shadow-sm lg:grid-cols-[1fr_1.1fr] lg:p-8" aria-labelledby="current-plan">
          <div>
            <div className="flex items-center gap-2 text-meta font-medium text-secondary"><BadgeCheck className="size-4 text-success" aria-hidden="true" /> Your subscription</div>
            <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
              <div><h2 id="current-plan" className="font-heading text-h2 font-semibold capitalize">{data.plan}</h2>
                <p className="mt-1 text-body-sm text-secondary">{data.status}{data.currentPeriodEnd ? ` · ${data.cancelAtPeriodEnd ? "Ends" : "Renews"} ${new Date(data.currentPeriodEnd).toLocaleDateString()}` : ""}</p>
                {data.cancelAtPeriodEnd && <p className="mt-2 text-body-sm text-warning">Renewal is cancelled for the next billing date.</p>}
              </div>
              {data.plan !== "free" && data.status === "active" && !data.cancelAtPeriodEnd && <Button disabled={busy} variant="outline" onClick={() => void cancel()}>{busy && <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />} Cancel renewal</Button>}
            </div>
          </div>
          <div className="rounded-sm bg-subtle p-5">
            <div className="flex justify-between gap-3 text-body-sm"><span>Listings used</span><span className="tabular-nums">{data.usage.used} / {data.usage.limit}</span></div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-inset" role="progressbar" aria-label="Monthly listing usage" aria-valuemin={0} aria-valuemax={data.usage.limit} aria-valuenow={data.usage.used}>
              <div className="h-full rounded-full bg-action-primary transition-[width] duration-500 ease-standard motion-reduce:transition-none" style={{ width: `${usedPercent}%` }} />
            </div>
            <p className="mt-3 text-meta text-secondary">{data.usage.remaining} remaining · Resets at the start of each UTC month</p>
          </div>
        </section>

        <section className="mt-10" aria-labelledby="plans-heading">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-meta text-secondary">Choose your capacity</p><h2 id="plans-heading" className="mt-1 font-heading text-h2 font-semibold">Plans for your shop</h2></div><p className="max-w-measure text-body-sm text-secondary">Listing limits and benefits are provided by your account.</p></div>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {(["free", "pro", "premium"] as const).map((plan) => {
              const current = data.plan.toLowerCase() === plan;
              const details = data.plans[plan];
              const benefits = "benefits" in details ? details.benefits : [];
              return <article key={plan} className={`relative flex flex-col rounded-md border p-5 transition-[transform,box-shadow,border-color] duration-(--pm-motion-base) ease-standard ${current ? "border-strong bg-surface shadow-md" : "border-default bg-surface hover:-translate-y-0.5 hover:shadow-sm"}`}>
                {current && <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-action-primary px-2.5 py-1 text-meta font-semibold text-action-foreground"><Check className="size-3" aria-hidden="true" /> Current</span>}
                <h3 className="font-heading text-h3 font-semibold capitalize">{plan}</h3>
                <p className="mt-2 text-body-sm text-secondary">{details.monthlyListingLimit} new listings each month</p>
                <ul className="mt-5 flex-1 space-y-2 border-t border-subtle pt-4 text-body-sm text-secondary">
                  <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" /> {details.monthlyListingLimit} monthly listings</li>
                  {benefits.map((benefit) => <li key={benefit} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" /> {benefit}</li>)}
                </ul>
                {plan !== "free" && <Button className="mt-5 min-h-11" disabled={busy || current} onClick={() => void upgrade(plan)}>{busy && <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />} {current ? "Current plan" : `Upgrade to ${plan}`}</Button>}
              </article>;
            })}
          </div>
        </section>

        <section className="mt-10 rounded-md border border-default bg-surface p-5 sm:p-6" aria-labelledby="billing-heading">
          <div className="flex items-center justify-between gap-3"><h2 id="billing-heading" className="font-heading text-h3 font-semibold">Billing history</h2><span className="text-meta text-secondary">{data.billingHistory.length} {data.billingHistory.length === 1 ? "payment" : "payments"}</span></div>
          {data.billingHistory.length === 0 ? <p className="mt-4 border-t border-subtle pt-4 text-body-sm text-secondary">No subscription payments recorded yet.</p> : <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[480px] text-left text-body-sm"><thead><tr className="border-y border-subtle text-meta text-secondary"><th scope="col" className="py-3 pr-4 font-medium">Date</th><th scope="col" className="py-3 pr-4 font-medium">Status</th><th scope="col" className="py-3 text-right font-medium">Amount</th></tr></thead><tbody>{data.billingHistory.map((row) => <tr key={row.stripeInvoiceId} className="border-b border-subtle last:border-0"><td className="py-3 pr-4">{row.createdAt ? new Date(row.createdAt).toLocaleDateString() : "Payment"}</td><td className="py-3 pr-4 capitalize text-secondary">{row.status ?? "—"}</td><td className="py-3 text-right tabular-nums">{row.currency} {((row.amountPaid ?? 0) / 100).toFixed(2)}</td></tr>)}</tbody></table></div>}
        </section>
      </>}
    </main>
  );
}
