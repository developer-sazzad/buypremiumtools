'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart, Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { formatPrice } from '@/lib/utils/format';
import { useApp } from '@/contexts/AppContext';
import { EmptyState } from '@/components/ui/DashboardUI';

export default function CustomerWishlistPage() {
  const { notify } = useApp();
  const [items, setItems] = useState([]);

  const load = () => apiFetch('/wishlist').then((r) => setItems(r.data || [])).catch(() => {});
  useEffect(() => { load(); }, []);

  const remove = async (productId) => {
    await apiFetch('/wishlist/toggle', { method: 'POST', body: JSON.stringify({ product_id: productId }) });
    notify('Removed from wishlist');
    load();
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-slate-900">My Wishlist</h1>
      {items.length === 0 ? (
        <EmptyState icon={Heart} title="Your wishlist is empty" description="Save products from the storefront to keep track of them here." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((w) => (
            <div key={w.id} className="card p-4 flex flex-col justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-900">{w.product?.title}</p>
                <p className="text-sm font-extrabold text-blue-600 mt-1">{formatPrice(w.product?.sale_price ?? w.product?.regular_price)}</p>
              </div>
              <div className="flex gap-2">
                <Link href={`/product/${w.product?.slug}`} className="btn-primary flex-1 text-xs py-1.5">View Product</Link>
                <button onClick={() => remove(w.product?.id)} className="btn-secondary p-2 text-rose-600"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
