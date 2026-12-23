import { api } from './client';

export type SellerApplicationStatus = 'NOT_APPLIED' | 'PENDING' | 'APPROVED' | 'REJECTED';
export type SellerApplication = { businessName: string; experience: string; productTypes: string[]; status: Exclude<SellerApplicationStatus, 'NOT_APPLIED'>; submittedAt: string; decidedAt: string | null; decisionReason: string | null };
export function getMySellerApplication(): Promise<{ status: SellerApplicationStatus; application: SellerApplication | null }> {
  return api.get('/seller-applications/me', { authenticated: true });
}
export function submitSellerApplication(input: Pick<SellerApplication, 'businessName' | 'experience' | 'productTypes'>): Promise<{ status: 'PENDING'; submittedAt: string }> {
  return api.post('/seller-applications/me', { body: input, authenticated: true });
}
export type AdminSellerApplication = { userId: string; name?: string; email?: string; image?: string; application: SellerApplication };
export function getSellerApplications(): Promise<AdminSellerApplication[]> {
  return api.get('/seller-applications/admin/applications', { authenticated: true });
}
export function decideSellerApplication(userId: string, decision: 'approved' | 'rejected', reason?: string): Promise<unknown> {
  return api.post(`/seller-applications/admin/applications/${encodeURIComponent(userId)}/decision`, { body: { decision, ...(reason ? { reason } : {}) }, authenticated: true });
}
