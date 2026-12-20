import { ProtectedRoute } from "@/components/auth/protected-route";
import { SellerProductsWorkspace } from "@/features/seller/seller-products-workspace";

export default function SellerDashboardPage() {
  return (
    <ProtectedRoute
      pathname="/dashboard/seller"
      title="Seller dashboard"
      allowedRoles={["seller"]}
      hasDashboardSidebar
    >
      <SellerProductsWorkspace />
    </ProtectedRoute>
  );
}
