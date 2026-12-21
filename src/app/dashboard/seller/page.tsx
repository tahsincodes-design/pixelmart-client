import { Suspense } from "react";
import { ProtectedRoute, ProtectedRouteLoading } from "@/components/auth/protected-route";
import { SellerProductsWorkspace } from "@/features/seller/seller-products-workspace";

export default function SellerDashboardPage() {
  return (
    <Suspense fallback={<ProtectedRouteLoading />}>
      <ProtectedRoute
        pathname="/dashboard/seller"
        title="Seller dashboard"
        allowedRoles={["seller"]}
        hasDashboardSidebar
      >
        <SellerProductsWorkspace />
      </ProtectedRoute>
    </Suspense>
  );
}
