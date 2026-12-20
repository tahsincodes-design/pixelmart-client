"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, CircleUserRound, RotateCw } from "lucide-react";
import { useAuthSession } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";

const ROLE_LABELS = {
  buyer: "Buyer",
  seller: "Seller",
  admin: "Admin",
} as const;

export function ProfileView() {
  const { session, isLoading, error, refreshSession } = useAuthSession();
  const [refreshing, setRefreshing] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await refreshSession();
      setRetryError(null);
    } catch (caught) {
      setRetryError(
        caught instanceof Error
          ? caught.message
          : "Your profile could not be refreshed. Try again.",
      );
    } finally {
      setRefreshing(false);
    }
  }

  if (isLoading) {
    return (
      <main
        id="main-content"
        aria-busy="true"
        className="container-page py-10 sm:py-14 lg:py-16"
      >
        <span className="sr-only">Loading your profile…</span>
        <div aria-hidden="true" className="pm-skeleton h-12 w-60 bg-raised" />
        <div
          aria-hidden="true"
          className="pm-skeleton mt-8 h-56 max-w-2xl bg-raised"
        />
      </main>
    );
  }

  if (error !== null || session === null) {
    return (
      <main id="main-content" className="container-page py-10 sm:py-14 lg:py-16">
        <section
          role="alert"
          className="max-w-measure border-l-2 border-danger-border pl-5"
        >
          <h1 className="font-heading text-h2 font-bold">
            We couldn’t load your profile
          </h1>
          <p className="mt-3 text-body text-secondary">
            {error instanceof Error
              ? error.message
              : "Your account details are not available right now."}
          </p>
          {retryError !== null && (
            <p role="status" className="mt-2 text-body-sm text-danger">
              {retryError}
            </p>
          )}
          <Button
            type="button"
            variant="outline"
            disabled={refreshing}
            onClick={() => void handleRefresh()}
            className="mt-5 h-11 rounded-sm border-strong bg-raised text-button text-foreground hover:bg-inset"
          >
            <RotateCw
              aria-hidden="true"
              className={`size-4 ${refreshing ? "animate-spin motion-reduce:animate-none" : ""}`}
            />
            Try again
          </Button>
        </section>
      </main>
    );
  }

  const { user } = session;
  const role = ROLE_LABELS[user.role];
  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return (
    <main id="main-content" className="container-page py-10 sm:py-14 lg:py-16">
      <header className="max-w-measure">
        <p className="text-body-sm text-secondary">Account</p>
        <h1 className="mt-2 font-heading text-display-l font-bold tracking-[-0.035em]">
          Your profile
        </h1>
        <p className="mt-4 text-body text-secondary">
          These details come from your PixelMart account.
        </p>
      </header>

      <section
        aria-label="Profile details"
        className="mt-8 max-w-3xl border border-default bg-surface p-5 sm:p-7"
      >
        <div className="flex items-center gap-4 border-b border-subtle pb-6">
          <span
            aria-hidden="true"
            className="flex size-14 shrink-0 items-center justify-center border border-strong bg-raised font-heading text-h4 font-semibold text-foreground"
          >
            {initials || <CircleUserRound className="size-6" />}
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-heading text-h3 font-semibold">
              {user.name}
            </h2>
            <p className="mt-1 truncate text-body-sm text-secondary">
              {user.email}
            </p>
          </div>
        </div>

        <dl className="grid gap-5 pt-6 sm:grid-cols-2">
          <div>
            <dt className="text-meta text-secondary">Name</dt>
            <dd className="mt-1 break-words text-body text-foreground">
              {user.name}
            </dd>
          </div>
          <div>
            <dt className="text-meta text-secondary">Email</dt>
            <dd className="mt-1 break-words text-body text-foreground">
              {user.email}
            </dd>
          </div>
          <div>
            <dt className="text-meta text-secondary">Account type</dt>
            <dd className="mt-1 text-body text-foreground">{role}</dd>
          </div>
        </dl>
      </section>

      <nav aria-label="Account links" className="mt-8 flex flex-wrap gap-3">
        {(user.role === "buyer" || user.role === "seller") && (
          <>
            <Button
              asChild
              variant="outline"
              className="h-11 rounded-sm border-strong bg-raised text-button text-foreground hover:bg-inset"
            >
              <Link href="/orders">
                Your orders
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="h-11 rounded-sm border-strong bg-raised text-button text-foreground hover:bg-inset"
            >
              <Link href="/cart">
                Shopping cart
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>
          </>
        )}
        {user.role === "seller" && (
          <Button
            asChild
            className="h-11 rounded-sm bg-action-primary text-button text-action-foreground hover:bg-action-primary-hover"
          >
            <Link href="/dashboard/seller">
              Seller dashboard
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </Button>
        )}
        {user.role === "admin" && (
          <Button
            asChild
            className="h-11 rounded-sm bg-action-primary text-button text-action-foreground hover:bg-action-primary-hover"
          >
            <Link href="/dashboard/admin">
              Admin console
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </Button>
        )}
      </nav>
    </main>
  );
}
