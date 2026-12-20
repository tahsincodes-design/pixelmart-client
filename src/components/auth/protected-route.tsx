import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { ProtectedPage, ProtectedRouteStatus } from "@/components/auth/protected-page";
import { getProtectedRouteAccess } from "@/lib/auth/server";
import type { UserRole } from "@/lib/auth/client";

type ProtectedRouteProps = {
  pathname: string;
  title: string;
  allowedRoles: readonly UserRole[];
  hasDashboardSidebar?: boolean;
  children?: ReactNode;
};

function getLoginPath(pathname: string, expired: boolean): string {
  const params = new URLSearchParams({ next: pathname });
  if (expired) params.set("expired", "1");
  return `/login?${params.toString()}`;
}

export async function ProtectedRoute({
  pathname,
  title,
  allowedRoles,
  hasDashboardSidebar = false,
  children,
}: ProtectedRouteProps) {
  const access = await getProtectedRouteAccess(allowedRoles);

  if (access.status === "unauthenticated") {
    redirect(getLoginPath(pathname, false));
  }
  if (access.status === "expired") {
    redirect(getLoginPath(pathname, true));
  }
  if (access.status === "blocked" || access.status === "unavailable") {
    return <ProtectedRouteStatus status={access.status} />;
  }

  return (
    <ProtectedPage
      title={title}
      role={access.role}
      authorized={access.authorized}
      hasDashboardSidebar={hasDashboardSidebar}
    >
      {children}
    </ProtectedPage>
  );
}

export function ProtectedRouteLoading() {
  return (
    <main
      aria-busy="true"
      aria-label="Checking your session"
      className="flex min-h-svh items-center justify-center bg-canvas px-gutter"
    >
      <p role="status" className="flex items-center gap-3 text-body text-secondary">
        <span
          aria-hidden="true"
          className="size-4 animate-spin rounded-full border-2 border-default border-t-foreground motion-reduce:animate-none"
        />
        Checking your session…
      </p>
    </main>
  );
}
