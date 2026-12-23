"use client";

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { getMySellerApplication, submitSellerApplication, type SellerApplication } from '@/lib/api/seller-applications';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function SellerApplicationPanel() {
  const [application, setApplication] = useState<SellerApplication | null>(null);
  const [status, setStatus] = useState('NOT_APPLIED');
  const [busy, setBusy] = useState(true);
  useEffect(() => { let live = true; void getMySellerApplication().then((result) => { if (live) { setStatus(result.status); setApplication(result.application); } }).catch((error: unknown) => toast.error(error instanceof Error ? error.message : 'Could not load seller application.')).finally(() => { if (live) setBusy(false); }); return () => { live = false; }; }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    try { const result = await submitSellerApplication({ businessName: String(form.get('businessName')), experience: String(form.get('experience')), productTypes: String(form.get('productTypes')).split(',').map((v) => v.trim()).filter(Boolean) }); setStatus(result.status); setApplication({ ...result, businessName: String(form.get('businessName')), experience: String(form.get('experience')), productTypes: String(form.get('productTypes')).split(',').map((v) => v.trim()), decidedAt: null, decisionReason: null }); toast.success('Seller application sent.'); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Could not submit application.'); }
  }
  return <section className="mt-9 border border-default bg-surface p-5 sm:p-7">
    <p className="text-body-sm text-secondary">Seller account</p><h2 className="mt-2 font-heading text-h2 font-semibold">Become a seller</h2>
    {busy ? <p className="mt-4 text-body-sm text-secondary">Loading application status…</p> : status !== 'NOT_APPLIED' && status !== 'REJECTED' ? <div className="mt-4"><p className="font-medium">Application {status.toLowerCase()}</p><p className="mt-1 text-body-sm text-secondary">Sent {application?.submittedAt ? new Date(application.submittedAt).toLocaleDateString() : ''}</p>{application?.decidedAt && <p className="mt-1 text-body-sm text-secondary">Decision recorded {new Date(application.decidedAt).toLocaleDateString()}</p>}</div> : <>
      {status === 'REJECTED' && <p className="mt-3 text-body-sm text-secondary">Your last application was declined{application?.decisionReason ? `: ${application.decisionReason}` : '.'} You can apply again with updated details.</p>}
      <form onSubmit={(event) => void submit(event)} className="mt-5 grid max-w-2xl gap-4">
        <label className="grid gap-2 text-label">Business or shop name<Input name="businessName" required minLength={2} maxLength={100} defaultValue={application?.businessName ?? ''} /></label>
        <label className="grid gap-2 text-label">What do you plan to sell?<Input name="productTypes" required defaultValue={application?.productTypes.join(', ') ?? ''} placeholder="Templates, fonts, illustration packs" /></label>
        <label className="grid gap-2 text-label">Your experience<textarea name="experience" required minLength={20} maxLength={2000} defaultValue={application?.experience ?? ''} className="min-h-28 border border-default bg-canvas p-3 text-body focus-visible:outline-2 focus-visible:outline-focus-ring" placeholder="Tell us about the products you make and your experience." /></label>
        <Button type="submit" className="w-fit">Send application</Button>
      </form>
    </>}</section>;
}
