import { Suspense } from "react";
import { ProtectedRoute, ProtectedRouteLoading } from "@/components/auth/protected-route";
import { ProfileView } from "@/components/profile/profile-view";

export default function ProfilePage() {
  return (
    <Suspense fallback={<ProtectedRouteLoading />}>
      <ProtectedRoute
        pathname="/profile"
        title="Your profile"
        allowedRoles={["buyer", "seller", "admin"]}
      >
        <ProfileView />
      </ProtectedRoute>
    </Suspense>
  );
}
