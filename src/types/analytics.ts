export type AnalyticsRole = 'buyer' | 'seller' | 'admin';
export type AnalyticsInterval = 'day' | 'week' | 'month' | 'year';
export interface AnalyticsRevenue { currency: string; amountMinor: number }
export interface AnalyticsTrendPoint { period: string; orderCount: number; revenue: AnalyticsRevenue[] }
export interface AnalyticsSnapshot {
  role: AnalyticsRole;
  range: { from: string; to: string; interval: AnalyticsInterval };
  summary: {
    totalOrders?: number;
    completedOrders?: number;
    pendingOrders?: number;
    verifiedRevenue?: AnalyticsRevenue[];
    totalProducts?: number;
    activeProducts?: number;
    orders?: number;
    users?: number;
    buyers?: number;
    sellers?: number;
    products?: number;
    newSellerApplications?: number;
    activeSubscriptions?: number;
    expiredSubscriptions?: number;
  };
  distribution: Array<{ label: string; count: number }>;
  trend: AnalyticsTrendPoint[];
  adminAnalytics?: {
    userGrowth: Array<{ period: string; count: number }>;
    sellerApplications: Array<{ period: string; count: number }>;
    productCreation: Array<{ period: string; count: number }>;
    subscriptionsByPlan: Array<{ label: string; count: number }>;
    subscriptionState: Array<{ label: string; count: number }>;
  };
}
