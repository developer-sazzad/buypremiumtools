'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  DollarSign, ShoppingBag, Users, Sparkles, ArrowUpRight, Plus, CreditCard, MessageSquare,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { apiFetch } from '@/lib/api/client';
import { formatDate, formatPrice } from '@/lib/utils/format';
import { StatCard, StatusBadge } from '@/components/ui/DashboardUI';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/admin/overview')
      .then((r) => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="card p-6 h-32 animate-pulse bg-zinc-100/70 dark:bg-zinc-900/60" />
        ))}
      </div>
    );
  }

  const k = data?.kpis || {
    totalRevenue: 0, totalOrders: 0, totalCustomers: 0, totalProducts: 0,
    pendingOrders: 0, completedOrders: 0, failedPayments: 0, activeSubscriptions: 0,
  };

  return (
    <div className="space-y-6">
      {/* Header + Quick Action Pills */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Dashboard Overview
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Real-time store revenue, orders, subscriptions, and catalog performance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 text-sm font-semibold shadow-sm shadow-orange-500/20 transition-all hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4" /> Add Product
          </Link>
          <Link
            href="/admin/payments"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-orange-400 px-3.5 py-2 text-sm font-semibold transition-all hover:-translate-y-0.5"
          >
            <CreditCard className="h-4 w-4 text-blue-500" /> Payments
          </Link>
          <Link
            href="/admin/live-chat"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-orange-400 px-3.5 py-2 text-sm font-semibold transition-all hover:-translate-y-0.5"
          >
            <MessageSquare className="h-4 w-4 text-emerald-500" /> Support &amp; Chat
          </Link>
        </div>
      </div>

      {/* Animated KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Verified Revenue" value={formatPrice(k.totalRevenue)} icon={DollarSign} tone="emerald" subtext="Paid & verified orders" />
        <StatCard label="Total Orders" value={k.totalOrders} icon={ShoppingBag} tone="blue" subtext={`${k.completedOrders} completed • ${k.pendingOrders} pending`} />
        <StatCard label="Users & Customers" value={k.totalCustomers} icon={Users} tone="indigo" subtext="Registered accounts" />
        <StatCard label="Active Subscriptions" value={k.activeSubscriptions} icon={Sparkles} tone="amber" subtext={`${k.totalProducts} products in catalog`} />
      </div>

      {/* Revenue Area Chart */}
      <div className="card p-6 transition-all duration-200 hover:shadow-md">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">7-Day Verified Revenue Trend</h2>
            <p className="text-xs text-zinc-500">Daily verified sales volume across all payment methods</p>
          </div>
          <Link href="/admin/analytics" className="inline-flex items-center gap-1 text-xs font-semibold text-orange-500 hover:underline">
            Full Analytics <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data?.salesChart || []}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f97316" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" opacity={0.4} />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #e4e4e7',
                  boxShadow: '0 10px 25px rgba(0,0,0,0.08)',
                }}
              />
              <Area type="monotone" dataKey="revenue" stroke="#f97316" strokeWidth={2.5} fill="url(#revGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Grid: Recent Orders + Best-Selling Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 card p-5 space-y-3 transition-all duration-200 hover:shadow-md">
          <div className="flex justify-between items-center pb-2 border-b border-zinc-100 dark:border-zinc-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Recent Orders</h2>
            <Link href="/admin/orders" className="inline-flex items-center gap-1 text-xs font-semibold text-orange-500 hover:underline">
              Manage All <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-sm">
            {(data?.recentOrders || []).map((o) => (
              <div
                key={o.id}
                className="py-3 px-2 -mx-2 rounded-xl flex items-center justify-between gap-2 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
              >
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 dark:text-white">{o.order_number}</p>
                  <p className="text-xs text-zinc-500 truncate">{o.customer_name} • {formatDate(o.created_at)}</p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <StatusBadge status={o.payment_status} />
                  <span className="font-extrabold text-blue-600 dark:text-blue-400">{formatPrice(o.total_amount)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 card p-5 space-y-3 transition-all duration-200 hover:shadow-md">
          <div className="flex justify-between items-center pb-2 border-b border-zinc-100 dark:border-zinc-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Best-Selling Products</h2>
            <Link href="/admin/products" className="inline-flex items-center gap-1 text-xs font-semibold text-orange-500 hover:underline">
              Catalog <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-sm">
            {(data?.topProducts || []).map((p, idx) => (
              <div
                key={p.id}
                className="py-3 px-2 -mx-2 rounded-xl flex items-center justify-between gap-3 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="h-6 w-6 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-bold flex items-center justify-center shrink-0 text-zinc-600 dark:text-zinc-300">
                    {idx + 1}
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-zinc-200 truncate">{p.title}</span>
                </div>
                <span className="shrink-0 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 px-2.5 py-0.5 text-xs font-bold">
                  {p.sales_count || 0} sales
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
