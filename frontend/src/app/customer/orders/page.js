'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShoppingBag, Search, RefreshCw } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { formatDate, formatPrice } from '@/lib/utils/format';
import { EmptyState, StatusBadge } from '@/components/ui/DashboardUI';

export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const qs = search ? `?search=${encodeURIComponent(search)}` : '';
      const res = await apiFetch(`/orders${qs}`);
      setOrders(res.data || []);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="card p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">My Orders</h1>
          <p className="text-xs text-slate-400">{orders.length} order(s)</p>
        </div>
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} placeholder="Search order ID..." className="input-field pl-9 py-2 text-xs" />
          </div>
          <button onClick={load} className="btn-secondary py-2 text-xs"><RefreshCw className="h-3.5 w-3.5" /> Refresh</button>
        </div>
      </div>

      {loading ? (
        <p className="text-xs text-slate-500 py-8 text-center">Loading your orders...</p>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No orders yet"
          description="Orders you place will appear here with instant download & license status."
          action={<Link href="/shop" className="btn-primary">Browse Shop</Link>}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500">
                <th className="py-3 font-semibold">Order #</th>
                <th className="py-3 font-semibold">Date</th>
                <th className="py-3 font-semibold">Payment</th>
                <th className="py-3 font-semibold">Status</th>
                <th className="py-3 font-semibold text-right">Total</th>
                <th className="py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50">
                  <td className="py-3.5 font-bold text-slate-900">{o.order_number}</td>
                  <td className="py-3.5 text-slate-500">{formatDate(o.created_at)}</td>
                  <td className="py-3.5"><StatusBadge status={o.payment_status} /></td>
                  <td className="py-3.5"><StatusBadge status={o.status} /></td>
                  <td className="py-3.5 font-extrabold text-blue-600 text-right">{formatPrice(o.total_amount)}</td>
                  <td className="py-3.5 text-right"><Link href={`/customer/orders/${o.id}`} className="font-bold text-blue-600 hover:underline">Details</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
