import type { UserRole } from "@/lib/auth/client";

/** Role-appropriate placeholder dashboard routes that already exist in the app. */
export const ROLE_DASHBOARD: Record<UserRole, { href: string; label: string }> = {
  buyer: { href: "/dashboard/buyer", label: "Buyer dashboard" },
  seller: { href: "/dashboard/seller", label: "Seller dashboard" },
  admin: { href: "/dashboard/admin", label: "Admin console" },
};
