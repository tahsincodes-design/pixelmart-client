"use client";

import { useEffect, useMemo, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { Activity, ChartNoAxesColumnIncreasing, CircleAlert, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { getAnalytics } from '@/lib/api/analytics';
import { formatMoney } from '@/lib/format';
import { ApiError } from '@/lib/api';
import type { AnalyticsInterval, AnalyticsRole, AnalyticsSnapshot } from '@/types/analytics';

const COLORS = ['#D4B67B', '#D7A89C', '#8C2D34', '#2A5C3F', '#9B7750', '#6E8191'];
type Metric = 'orders' | 'revenue';

function NumberTicker({ value, formatter = (number: number) => Math.round(number).toLocaleString('en-US') }: { value: number; formatter?: (value: number) => string }) {
  const source = useMotionValue(0);
  const spring = useSpring(source, { stiffness: 90, damping: 24, mass: 0.7 });
  const display = useTransform(spring, (latest) => formatter(latest));
  useEffect(() => { source.set(value); }, [source, value]);
  return <motion.span>{display}</motion.span>;
}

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
  const circumference = 2 * Math.PI * 50;
  const segments = data.map((row, index) => {
    const length = total === 0 ? 0 : row.count / total * circumference;
    const offset = data.slice(0, index).reduce((sum, item) => sum + item.count, 0);
    return { row, length, offset, color: COLORS[index % COLORS.length] };
  });
  return (
    <div className="flex min-h-40 flex-col items-center justify-center gap-4 sm:flex-row sm:justify-around">
      <div role="img" aria-label={total === 0 ? 'No records to show' : `Distribution chart showing ${total} records`} className="relative size-36 shrink-0">
        <svg viewBox="0 0 120 120" className="size-full -rotate-90 overflow-visible">
          <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(215,168,156,0.12)" strokeWidth="8" />
          {segments.map(({ row, length, offset, color }) => <circle key={row.label} cx="60" cy="60" r="50" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${Math.max(0, length - 2)} ${circumference}`} strokeDashoffset={-offset} />)}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-2xl font-semibold tabular-nums text-[#D4B67B]">{total}</span>
          <span className="text-[10px] uppercase tracking-wider text-[#BA8F84]">total</span>
        </div>
      </div>
      <ul className="flex max-w-[260px] flex-wrap justify-center gap-1.5 text-[11px] sm:justify-start">
        {data.map((row, index) => <li key={row.label} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[#0E1E2F]/70 px-2 py-1"><span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} /><span className="text-[#D7A89C]">{row.label}</span><span className="font-mono tabular-nums text-[#E4CCA0]">{row.count}</span></li>)}
        {data.length === 0 && <li className="text-[#BA8F84]">No records in this period.</li>}
      </ul>
    </div>
  );
}

function LineChart({ data, metric, currency }: { data: AnalyticsSnapshot['trend']; metric: Metric; currency: string | null }) {
  const values = data.map((point) => metric === 'orders' ? point.orderCount : point.revenue.find((row) => row.currency === currency)?.amountMinor ?? 0);
  const max = Math.max(1, ...values);
  const coords = values.map((value, index) => ({ x: data.length < 2 ? 280 : 28 + index * 504 / (data.length - 1), y: 145 - value / max * 112 }));
  const path = coords.map((point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`;
    const previous = coords[index - 1]!;
    const before = coords[Math.max(0, index - 2)]!;
    const next = coords[Math.min(coords.length - 1, index + 1)]!;
    const c1x = previous.x + (point.x - before.x) / 6;
    const c1y = previous.y + (point.y - before.y) / 6;
    const c2x = point.x - (next.x - previous.x) / 6;
    const c2y = point.y - (next.y - previous.y) / 6;
    return `C ${c1x} ${c1y}, ${c2x} ${c2y}, ${point.x} ${point.y}`;
  }).join(' ');
  const areaPath = coords.length > 0 ? `${path} L ${coords.at(-1)!.x} 152 L ${coords[0]!.x} 152 Z` : '';
  const formatter = new Intl.DateTimeFormat('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });
  const [hovered, setHovered] = useState<{ x: number; y: number; text: string } | null>(null);
  return data.length === 0 ? <div className="flex min-h-48 items-center justify-center text-body-sm text-secondary">No verified activity in this period.</div> : (
    <div className="relative">
      <svg viewBox="0 0 560 180" role="img" aria-label={metric === 'orders' ? 'Orders over time' : `Verified revenue in ${currency ?? 'available currencies'} over time`} onMouseLeave={() => setHovered(null)} className="h-44 w-full overflow-visible">
        <defs><linearGradient id="seller-sales-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#D4B67B" stopOpacity="0.28" /><stop offset="100%" stopColor="#D4B67B" stopOpacity="0" /></linearGradient></defs>
        {[30, 70, 110, 150].map((y) => <line key={y} x1="24" x2="536" y1={y} y2={y} stroke="rgba(215,168,156,0.12)" strokeDasharray="4 6" />)}
        <path d={areaPath} fill="url(#seller-sales-area)" />
        <path className="pm-analytics-line" d={path} fill="none" stroke="#D4B67B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" filter="drop-shadow(0 0 5px rgba(212,182,123,0.38))" />
        {values.map((value, index) => {
          const point = coords[index]!;
          const text = `${formatter.format(new Date(data[index]?.period ?? ''))} · ${metric === 'orders' || currency === null ? value.toLocaleString() : formatMoney(value, currency)}`;
          return <circle key={`${data[index]?.period}-${index}`} cx={point.x} cy={point.y} r="4" fill="#D4B67B" stroke="#102235" strokeWidth="2" tabIndex={0} onMouseEnter={() => setHovered({ ...point, text })} onFocus={() => setHovered({ ...point, text })} onBlur={() => setHovered(null)}><title>{text}</title></circle>;
        })}
      </svg>
      {hovered && <div role="status" className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-[var(--border-gold)] bg-[#0E1E2F] px-2.5 py-1.5 font-mono text-[10px] text-[#E4CCA0] shadow-xl" style={{ left: `${hovered.x / 560 * 100}%`, top: `${hovered.y / 180 * 100}%` }}>{hovered.text}</div>}
      <div className="flex justify-between gap-2 font-mono text-[10px] text-[#BA8F84]"><span>{formatter.format(new Date(data[0]?.period ?? ''))}</span><span>{formatter.format(new Date(data.at(-1)?.period ?? ''))}</span></div>
    </div>
  );
}

function CountChart({ title, data }: { title: string; data: Array<{ period: string; count: number }> }) {
  if (data.length === 0) return <section className="rounded-xl border border-[var(--border)] pm-dark-chrome bg-[#102235]/90 p-4"><h3 className="font-heading text-sm font-semibold text-[var(--foreground)]">{title}</h3><div className="flex min-h-40 items-center justify-center text-body-sm text-secondary">No records in this period.</div></section>;
  const max = Math.max(1, ...data.map((point) => point.count));
  const points = data.map((point, index) => `${data.length === 1 ? 280 : 24 + index * 512 / (data.length - 1)},${142 - point.count / max * 108}`).join(' ');
  const dateFormatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
  return <section className="rounded-xl border border-[var(--border)] pm-dark-chrome bg-[#102235]/90 p-4"><h3 className="font-heading text-sm font-semibold text-[var(--foreground)]">{title}</h3><svg viewBox="0 0 560 164" role="img" aria-label={`${title} over time`} className="mt-3 h-40 w-full overflow-visible">{[34, 70, 106, 142].map((y) => <line key={y} x1="20" x2="540" y1={y} y2={y} stroke="var(--pm-chart-grid)" strokeDasharray="3 5" />)}<polyline className="pm-analytics-line" points={points} fill="none" stroke="var(--pm-chart-2)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />{data.map((point, index) => <circle key={point.period} cx={data.length === 1 ? 280 : 24 + index * 512 / (data.length - 1)} cy={142 - point.count / max * 108} r="3" fill="var(--pm-chart-2)"><title>{dateFormatter.format(new Date(point.period))}: {point.count}</title></circle>)}</svg><div className="flex justify-between text-meta text-muted-foreground"><span>{dateFormatter.format(new Date(data[0]!.period))}</span><span>{dateFormatter.format(new Date(data.at(-1)!.period))}</span></div></section>;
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
  const stats = role === 'buyer' ? [['Total orders', snapshot?.summary.totalOrders], ['Completed orders', snapshot?.summary.completedOrders], ['Pending orders', snapshot?.summary.pendingOrders]] : [['Users', snapshot?.summary.users], ['Buyers', snapshot?.summary.buyers], ['Sellers', snapshot?.summary.sellers], ['Products', snapshot?.summary.products], ['Orders', snapshot?.summary.orders], ['New seller applications', snapshot?.summary.newSellerApplications], ['Active subscriptions', snapshot?.summary.activeSubscriptions], ['Expired subscriptions', snapshot?.summary.expiredSubscriptions]];
  const sellerStats: Array<{ label: string; value: number | undefined }> = [
    { label: 'Products', value: snapshot?.summary.totalProducts },
    { label: 'Active products', value: snapshot?.summary.activeProducts },
    { label: 'Verified orders', value: snapshot?.summary.orders },
  ];
  const revenue = snapshot?.summary.verifiedRevenue ?? [];
  const distribution = role === 'admin' ? snapshot?.distribution.map((row) => ({ ...row, label: ({ pending: 'Pending', paid: 'Paid', failed: 'Failed', expired: 'Expired' } as Record<string, string>)[row.label] ?? row.label })) ?? [] : snapshot?.distribution ?? [];
  return (
    <section aria-labelledby={`${role}-analytics-heading`} className="mt-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs text-secondary">From recorded activity</p>
          <h2 id={`${role}-analytics-heading`} className="mt-1 font-heading text-xl font-semibold text-[var(--foreground)]">Analytics</h2>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Select value={rangeDays} onValueChange={setRangeDays}>
            <SelectTrigger aria-label="Analytics date range" className="h-8 w-32 rounded-lg border-[var(--border)] bg-[#102235]/80 text-xs text-[#D7A89C]"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="30">Past 30 days</SelectItem><SelectItem value="90">Past 90 days</SelectItem><SelectItem value="365">Past year</SelectItem><SelectItem value="1825">Past 5 years</SelectItem></SelectContent>
          </Select>
          <Select value={interval} onValueChange={(value) => setInterval(value as AnalyticsInterval)}>
            <SelectTrigger aria-label="Analytics time interval" className="h-8 w-28 rounded-lg border-[var(--border)] bg-[#102235]/80 text-xs text-[#D7A89C]"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="day">Daily</SelectItem><SelectItem value="week">Weekly</SelectItem><SelectItem value="month">Monthly</SelectItem><SelectItem value="year">Yearly</SelectItem></SelectContent>
          </Select>
          <Button variant="outline" size="icon" aria-label="Refresh analytics" onClick={() => setReload((value) => value + 1)} className="size-8 rounded-lg border-[var(--border)] bg-[#102235]/80 text-[#D7A89C] hover:border-[var(--border-gold)] hover:bg-[#162E47]"><RotateCw className="size-3.5" /></Button>
        </div>
      </div>
      {loading ? (
        <div aria-label="Loading analytics" aria-busy="true">
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-20 rounded-xl border border-[var(--border)] pm-dark-chrome bg-[#102235]/90" />)}</div>
          <div className="mt-3 grid gap-3 lg:grid-cols-2"><Skeleton className="h-56 rounded-xl border border-[var(--border)] pm-dark-chrome bg-[#102235]/90" /><Skeleton className="h-56 rounded-xl border border-[var(--border)] pm-dark-chrome bg-[#102235]/90" /></div>
        </div>
      ) : error ? (
        <div role="alert" className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-danger-border bg-danger-bg p-4 text-danger"><span className="flex items-center gap-2 text-body-sm"><CircleAlert className="size-4" />{error}</span><Button variant="outline" onClick={() => setReload((value) => value + 1)}>Try again</Button></div>
      ) : snapshot && <>
        {role === 'seller' ? (
          <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {sellerStats.map(({ label, value }, index) => <div key={label} data-accent={index % 2 === 0 ? 'gold' : 'blush'} className="seller-kpi-card relative overflow-hidden rounded-xl border border-[var(--border)] pm-dark-chrome bg-[#102235]/90 p-3.5 sm:p-4"><dt className="text-[11px] uppercase tracking-wider text-[#D7A89C]">{label}</dt><dd className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#E4CCA0] sm:text-2xl">{typeof value === 'number' ? <NumberTicker value={value} /> : '—'}</dd></div>)}
            <div data-accent="gold" className="seller-kpi-card relative overflow-hidden rounded-xl border border-[var(--border)] pm-dark-chrome bg-[#102235]/90 p-3.5 sm:p-4"><dt className="text-[11px] uppercase tracking-wider text-[#D7A89C]">Verified revenue</dt><dd className="mt-1.5 space-y-1 font-mono text-sm font-semibold tabular-nums text-[#E4CCA0]">{revenue.length > 0 ? revenue.map((item) => <div key={item.currency}><NumberTicker value={item.amountMinor} formatter={(value) => formatMoney(value, item.currency)} /></div>) : <span className="text-xs font-normal text-[#BA8F84]">No verified paid activity</span>}</dd></div>
          </dl>
        ) : (
          <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{stats.map(([label, value]) => <div key={label} className="rounded-xl border border-default bg-surface p-4"><dt className="text-body-sm text-secondary">{label}</dt><dd className="mt-2 font-heading text-stat font-semibold tabular-nums">{typeof value === 'number' ? value.toLocaleString() : '—'}</dd></div>)}{revenue.map((item) => <div key={item.currency} className="rounded-xl border border-default bg-surface p-4"><dt className="text-body-sm text-secondary">{role === 'buyer' ? 'Verified spending' : 'Verified revenue'} · {item.currency}</dt><dd className="mt-2 font-heading text-stat font-semibold tabular-nums">{formatMoney(item.amountMinor, item.currency)}</dd></div>)}{revenue.length === 0 && <div className="rounded-xl border border-default bg-surface p-4"><dt className="text-body-sm text-secondary">{role === 'buyer' ? 'Verified spending' : 'Verified revenue'}</dt><dd className="mt-2 text-body-sm text-secondary">No verified paid activity in this period.</dd></div>}</dl>
        )}
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <section className="rounded-xl border border-[var(--border)] pm-dark-chrome bg-[#102235]/90 p-4" aria-labelledby={`${role}-distribution-heading`}><h3 id={`${role}-distribution-heading`} className="flex items-center gap-2 font-heading text-sm font-semibold text-[#E4CCA0]"><ChartNoAxesColumnIncreasing className="size-4 text-[#D7A89C]" />{role === 'seller' ? 'Products by status' : 'Orders by status'}</h3><PieChart data={distribution} /></section>
          <section className="rounded-xl border border-[var(--border)] pm-dark-chrome bg-[#102235]/90 p-4" aria-labelledby={`${role}-trend-heading`}><div className="flex flex-wrap items-center justify-between gap-2"><h3 id={`${role}-trend-heading`} className="flex items-center gap-2 font-heading text-sm font-semibold text-[#E4CCA0]"><Activity className="size-4 text-[#D7A89C]" />{role === 'buyer' ? 'Spending over time' : role === 'seller' ? 'Verified sales over time' : 'Platform activity over time'}</h3><div className="flex gap-2">{role === 'admin' && <Select value={metric} onValueChange={(value) => setMetric(value as Metric)}><SelectTrigger aria-label="Platform trend metric" className="h-8 w-28 rounded-lg border-[var(--border)] bg-[#0E1E2F] text-xs text-[#E4CCA0]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="orders">Orders</SelectItem><SelectItem value="revenue">Revenue</SelectItem></SelectContent></Select>}{metric === 'revenue' && currencies.length > 1 && <Select value={activeCurrency ?? undefined} onValueChange={setCurrency}><SelectTrigger aria-label="Revenue currency" className="h-8 w-24 rounded-lg border-[var(--border)] bg-[#0E1E2F] text-xs text-[#E4CCA0]"><SelectValue /></SelectTrigger><SelectContent>{currencies.map((code) => <SelectItem key={code} value={code}>{code}</SelectItem>)}</SelectContent></Select>}</div></div><LineChart data={metric === 'revenue' && activeCurrency === null ? [] : trend} metric={metric} currency={activeCurrency} /></section>
        </div>
        {role === 'admin' && snapshot.adminAnalytics && <div className="mt-4 grid gap-3 lg:grid-cols-2"><CountChart title="User growth" data={snapshot.adminAnalytics.userGrowth} /><CountChart title="New seller applications" data={snapshot.adminAnalytics.sellerApplications} /><CountChart title="Product creation" data={snapshot.adminAnalytics.productCreation} /><section className="rounded-xl border border-[var(--border)] pm-dark-chrome bg-[#102235]/90 p-4"><h3 className="font-heading text-sm font-semibold text-[#E4CCA0]">Seller subscriptions by plan</h3><PieChart data={snapshot.adminAnalytics.subscriptionsByPlan} /></section><section className="rounded-xl border border-[var(--border)] pm-dark-chrome bg-[#102235]/90 p-4"><h3 className="font-heading text-sm font-semibold text-[#E4CCA0]">Active vs expired subscriptions</h3><PieChart data={snapshot.adminAnalytics.subscriptionState} /></section></div>}
      </>}
    </section>
  );
}
