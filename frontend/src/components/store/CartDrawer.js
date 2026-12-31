'use client';

import Link from 'next/link';
import { X, ShoppingBag, Trash2, Plus, Minus, ArrowRight } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { formatPrice } from '@/lib/utils/format';

export default function CartDrawer() {
  const { cart, cartDrawerOpen, setCartDrawerOpen, updateCartItem, removeCartItem, cartLoading } = useApp();
  if (!cartDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs" onClick={() => setCartDrawerOpen(false)} />
      <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">Shopping Cart</h2>
          <button onClick={() => setCartDrawerOpen(false)} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900">
            <X className="h-4 w-4" /> Close
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {!cart.items || cart.items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="h-16 w-16 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-4">
                <ShoppingBag className="h-8 w-8" />
              </div>
              <p className="text-sm font-semibold text-slate-800 mb-1">No products in the cart.</p>
              <p className="text-xs text-slate-500 mb-6">Explore AI subscriptions, WordPress assets & license keys.</p>
              <Link href="/shop" onClick={() => setCartDrawerOpen(false)} className="btn-primary">Return To Shop</Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {cart.items.map((item) => (
                <li key={item.id} className="flex gap-3.5 rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                  <img
                    src={item.thumbnail_url || 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=200&q=80'}
                    alt={item.product_title}
                    className="h-16 w-16 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <Link href={`/product/${item.product_slug}`} onClick={() => setCartDrawerOpen(false)} className="text-sm font-semibold text-slate-900 hover:text-blue-600 line-clamp-1">
                      {item.product_title}
                    </Link>
                    {item.variation_name && <p className="text-xs text-slate-500 mt-0.5">{item.variation_name}</p>}
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
                        <button disabled={cartLoading} onClick={() => updateCartItem(item.id, item.quantity - 1)} className="p-2 text-slate-600"><Minus className="h-3 w-3" /></button>
                        <span className="px-4 text-xs font-semibold">{item.quantity}</span>
                        <button disabled={cartLoading} onClick={() => updateCartItem(item.id, item.quantity + 1)} className="p-2 text-slate-600"><Plus className="h-3 w-3" /></button>
                      </div>
                      <span className="text-sm font-bold text-blue-600">{formatPrice(item.line_total)}</span>
                    </div>
                  </div>
                  <button disabled={cartLoading} onClick={() => removeCartItem(item.id)} className="text-slate-400 hover:text-red-500 self-start p-1">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.items && cart.items.length > 0 && (
          <div className="border-t border-slate-100 p-6 space-y-4 bg-slate-50/70">
            <div className="flex justify-between text-base font-bold text-slate-900">
              <span>Total</span>
              <span className="text-blue-600">{formatPrice(cart.total_amount)}</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Link href="/cart" onClick={() => setCartDrawerOpen(false)} className="btn-secondary w-full">View Cart</Link>
              <Link href="/checkout" onClick={() => setCartDrawerOpen(false)} className="btn-primary w-full">Checkout <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
