import { ProtectedRoute } from "@/components/auth/protected-route";
import { AdminProductsWorkspace } from "@/features/admin/admin-products-workspace";

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute
      pathname="/dashboard/admin"
      title="Admin dashboard"
      allowedRoles={["admin"]}
    >
      <AdminProductsWorkspace />
    </ProtectedRoute>
  );
}
