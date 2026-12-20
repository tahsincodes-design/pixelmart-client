"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import { Button } from "@/components/ui/button";
import { signOut, type UserRole } from "@/lib/auth/client";
import { toast } from "sonner";

const ROLE_HOME_PATH: Record<UserRole, string> = {
  buyer: "/dashboard/buyer",
  seller: "/dashboard/seller",
  admin: "/dashboard/admin",
};

type ProtectedPageProps = {
  title: string;
  role: UserRole;
  authorized: boolean;
  hasDashboardSidebar?: boolean;
  children?: ReactNode;
};

function useSignOut() {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    setIsSigningOut(true);
    try {
      await signOut();
      router.replace("/login");
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "We couldn’t sign you out. Try again.";
      toast.error(message);
      setIsSigningOut(false);
    }
  }

  return { isSigningOut, handleSignOut };
}

export function ProtectedPage({
  title,
  role,
  authorized,
  hasDashboardSidebar = false,
  children,
}: ProtectedPageProps) {
  return (
    <div className="min-h-full bg-canvas">
      {!authorized ? (
        <main id="main-content" className="container-page py-16 sm:py-24">
          <div
            role="alert"
            className="max-w-measure border-l-2 border-danger-border pl-5"
          >
            <h1 className="font-heading text-h2 font-bold tracking-[-0.03em]">
              You don’t have access to this page.
            </h1>
            <p className="mt-4 text-body text-secondary">
              Your current account role doesn’t allow this page. You can return
              to the area available to your account.
            </p>
            <Link
              href={ROLE_HOME_PATH[role]}
              className="mt-6 inline-flex min-h-11 items-center rounded-sm text-label text-link underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              Go to your dashboard
            </Link>
          </div>
        </main>
      ) : (
        hasDashboardSidebar ? (
          <div className="flex min-h-[calc(100svh-var(--pm-header-height))]">
            <DashboardSidebar role={role} />
            <div className="min-w-0 flex-1">
              {children ?? (
                <main id="main-content" className="container-page py-16 sm:py-24">
                  <div className="max-w-measure">
                    <p className="text-body-sm text-secondary">
                      Signed in as {role}
                    </p>
                    <h1 className="mt-3 font-heading text-display-l font-bold tracking-[-0.035em]">
                      {title}
                    </h1>
                    <p className="mt-5 text-body text-secondary">
                      Your account is ready to use.
                    </p>
                  </div>
                </main>
              )}
            </div>
          </div>
        ) : (
          children ?? (
            <main id="main-content" className="container-page py-16 sm:py-24">
              <div className="max-w-measure">
                <p className="text-body-sm text-secondary">
                  Signed in as {role}
                </p>
                <h1 className="mt-3 font-heading text-display-l font-bold tracking-[-0.035em]">
                  {title}
                </h1>
                <p className="mt-5 text-body text-secondary">
                  Your account is ready to use.
                </p>
              </div>
            </main>
          )
        )
      )}
    </div>
  );
}

export function ProtectedRouteStatus({
  status,
}: {
  status: "blocked" | "unavailable";
}) {
  const router = useRouter();
  const { isSigningOut, handleSignOut } = useSignOut();
  const isBlocked = status === "blocked";

  return (
    <main
      id="main-content"
      className="flex min-h-svh items-center justify-center bg-canvas px-gutter py-12"
    >
      <section className="w-full max-w-status border-l-2 border-danger-border pl-5">
        <h1 className="font-heading text-h2 font-bold tracking-[-0.03em]">
          {isBlocked ? "This account is blocked." : "We can’t verify your session."}
        </h1>
        <p className="mt-4 text-body text-secondary">
          {isBlocked
            ? "Protected areas are unavailable while this account is blocked. Sign out to return to the sign-in page."
            : "The authentication service is unavailable. Try again when your connection is restored."}
        </p>
        {isBlocked ? (
          <Button
            type="button"
            disabled={isSigningOut}
            onClick={() => void handleSignOut()}
            className="mt-6"
          >
            {isSigningOut ? "Signing out…" : "Sign out"}
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            onClick={() => router.refresh()}
            className="mt-6"
          >
            Try again
          </Button>
        )}
      </section>
    </main>
  );
}
