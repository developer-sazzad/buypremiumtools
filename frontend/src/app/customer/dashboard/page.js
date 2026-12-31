'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShoppingBag, CheckCircle2, Sparkles, Download } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { formatDate, formatPrice } from '@/lib/utils/format';
import { useApp } from '@/contexts/AppContext';
import { StatCard, StatusBadge } from '@/components/ui/DashboardUI';

export default function CustomerDashboardPage() {
  const { user } = useApp();
  const [data, setData] = useState(null);

  useEffect(() => {
    apiFetch('/users/overview').then((r) => setData(r.data)).catch(() => {});
  }, []);

  const stats = data?.stats || { totalOrders: 0, completedOrders: 0, activeSubscriptions: 0, availableDownloads: 0 };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Welcome back, {user?.full_name || 'Customer'}!</h1>
        <p className="text-xs text-slate-500 mt-1">Manage your orders, downloads, license keys, and AI subscriptions.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Orders" value={stats.totalOrders} icon={ShoppingBag} tone="blue" />
        <StatCard label="Completed Orders" value={stats.completedOrders} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Active Subscriptions" value={stats.activeSubscriptions} icon={Sparkles} tone="indigo" />
        <StatCard label="Available Downloads" value={stats.availableDownloads} icon={Download} tone="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Recent Orders</h2>
            <Link href="/customer/orders" className="text-xs font-semibold text-blue-600 hover:underline">View All</Link>
          </div>
          {!data?.recentOrders?.length ? (
            <p className="text-xs text-slate-500 py-6 text-center">No orders yet. Visit the shop to get started.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentOrders.map((o) => (
                <Link key={o.id} href={`/customer/orders/${o.id}`} className="py-3 flex items-center justify-between hover:bg-slate-50 px-2 rounded-lg transition">
                  <div>
                    <p className="text-xs font-bold text-slate-900">{o.order_number}</p>
                    <p className="text-[11px] text-slate-400">{formatDate(o.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={o.status} />
                    <span className="text-xs font-extrabold text-blue-600">{formatPrice(o.total_amount)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 card p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Recent Notifications</h2>
          {!data?.recentNotifications?.length ? (
            <p className="text-xs text-slate-500 py-6 text-center">No recent notifications.</p>
          ) : (
            <ul className="space-y-3">
              {data.recentNotifications.slice(0, 5).map((n) => (
                <li key={n.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                  <p className="font-bold text-slate-800">{n.title}</p>
                  <p className="text-slate-500 mt-0.5">{n.message}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
