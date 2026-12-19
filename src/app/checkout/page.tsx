import { ProtectedRoute } from "@/components/auth/protected-route";

export default function CheckoutPage() {
  return (
    <ProtectedRoute
      pathname="/checkout"
      title="Checkout"
      allowedRoles={["buyer", "seller"]}
    />
  );
}
