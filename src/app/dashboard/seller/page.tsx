import { ProtectedRoute } from "@/components/auth/protected-route";

export default function SellerDashboardPage() {
  return (
    <ProtectedRoute
      pathname="/dashboard/seller"
      title="Seller dashboard"
      allowedRoles={["seller"]}
    />
  );
}
