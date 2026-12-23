"use client";
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { decideSellerApplication, getSellerApplications, type AdminSellerApplication } from '@/lib/api/seller-applications';
import { Button } from '@/components/ui/button';

export function SellerApplicationsWorkspace() {
  const [items, setItems] = useState<AdminSellerApplication[]>([]);
  const [loading, setLoading] = useState(true);
  async function load() { try { setItems(await getSellerApplications()); } catch (error) { toast.error(error instanceof Error ? error.message : 'Could not load seller applications.'); } finally { setLoading(false); } }
  useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, []);
  async function decide(item: AdminSellerApplication, decision: 'approved' | 'rejected') {
    const reason = decision === 'rejected' ? window.prompt('Optional reason for rejection:') ?? undefined : undefined;
    try { await decideSellerApplication(item.userId, decision, reason); toast.success(decision === 'approved' ? 'Seller approved.' : 'Application rejected.'); setItems((current) => current.filter((entry) => entry.userId !== item.userId)); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Decision could not be recorded.'); }
  }
  return <section id="seller-applications" className="mb-10 scroll-mt-24 border border-default bg-surface p-5 sm:p-7"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-body-sm text-secondary">Account governance</p><h2 className="mt-2 font-heading text-h2 font-semibold">Seller applications</h2></div><p className="text-body-sm text-secondary">{items.length} pending</p></div>
    {loading ? <p className="mt-5 text-body-sm text-secondary">Loading applications…</p> : items.length === 0 ? <p className="mt-5 text-body-sm text-secondary">No applications need a decision.</p> : <ul className="mt-5 divide-y divide-default">{items.map((item) => <li key={item.userId} className="grid gap-4 py-5 md:grid-cols-[1fr_auto]"><div><h3 className="font-medium">{item.application.businessName}</h3><p className="mt-1 text-body-sm text-secondary">{item.name} · {item.email} · Sent {new Date(item.application.submittedAt).toLocaleDateString()}</p><p className="mt-3 text-body-sm">Products: {item.application.productTypes.join(', ')}</p><p className="mt-2 max-w-3xl whitespace-pre-wrap text-body-sm text-secondary">{item.application.experience}</p></div><div className="flex items-start gap-2"><Button type="button" onClick={() => void decide(item, 'approved')}>Approve seller</Button><Button type="button" variant="outline" onClick={() => void decide(item, 'rejected')}>Reject</Button></div></li>)}</ul>}</section>;
}
