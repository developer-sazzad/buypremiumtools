'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Download, KeyRound, Sparkles } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { formatDate, formatPrice } from '@/lib/utils/format';
import { StatusBadge } from '@/components/ui/DashboardUI';

export default function CustomerOrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);

  useEffect(() => {
    if (id) apiFetch(`/orders/${id}`).then((r) => setOrder(r.data)).catch(() => {});
  }, [id]);

  if (!order) return <div className="card p-8 text-center text-xs text-slate-500">Loading order details...</div>;

  return (
    <div className="space-y-5">
      <Link href="/customer/orders" className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to My Orders
      </Link>
      <div className="card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Order {order.order_number}</h1>
            <p className="text-xs text-slate-500">Placed on {formatDate(order.created_at)} • Method: {order.payment_method}</p>
          </div>
          <div className="flex gap-2">
            <StatusBadge status={order.payment_status} />
            <StatusBadge status={order.status} />
          </div>
        </div>
        <div className="divide-y divide-slate-100">
          {(order.order_items || []).map((item) => (
            <div key={item.id} className="py-3 flex items-center justify-between text-sm">
              <div>
                <p className="font-bold text-slate-900">{item.product_title}</p>
                <p className="text-xs text-slate-500">{item.variation_name ? `${item.variation_name} • ` : ''}Qty: {item.quantity}</p>
              </div>
              <span className="font-bold text-slate-900">{formatPrice(item.line_total)}</span>
            </div>
          ))}
        </div>
        <div className="pt-4 border-t border-slate-100 flex justify-end font-extrabold text-base text-blue-600">
          Total: {formatPrice(order.total_amount)}
        </div>
        {order.payment_status === 'paid' && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-900">
            <span className="font-semibold">Payment verified! Access your digital products:</span>
            <div className="flex gap-2">
              <Link href="/customer/downloads" className="btn-primary py-1.5 text-xs"><Download className="h-3.5 w-3.5" /> Downloads</Link>
              <Link href="/customer/licenses" className="btn-secondary py-1.5 text-xs"><KeyRound className="h-3.5 w-3.5" /> Licenses</Link>
              <Link href="/customer/subscriptions" className="btn-secondary py-1.5 text-xs"><Sparkles className="h-3.5 w-3.5" /> Subscriptions</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
