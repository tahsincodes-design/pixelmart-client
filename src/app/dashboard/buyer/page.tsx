import { ProtectedRoute } from "@/components/auth/protected-route";

export default function BuyerDashboardPage() {
  return (
    <ProtectedRoute
      pathname="/dashboard/buyer"
      title="Buyer dashboard"
      allowedRoles={["buyer", "seller"]}
    />
  );
}
