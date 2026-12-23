import { api } from '@/lib/api/client';
import type { AnalyticsInterval, AnalyticsRole, AnalyticsSnapshot } from '@/types/analytics';

export function getAnalytics(role: AnalyticsRole, query: { from: string; to: string; interval: AnalyticsInterval }, options: { signal?: AbortSignal } = {}): Promise<AnalyticsSnapshot> {
  return api.get<AnalyticsSnapshot>(`/analytics/${role}`, { authenticated: true, query, signal: options.signal });
}
