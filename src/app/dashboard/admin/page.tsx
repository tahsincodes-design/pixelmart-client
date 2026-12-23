import { Suspense } from "react";
import { ProtectedRoute, ProtectedRouteLoading } from "@/components/auth/protected-route";
import { AdminProductsWorkspace } from "@/features/admin/admin-products-workspace";
import { SELLER_PRODUCT_STATUSES } from "@/types/seller";
import { SellerApplicationsWorkspace } from "@/features/admin/seller-applications-workspace";

type AdminSearchParams = { status?: string | string[] };

async function AdminDashboardContent({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const params = await searchParams;
  const requestedStatus = Array.isArray(params.status)
    ? params.status[0]
    : params.status;
  const initialStatus =
    requestedStatus === "all"
      ? "all"
      : SELLER_PRODUCT_STATUSES.find((status) => status === requestedStatus) ??
        "pending_review";

  return (
    <ProtectedRoute
      pathname="/dashboard/admin"
      title="Admin dashboard"
      allowedRoles={["admin"]}
      hasDashboardSidebar
    >
      <>
        <SellerApplicationsWorkspace />
        <AdminProductsWorkspace key={initialStatus} initialStatus={initialStatus} />
      </>
    </ProtectedRoute>
  );
}

export default function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  return (
    <Suspense fallback={<ProtectedRouteLoading />}>
      <AdminDashboardContent searchParams={searchParams} />
    </Suspense>
  );
}
