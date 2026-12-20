import { ProtectedRoute } from "@/components/auth/protected-route";
import { AdminProductsWorkspace } from "@/features/admin/admin-products-workspace";
import { SELLER_PRODUCT_STATUSES } from "@/types/seller";

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[] }>;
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
      <AdminProductsWorkspace
        key={initialStatus}
        initialStatus={initialStatus}
      />
    </ProtectedRoute>
  );
}
