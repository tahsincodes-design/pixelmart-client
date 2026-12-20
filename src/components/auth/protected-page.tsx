"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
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
  children,
}: ProtectedPageProps) {
  const { isSigningOut, handleSignOut } = useSignOut();

  return (
    <main className="min-h-svh bg-canvas">
      <header className="border-b border-default bg-surface">
        <div className="container-page flex min-h-16 items-center justify-between gap-4">
          <Link
            href="/"
            className="rounded-sm font-heading text-h4 font-bold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus-ring"
          >
            PixelMart
          </Link>
          <Button
            type="button"
            variant="outline"
            disabled={isSigningOut}
            onClick={() => void handleSignOut()}
          >
            {isSigningOut ? (
              <>
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin motion-reduce:animate-none"
                />
                Signing out…
              </>
            ) : (
              "Sign out"
            )}
          </Button>
        </div>
      </header>

      <section
        className={
          children === undefined ? "container-page py-16 sm:py-24" : undefined
        }
      >
        {!authorized ? (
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
              className="mt-6 inline-flex rounded-sm text-label text-link underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              Go to your dashboard
            </Link>
          </div>
        ) : (
          children ?? (
            <div className="max-w-measure">
              <p className="text-body-sm text-secondary">
                Signed in as {role}
              </p>
              <h1 className="mt-3 font-heading text-display-l font-bold tracking-[-0.035em]">
                {title}
              </h1>
              <p className="mt-5 text-body text-secondary">
                This area is ready for its next step. Dashboard features are not
                available yet.
              </p>
            </div>
          )
        )}
      </section>
    </main>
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
    <main className="flex min-h-svh items-center justify-center bg-canvas px-gutter py-12">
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
