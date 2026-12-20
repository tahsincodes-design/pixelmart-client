import { ProtectedRoute } from "@/components/auth/protected-route";
import { ProfileView } from "@/components/profile/profile-view";

export default function ProfilePage() {
  return (
    <ProtectedRoute
      pathname="/profile"
      title="Your profile"
      allowedRoles={["buyer", "seller", "admin"]}
    >
      <ProfileView />
    </ProtectedRoute>
  );
}
