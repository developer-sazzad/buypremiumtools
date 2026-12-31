'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Star, Check, ShoppingCart, Eye, X, Minus, Plus, ShieldCheck, Zap, ArrowRight,
} from 'lucide-react';
import { formatPrice, getDiscountPercent, getProductPriceRange } from '@/lib/utils/format';
import { useApp } from '@/contexts/AppContext';

export default function ProductCard({ product }) {
  const { addToCart } = useApp();
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [qty, setQty] = useState(1);
  const [selectedVariationId, setSelectedVariationId] = useState(
    product?.product_variations?.[0]?.id || null
  );

  if (!product) return null;

  const reg = Number(product.regular_price || 0);
  const sale = product.sale_price !== null && product.sale_price !== undefined ? Number(product.sale_price) : null;
  const discount = getDiscountPercent(reg, sale);
  const priceText = getProductPriceRange(product);
  const inStock = product.stock_status !== 'out_of_stock';
  const catNames = (product.categories || []).map((c) => c.name).slice(0, 2).join(', ');
  const variations = Array.isArray(product.product_variations) ? product.product_variations : [];
  const activeVar = variations.find((v) => v.id === selectedVariationId) || variations[0] || null;
  const modalPrice = activeVar
    ? Number(activeVar.sale_price ?? activeVar.regular_price ?? 0)
    : sale !== null && sale < reg
      ? sale
      : reg;

  const handleQuickAdd = async () => {
    await addToCart(product.id, activeVar?.id || null, qty, true);
    setQuickViewOpen(false);
    setQty(1);
  };

  return (
    <>
      <article className="group bg-white dark:bg-[#111116] rounded-2xl border border-zinc-200/85 dark:border-white/10 shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-orange-400/70 transition-all duration-200 flex flex-col overflow-hidden">
        {/* Square 1:1 Image + Hover Quick View & Add Overlay */}
        <div className="relative aspect-square bg-zinc-50 dark:bg-white/5 overflow-hidden">
          <Link href={`/product/${product.slug}`} className="block h-full w-full">
            <img
              src={product.thumbnail_url || 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=600&q=80'}
              alt={product.title}
              loading="lazy"
              className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          </Link>

          {discount > 0 && (
            <span className="absolute top-3 left-3 rounded-full bg-rose-500 text-white text-xs font-extrabold px-2.5 py-0.5 shadow-sm">
              -{discount}%
            </span>
          )}

          {/* Quick View Floating Pill */}
          <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
            <button
              type="button"
              onClick={() => setQuickViewOpen(true)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md text-zinc-900 dark:text-white hover:bg-orange-500 hover:text-white text-xs font-bold py-2 px-3 shadow-lg transition"
            >
              <Eye className="h-3.5 w-3.5" /> Quick View
            </button>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-4 flex-1 flex flex-col">
          <p className="text-xs font-semibold text-orange-500 truncate">
            {catNames || 'Digital Tools'}
          </p>

          <Link
            href={`/product/${product.slug}`}
            className="text-sm font-bold text-zinc-900 dark:text-white group-hover:text-orange-500 line-clamp-2 leading-snug mt-1 min-h-[2.6rem] transition-colors"
          >
            {product.title}
          </Link>

          {/* Rating + Stock */}
          <div className="flex items-center justify-between gap-2 mt-2">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star
                  key={i}
                  className={`h-3.5 w-3.5 ${
                    i <= Math.round(Number(product.rating_avg || 5))
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-zinc-200 dark:text-zinc-700'
                  }`}
                />
              ))}
              <span className="text-xs text-zinc-400 ml-1">({product.review_count || 0})</span>
            </div>

            {inStock ? (
              <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <Check className="h-3.5 w-3.5" /> Stock
              </span>
            ) : (
              <span className="text-xs font-semibold text-rose-500">Out</span>
            )}
          </div>

          {/* Price + Action Buttons */}
          <div className="mt-auto pt-3 flex items-center justify-between gap-2 border-t border-zinc-100 dark:border-white/10">
            <div className="min-w-0">
              <span className="text-base font-extrabold text-zinc-900 dark:text-white block truncate">
                {priceText}
              </span>
              {sale !== null && sale < reg && variations.length === 0 && (
                <span className="text-xs text-zinc-400 line-through">
                  {formatPrice(reg)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setQuickViewOpen(true)}
                title="Quick View"
                className="h-9 w-9 rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-white/5 hover:border-orange-500 hover:text-orange-500 text-zinc-600 dark:text-zinc-300 flex items-center justify-center transition"
              >
                <Eye className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={!inStock}
                onClick={() => addToCart(product.id, variations[0]?.id || null, 1)}
                title="Add to cart"
                className="h-9 px-3 rounded-xl bg-zinc-900 dark:bg-orange-500 hover:bg-orange-500 dark:hover:bg-orange-600 text-white text-xs font-bold inline-flex items-center gap-1.5 transition disabled:opacity-40"
              >
                <ShoppingCart className="h-4 w-4" />
                <span className="hidden sm:inline">Add</span>
              </button>
            </div>
          </div>
        </div>
      </article>

      {/* Quick View Modal */}
      {quickViewOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in-up"
          onClick={() => setQuickViewOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl rounded-3xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-white/15 shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 animate-scale-in"
          >
            <button
              type="button"
              onClick={() => setQuickViewOpen(false)}
              aria-label="Close Quick View"
              className="absolute top-4 right-4 z-10 h-9 w-9 rounded-full bg-white/90 dark:bg-zinc-900/90 border border-zinc-200 dark:border-white/15 flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:text-rose-600 transition"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Left Product Visual */}
            <div className="md:col-span-5 bg-zinc-50 dark:bg-white/5 flex items-center justify-center p-6 relative">
              <img
                src={product.thumbnail_url || 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=600&q=80'}
                alt={product.title}
                className="w-full aspect-square object-cover rounded-2xl shadow-md"
              />
              {discount > 0 && (
                <span className="absolute top-8 left-8 rounded-full bg-rose-500 text-white text-xs font-extrabold px-3 py-1 shadow">
                  Save {discount}%
                </span>
              )}
            </div>

            {/* Right Product Info + Add to Cart */}
            <div className="md:col-span-7 p-6 sm:p-7 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <span className="inline-block rounded-full bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 px-3 py-0.5 text-xs font-bold">
                  {catNames || 'Digital Product'}
                </span>
                <h2 className="text-xl font-extrabold text-zinc-900 dark:text-white leading-snug pr-6">
                  {product.title}
                </h2>
                <div className="flex items-baseline gap-3">
                  <span className="text-2xl font-extrabold text-orange-600 dark:text-orange-400">
                    {formatPrice(modalPrice)}
                  </span>
                  {sale !== null && sale < reg && !activeVar && (
                    <span className="text-sm text-zinc-400 line-through">{formatPrice(reg)}</span>
                  )}
                </div>
                <p className="text-sm text-zinc-600 dark:text-zinc-300 line-clamp-3 leading-relaxed">
                  {product.short_description || product.description || 'Genuine digital tool delivered quickly with full-period warranty and dedicated WhatsApp & dashboard support.'}
                </p>

                {/* Plan / Variation Picker */}
                {variations.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <p className="text-xs font-bold uppercase text-zinc-500">Select Plan</p>
                    <div className="flex flex-wrap gap-2">
                      {variations.map((v) => {
                        const active = (activeVar?.id) === v.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => setSelectedVariationId(v.id)}
                            className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition ${
                              active
                                ? 'border-orange-500 bg-orange-50 dark:bg-orange-500/20 text-orange-600 dark:text-orange-300'
                                : 'border-zinc-200 dark:border-white/15 text-zinc-700 dark:text-zinc-300 hover:border-orange-400'
                            }`}
                          >
                            {v.name} — {formatPrice(v.sale_price ?? v.regular_price)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-3 pt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="inline-flex items-center gap-1"><Zap className="h-3.5 w-3.5 text-amber-500" /> Fast Delivery</span>
                  <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Full Period Warranty</span>
                </div>
              </div>

              {/* Quantity + Add to Cart + View Details */}
              <div className="space-y-3 pt-3 border-t border-zinc-100 dark:border-white/10">
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-white/5">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="h-10 w-10 flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:text-orange-500"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center font-bold text-sm">{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => q + 1)}
                      className="h-10 w-10 flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:text-orange-500"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!inStock}
                    onClick={handleQuickAdd}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 px-5 shadow-md shadow-orange-500/20 transition disabled:opacity-40"
                  >
                    <ShoppingCart className="h-4 w-4" />
                    <span>{inStock ? 'Add to Cart' : 'Out of Stock'}</span>
                  </button>
                </div>

                <Link
                  href={`/product/${product.slug}`}
                  onClick={() => setQuickViewOpen(false)}
                  className="w-full inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-zinc-600 dark:text-zinc-300 hover:text-orange-500 transition"
                >
                  <span>View Full Product Details</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
