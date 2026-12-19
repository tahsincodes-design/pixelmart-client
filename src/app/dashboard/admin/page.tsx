import { ProtectedRoute } from "@/components/auth/protected-route";

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute
      pathname="/dashboard/admin"
      title="Admin dashboard"
      allowedRoles={["admin"]}
    />
  );
}
