'use client';

import { useState } from 'react';
import { Search, Package } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { formatPrice } from '@/lib/utils/format';

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const qs = new URLSearchParams({ order_number: orderNumber.trim(), email: email.trim() });
      const res = await apiFetch(`/orders/track?${qs.toString()}`);
      setResult(res.data);
    } catch (err) {
      setError(err.message || 'Order not found');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 space-y-6">
      <div className="card p-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><Package className="h-5 w-5" /></div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Track Your Digital Order</h1>
            <p className="text-xs text-slate-500">Enter your order number and checkout email.</p>
          </div>
        </div>
        <form onSubmit={handleTrack} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input required value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} placeholder="BPT-20261208-XXXXX" className="input-field uppercase" />
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="input-field" />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5"><Search className="h-4 w-4" /> {loading ? 'Searching...' : 'Track Order'}</button>
        </form>
        {error && <div className="mt-4 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">{error}</div>}
      </div>

      {result && (
        <div className="card p-6 space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-slate-100">
            <span className="font-extrabold text-slate-900">{result.order_number}</span>
            <span className="rounded-full bg-blue-50 text-blue-700 px-3 py-1 text-xs font-bold uppercase">{result.status} • {result.payment_status}</span>
          </div>
          <ul className="divide-y divide-slate-100 text-sm">
            {(result.order_items || []).map((item, i) => (
              <li key={i} className="py-2 flex justify-between">
                <span>{item.product_title} × {item.quantity}</span>
                <span className="font-bold">{formatPrice(item.line_total)}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between pt-3 border-t border-slate-100 font-extrabold">
            <span>Total</span><span className="text-blue-600">{formatPrice(result.total_amount)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
