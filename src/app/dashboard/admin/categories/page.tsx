import { Suspense } from "react";
import { ProtectedRoute, ProtectedRouteLoading } from "@/components/auth/protected-route";
import { AdminCategoriesWorkspace } from "@/features/admin/admin-categories-workspace";

export default function AdminCategoriesPage() {
  return <Suspense fallback={<ProtectedRouteLoading />}><ProtectedRoute pathname="/dashboard/admin/categories" title="Category management" allowedRoles={["admin"]} hasDashboardSidebar><AdminCategoriesWorkspace /></ProtectedRoute></Suspense>;
}
