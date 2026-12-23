import { Suspense } from 'react';
import { ProtectedRoute, ProtectedRouteLoading } from '@/components/auth/protected-route';
import { SellerSubscriptionPanel } from '@/features/seller/seller-subscription-panel';
export default function SellerSubscriptionPage() { return <Suspense fallback={<ProtectedRouteLoading />}><ProtectedRoute pathname="/dashboard/seller/subscription" title="Seller plan" allowedRoles={['seller']} hasDashboardSidebar><SellerSubscriptionPanel /></ProtectedRoute></Suspense>; }
