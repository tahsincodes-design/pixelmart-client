import { ProtectedRoute } from "@/components/auth/protected-route";

export default function ProfilePage() {
  return (
    <ProtectedRoute
      pathname="/profile"
      title="Your profile"
      allowedRoles={["buyer", "seller", "admin"]}
    />
  );
}
