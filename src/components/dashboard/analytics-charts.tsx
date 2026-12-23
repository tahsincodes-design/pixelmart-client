"use client";

import { useEffect, useMemo, useState } from 'react';
import { Activity, ChartNoAxesColumnIncreasing, CircleAlert, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { getAnalytics } from '@/lib/api/analytics';
import { formatMoney } from '@/lib/format';
import { ApiError } from '@/lib/api';
import type { AnalyticsInterval, AnalyticsRole, AnalyticsSnapshot } from '@/types/analytics';

const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'var(--chart-6)'];
type Metric = 'orders' | 'revenue';

function completeTrend(snapshot: AnalyticsSnapshot): AnalyticsSnapshot['trend'] {
  if (snapshot.trend.length === 0) return [];
  const date = new Date(snapshot.range.from);
  const end = new Date(snapshot.range.to);
  if (snapshot.range.interval === 'week') {
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  } else if (snapshot.range.interval === 'month') {
    date.setUTCDate(1); date.setUTCHours(0, 0, 0, 0);
  } else if (snapshot.range.interval === 'year') {
    date.setUTCMonth(0, 1); date.setUTCHours(0, 0, 0, 0);
  } else {
    date.setUTCHours(0, 0, 0, 0);
  }
  const existing = new Map(snapshot.trend.map((point) => [point.period, point]));
  const currencies = [...new Set(snapshot.trend.flatMap((point) => point.revenue.map((item) => item.currency)))];
  const result: AnalyticsSnapshot['trend'] = [];
  for (let index = 0; date <= end && index < 2200; index += 1) {
    const period = date.toISOString();
    result.push(existing.get(period) ?? { period, orderCount: 0, revenue: currencies.map((currency) => ({ currency, amountMinor: 0 })) });
    if (snapshot.range.interval === 'day') date.setUTCDate(date.getUTCDate() + 1);
    else if (snapshot.range.interval === 'week') date.setUTCDate(date.getUTCDate() + 7);
    else if (snapshot.range.interval === 'month') date.setUTCMonth(date.getUTCMonth() + 1);
    else date.setUTCFullYear(date.getUTCFullYear() + 1);
  }
  return result;
}

function PieChart({ data }: { data: AnalyticsSnapshot['distribution'] }) {
  const total = data.reduce((sum, row) => sum + row.count, 0);
  let cumulative = 0;
  const stops = data.map((row, index) => {
    const start = total === 0 ? 0 : cumulative / total * 100;
    cumulative += row.count;
    const end = total === 0 ? 0 : cumulative / total * 100;
    return `${COLORS[index % COLORS.length]} ${start}% ${end}%`;
  });
  return (
    <div className="flex min-h-48 flex-col items-center justify-center gap-5 sm:flex-row sm:justify-start">
      <div role="img" aria-label={total === 0 ? 'No records to show' : `Distribution chart showing ${total} records`} className="size-36 shrink-0 rounded-full border border-default" style={{ background: total ? `conic-gradient(${stops.join(', ')})` : 'var(--pm-bg-inset)' }}>
        <div className="m-5 flex size-26 items-center justify-center rounded-full border border-default bg-surface font-heading text-h3 font-semibold tabular-nums">{total}</div>
      </div>
      <ul className="grid gap-2 text-body-sm">
        {data.map((row, index) => <li key={row.label} className="flex items-center gap-2"><span aria-hidden="true" className="size-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} /><span className="text-secondary">{row.label}</span><span className="ml-auto pl-3 font-medium tabular-nums">{row.count}</span></li>)}
        {data.length === 0 && <li className="text-secondary">No records in this period.</li>}
      </ul>
    </div>
  );
}

function LineChart({ data, metric, currency }: { data: AnalyticsSnapshot['trend']; metric: Metric; currency: string | null }) {
  const values = data.map((point) => metric === 'orders' ? point.orderCount : point.revenue.find((row) => row.currency === currency)?.amountMinor ?? 0);
  const max = Math.max(1, ...values);
  const points = values.map((value, index) => `${data.length < 2 ? 280 : 30 + index * 500 / (data.length - 1)},${150 - value / max * 120}`).join(' ');
  const formatter = new Intl.DateTimeFormat(undefined, { month: 'short', year: '2-digit', timeZone: 'UTC' });
  return data.length === 0 ? <div className="flex min-h-48 items-center justify-center text-body-sm text-secondary">No verified activity in this period.</div> : (
    <div>
      <svg viewBox="0 0 560 180" role="img" aria-label={metric === 'orders' ? 'Orders over time' : `Verified revenue in ${currency ?? 'available currencies'} over time`} className="h-48 w-full overflow-visible">
        {[30, 70, 110, 150].map((y) => <line key={y} x1="24" x2="536" y1={y} y2={y} stroke="var(--pm-chart-grid)" strokeDasharray="3 5" />)}
        <polyline className="pm-analytics-line" points={points} fill="none" stroke="var(--pm-chart-2)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {values.map((value, index) => <circle key={`${data[index]?.period}-${index}`} cx={data.length < 2 ? 280 : 30 + index * 500 / (data.length - 1)} cy={150 - value / max * 120} r="4" fill="var(--pm-chart-2)" stroke="var(--pm-bg-surface)" strokeWidth="2"><title>{data[index]?.period}: {metric === 'orders' || currency === null ? value : formatMoney(value, currency)}</title></circle>)}
      </svg>
      <div className="flex justify-between gap-2 text-meta text-muted-foreground"><span>{formatter.format(new Date(data[0]?.period ?? ''))}</span><span>{formatter.format(new Date(data.at(-1)?.period ?? ''))}</span></div>
    </div>
  );
}

function CountChart({ title, data }: { title: string; data: Array<{ period: string; count: number }> }) {
  if (data.length === 0) return <section className="rounded-sm border border-default bg-surface p-5"><h3 className="font-heading text-h4 font-semibold">{title}</h3><div className="flex min-h-40 items-center justify-center text-body-sm text-secondary">No records in this period.</div></section>;
  const max = Math.max(1, ...data.map((point) => point.count));
  const points = data.map((point, index) => `${data.length === 1 ? 280 : 24 + index * 512 / (data.length - 1)},${142 - point.count / max * 108}`).join(' ');
  return <section className="rounded-sm border border-default bg-surface p-5"><h3 className="font-heading text-h4 font-semibold">{title}</h3><svg viewBox="0 0 560 164" role="img" aria-label={`${title} over time`} className="mt-3 h-40 w-full overflow-visible">{[34, 70, 106, 142].map((y) => <line key={y} x1="20" x2="540" y1={y} y2={y} stroke="var(--pm-chart-grid)" strokeDasharray="3 5" />)}<polyline className="pm-analytics-line" points={points} fill="none" stroke="var(--pm-chart-2)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />{data.map((point, index) => <circle key={point.period} cx={data.length === 1 ? 280 : 24 + index * 512 / (data.length - 1)} cy={142 - point.count / max * 108} r="3" fill="var(--pm-chart-2)"><title>{new Date(point.period).toLocaleDateString()}: {point.count}</title></circle>)}</svg><div className="flex justify-between text-meta text-muted-foreground"><span>{new Date(data[0]!.period).toLocaleDateString()}</span><span>{new Date(data.at(-1)!.period).toLocaleDateString()}</span></div></section>;
}

function rangeFor(interval: AnalyticsInterval, days: number) {
  const to = new Date();
  const from = new Date(to);
  from.setUTCDate(from.getUTCDate() - days);
  return { from: from.toISOString(), to: to.toISOString(), interval };
}

export function DashboardAnalytics({ role }: { role: AnalyticsRole }) {
  const [interval, setInterval] = useState<AnalyticsInterval>('month');
  const [rangeDays, setRangeDays] = useState('365');
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState<{ key: string; snapshot?: AnalyticsSnapshot; error?: string } | null>(null);
  const [metric, setMetric] = useState<Metric>(role === 'buyer' || role === 'seller' ? 'revenue' : 'orders');
  const requestKey = `${role}:${interval}:${rangeDays}:${reload}`;
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    getAnalytics(role, rangeFor(interval, Number(rangeDays)), { signal: controller.signal }).then((snapshot) => { if (active) setResult({ key: requestKey, snapshot }); }).catch((cause: unknown) => {
      if (!active || (cause instanceof ApiError && cause.code === 'REQUEST_ABORTED')) return;
      setResult({ key: requestKey, error: cause instanceof Error ? cause.message : 'Analytics could not be loaded.' });
    });
    return () => { active = false; controller.abort(); };
  }, [interval, rangeDays, reload, requestKey, role]);
  const current = result?.key === requestKey ? result : null;
  const snapshot = current?.snapshot ?? null;
  const loading = current === null;
  const error = current?.error ?? null;
  const currencies = useMemo(() => [...new Set(snapshot?.trend.flatMap((point) => point.revenue.map((row) => row.currency)) ?? [])], [snapshot]);
  const [currency, setCurrency] = useState<string | null>(null);
  const activeCurrency = currency !== null && currencies.includes(currency) ? currency : currencies[0] ?? null;
  const trend = useMemo(() => snapshot === null ? [] : completeTrend(snapshot), [snapshot]);
  const stats = role === 'buyer' ? [['Total orders', snapshot?.summary.totalOrders], ['Completed orders', snapshot?.summary.completedOrders], ['Pending orders', snapshot?.summary.pendingOrders]] : role === 'seller' ? [['Products', snapshot?.summary.totalProducts], ['Active products', snapshot?.summary.activeProducts], ['Verified orders', snapshot?.summary.orders]] : [['Users', snapshot?.summary.users], ['Buyers', snapshot?.summary.buyers], ['Sellers', snapshot?.summary.sellers], ['Products', snapshot?.summary.products], ['Orders', snapshot?.summary.orders], ['New seller applications', snapshot?.summary.newSellerApplications], ['Active subscriptions', snapshot?.summary.activeSubscriptions], ['Expired subscriptions', snapshot?.summary.expiredSubscriptions]];
  const revenue = snapshot?.summary.verifiedRevenue ?? [];
  const distribution = role === 'admin' ? snapshot?.distribution.map((row) => ({ ...row, label: ({ pending: 'Pending', paid: 'Paid', failed: 'Failed', expired: 'Expired' } as Record<string, string>)[row.label] ?? row.label })) ?? [] : snapshot?.distribution ?? [];
  return (
    <section aria-labelledby={`${role}-analytics-heading`} className="mt-9">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-body-sm text-secondary">From recorded activity</p><h2 id={`${role}-analytics-heading`} className="mt-1 font-heading text-h2 font-semibold">Analytics</h2></div><div className="flex flex-wrap items-center gap-2"><Select value={rangeDays} onValueChange={setRangeDays}><SelectTrigger aria-label="Analytics date range" className="w-36"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="30">Past 30 days</SelectItem><SelectItem value="90">Past 90 days</SelectItem><SelectItem value="365">Past year</SelectItem><SelectItem value="1825">Past 5 years</SelectItem></SelectContent></Select><Select value={interval} onValueChange={(value) => setInterval(value as AnalyticsInterval)}><SelectTrigger aria-label="Analytics time interval" className="w-36"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="day">Daily</SelectItem><SelectItem value="week">Weekly</SelectItem><SelectItem value="month">Monthly</SelectItem><SelectItem value="year">Yearly</SelectItem></SelectContent></Select><Button variant="outline" size="icon" aria-label="Refresh analytics" onClick={() => setReload((value) => value + 1)}><RotateCw className="size-4" /></Button></div></div>
      {loading ? <div aria-label="Loading analytics" aria-busy="true" className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-24 rounded-sm" />)}<Skeleton className="h-72 rounded-sm sm:col-span-2" /><Skeleton className="h-72 rounded-sm sm:col-span-2" /></div> : error ? <div role="alert" className="mt-5 flex items-center justify-between gap-4 rounded-sm border border-danger-border bg-danger-bg p-4 text-danger"><span className="flex items-center gap-2 text-body-sm"><CircleAlert className="size-4" />{error}</span><Button variant="outline" onClick={() => setReload((value) => value + 1)}>Try again</Button></div> : snapshot && <>
        <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{stats.map(([label, value]) => <div key={label} className="rounded-sm border border-default bg-surface px-4 py-4"><dt className="text-body-sm text-secondary">{label}</dt><dd className="mt-2 font-heading text-stat font-semibold tabular-nums">{typeof value === 'number' ? value.toLocaleString() : '—'}</dd></div>)}{revenue.map((item) => <div key={item.currency} className="rounded-sm border border-default bg-surface px-4 py-4"><dt className="text-body-sm text-secondary">{role === 'buyer' ? 'Verified spending' : 'Verified revenue'} · {item.currency}</dt><dd className="mt-2 font-heading text-stat font-semibold tabular-nums">{formatMoney(item.amountMinor, item.currency)}</dd></div>)}{revenue.length === 0 && <div className="rounded-sm border border-default bg-surface px-4 py-4"><dt className="text-body-sm text-secondary">{role === 'buyer' ? 'Verified spending' : 'Verified revenue'}</dt><dd className="mt-2 text-body-sm text-secondary">No verified paid activity in this period.</dd></div>}</dl>
        <div className="mt-4 grid gap-4 lg:grid-cols-2"><section className="rounded-sm border border-default bg-surface p-5" aria-labelledby={`${role}-distribution-heading`}><h3 id={`${role}-distribution-heading`} className="flex items-center gap-2 font-heading text-h4 font-semibold"><ChartNoAxesColumnIncreasing className="size-4 text-secondary" />{role === 'seller' ? 'Products by status' : 'Orders by status'}</h3><PieChart data={distribution} /></section><section className="rounded-sm border border-default bg-surface p-5" aria-labelledby={`${role}-trend-heading`}><div className="flex flex-wrap items-center justify-between gap-2"><h3 id={`${role}-trend-heading`} className="flex items-center gap-2 font-heading text-h4 font-semibold"><Activity className="size-4 text-secondary" />{role === 'buyer' ? 'Spending over time' : role === 'seller' ? 'Verified sales over time' : 'Platform activity over time'}</h3><div className="flex gap-2">{role === 'admin' && <Select value={metric} onValueChange={(value) => setMetric(value as Metric)}><SelectTrigger aria-label="Platform trend metric" className="h-9 w-32"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="orders">Orders</SelectItem><SelectItem value="revenue">Revenue</SelectItem></SelectContent></Select>}{metric === 'revenue' && currencies.length > 1 && <Select value={activeCurrency ?? undefined} onValueChange={setCurrency}><SelectTrigger aria-label="Revenue currency" className="h-9 w-28"><SelectValue /></SelectTrigger><SelectContent>{currencies.map((code) => <SelectItem key={code} value={code}>{code}</SelectItem>)}</SelectContent></Select>}</div></div><LineChart data={metric === 'revenue' && activeCurrency === null ? [] : trend} metric={metric} currency={activeCurrency} /></section></div>
        {role === 'admin' && snapshot.adminAnalytics && <div className="mt-4 grid gap-4 lg:grid-cols-2"><CountChart title="User growth" data={snapshot.adminAnalytics.userGrowth} /><CountChart title="New seller applications" data={snapshot.adminAnalytics.sellerApplications} /><CountChart title="Product creation" data={snapshot.adminAnalytics.productCreation} /><section className="rounded-sm border border-default bg-surface p-5"><h3 className="font-heading text-h4 font-semibold">Seller subscriptions by plan</h3><PieChart data={snapshot.adminAnalytics.subscriptionsByPlan} /></section><section className="rounded-sm border border-default bg-surface p-5"><h3 className="font-heading text-h4 font-semibold">Active vs expired subscriptions</h3><PieChart data={snapshot.adminAnalytics.subscriptionState} /></section></div>}
      </>}
    </section>
  );
}
