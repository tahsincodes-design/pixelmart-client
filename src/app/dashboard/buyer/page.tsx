import { Suspense } from "react";
import { ProtectedRoute, ProtectedRouteLoading } from "@/components/auth/protected-route";
import { BuyerDashboard } from "@/components/dashboard/buyer-dashboard";

export default function BuyerDashboardPage() {
  return (
    <Suspense fallback={<ProtectedRouteLoading />}>
      <ProtectedRoute
        pathname="/dashboard/buyer"
        title="Buyer dashboard"
        allowedRoles={["buyer"]}
        hasDashboardSidebar
      >
        <BuyerDashboard />
      </ProtectedRoute>
    </Suspense>
  );
}
