'use client';

import Link from 'next/link';
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { formatPrice } from '@/lib/utils/format';

export default function CartPage() {
  const { cart, updateCartItem, removeCartItem, clearCart, cartLoading } = useApp();

  return (
    <div className="max-w-[1420px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-extrabold text-slate-900 mb-6">Shopping Cart</h1>

      {!cart.items || cart.items.length === 0 ? (
        <div className="card p-14 text-center">
          <ShoppingBag className="h-12 w-12 text-slate-300 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900">Your cart is empty</h2>
          <p className="text-sm text-slate-500 mt-1 mb-6">Browse our AI subscriptions, WordPress themes, plugins, and software keys.</p>
          <Link href="/shop" className="btn-primary">Browse Shop</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 card overflow-hidden">
            <div className="divide-y divide-slate-100">
              {cart.items.map((item) => (
                <div key={item.id} className="p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <img src={item.thumbnail_url || 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=200'} alt={item.product_title} className="h-20 w-20 rounded-xl object-cover border border-slate-200 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <Link href={`/product/${item.product_slug}`} className="text-sm font-bold text-slate-900 hover:text-blue-600">{item.product_title}</Link>
                    {item.variation_name && <p className="text-xs text-slate-500 mt-0.5">{item.variation_name}</p>}
                    <p className="text-xs font-semibold text-blue-600 mt-1">{formatPrice(item.unit_price)} each</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="inline-flex items-center rounded-xl border border-slate-200">
                      <button disabled={cartLoading} onClick={() => updateCartItem(item.id, item.quantity - 1)} className="p-2 text-slate-600"><Minus className="h-3.5 w-3.5" /></button>
                      <span className="px-3 text-sm font-bold">{item.quantity}</span>
                      <button disabled={cartLoading} onClick={() => updateCartItem(item.id, item.quantity + 1)} className="p-2 text-slate-600"><Plus className="h-3.5 w-3.5" /></button>
                    </div>
                    <span className="text-sm font-extrabold text-slate-900 w-24 text-right">{formatPrice(item.line_total)}</span>
                    <button disabled={cartLoading} onClick={() => removeCartItem(item.id)} className="text-slate-400 hover:text-red-500 p-1"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              ))}
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
              <Link href="/shop" className="text-xs font-semibold text-blue-600 hover:underline">← Continue Shopping</Link>
              <button onClick={clearCart} className="text-xs font-semibold text-rose-600 hover:underline">Clear Cart</button>
            </div>
          </div>

          <aside className="lg:col-span-4 card p-6 space-y-4">
            <h2 className="text-base font-extrabold text-slate-900">Order Summary</h2>
            <div className="space-y-2 text-sm border-b border-slate-100 pb-4">
              <div className="flex justify-between text-slate-600"><span>Subtotal</span><span className="font-semibold text-slate-900">{formatPrice(cart.subtotal)}</span></div>
              <div className="flex justify-between text-slate-600"><span>Digital Delivery</span><span className="font-semibold text-emerald-600">Free</span></div>
            </div>
            <div className="flex justify-between text-lg font-extrabold text-slate-900">
              <span>Total</span><span className="text-blue-600">{formatPrice(cart.total_amount)}</span>
            </div>
            <Link href="/checkout" className="btn-primary w-full py-3">Proceed to Checkout <ArrowRight className="h-4 w-4" /></Link>
          </aside>
        </div>
      )}
    </div>
  );
}
