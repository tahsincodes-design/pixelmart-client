import { ProtectedRoute } from "@/components/auth/protected-route";
import { BuyerDashboard } from "@/components/dashboard/buyer-dashboard";

export default function BuyerDashboardPage() {
  return (
    <ProtectedRoute
      pathname="/dashboard/buyer"
      title="Buyer dashboard"
      allowedRoles={["buyer", "seller"]}
      hasDashboardSidebar
    >
      <BuyerDashboard />
    </ProtectedRoute>
  );
}
