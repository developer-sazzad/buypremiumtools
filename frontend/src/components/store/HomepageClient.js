'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Sparkles, Layout, Plug, KeyRound, Palette, Code2, Cloud,
  CheckCircle2, ArrowRight, Zap, LayoutGrid, List, ShoppingCart,
} from 'lucide-react';
import ProductCard from '@/components/store/ProductCard';
import { useApp } from '@/contexts/AppContext';

const CAT_STYLES = [
  { bg: 'bg-blue-500', icon: Sparkles },
  { bg: 'bg-purple-500', icon: Layout },
  { bg: 'bg-indigo-500', icon: Plug },
  { bg: 'bg-teal-500', icon: KeyRound },
  { bg: 'bg-orange-500', icon: Palette },
  { bg: 'bg-amber-500', icon: Code2 },
  { bg: 'bg-emerald-500', icon: Cloud },
];

export default function HomepageClient({ initialData }) {
  const router = useRouter();
  const { addToCart } = useApp();
  const data = initialData || {};

  const categories = data.categories || [];
  // Deduplicate all available products cleanly
  const allProducts = useMemo(() => {
    const map = new Map();
    for (const list of [data.featured, data.trending, data.newArrivals, data.aiTools, data.wordpressProducts]) {
      for (const p of list || []) {
        if (p?.id && !map.has(p.id)) map.set(p.id, p);
      }
    }
    return Array.from(map.values());
  }, [data]);

  const geminiProduct =
    allProducts.find((p) => p.slug === 'google-gemini-pro-ai-subscription') || null;

  const [selectedCat, setSelectedCat] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [viewMode, setViewMode] = useState('grid');

  const filteredProducts = useMemo(() => {
    let list = [...allProducts];
    if (selectedCat) {
      list = list.filter((p) => (p.categories || []).some((c) => c.slug === selectedCat));
    }
    if (sortBy === 'price_asc') {
      list.sort((a, b) => Number(a.sale_price ?? a.regular_price) - Number(b.sale_price ?? b.regular_price));
    } else if (sortBy === 'price_desc') {
      list.sort((a, b) => Number(b.sale_price ?? b.regular_price) - Number(a.sale_price ?? a.regular_price));
    }
    return list;
  }, [allProducts, selectedCat, sortBy]);

  const handleOrderGemini = async () => {
    if (geminiProduct) {
      await addToCart(geminiProduct.id, geminiProduct.product_variations?.[0]?.id || null, 1, false);
      router.push('/checkout');
    } else {
      router.push('/product/google-gemini-pro-ai-subscription');
    }
  };

  return (
    <div className="bg-white dark:bg-[#0a0a0a] min-h-screen">
      <div className="max-w-[1420px] mx-auto px-6 sm:px-10 py-8 space-y-12">
        {/* 1. CLEAN SPOTLIGHT HERO — GEMINI AI PRO PERSONAL PLAN (৳200 BDT) */}
        <section className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white p-7 sm:p-10 relative overflow-hidden shadow-lg animate-fade-in-up">
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-orange-500/20 blur-3xl animate-float" />
          <div className="absolute -left-20 -bottom-24 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl animate-float-delayed" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-orange-500/20 border border-orange-400/30 px-3.5 py-1 text-xs font-bold text-orange-300">
                <span className="h-2 w-2 rounded-full bg-orange-400 animate-pulse" />
                18 MONTHS PERSONAL PLAN • 5TB STORAGE
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
                Google Gemini AI Pro <span className="text-orange-400">18 Months + 5TB</span>
              </h1>

              <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                Get 18 Months of Google Gemini AI Pro Personal Plan with 5TB Google One cloud storage, Gemini Advanced models, NotebookLM Plus, and Workspace AI — activated on your personal Google account (Gmail login access required for setup).
              </p>

              <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-slate-200 pt-1">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-400" /> 18 Months Validity</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-400" /> 5TB Google One Storage Included</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-400" /> Personal Gmail Activation</span>
              </div>
            </div>

            {/* Right Clean Price Box (৳200 BDT) */}
            <div className="lg:col-span-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-6 space-y-4 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-orange-300">
                Special Discount Price (BDT)
              </p>
              <div className="flex items-baseline justify-center gap-2.5">
                <span className="text-5xl font-extrabold text-white">৳200</span>
                <span className="text-base text-slate-400 line-through font-semibold">৳2,200</span>
              </div>
              <p className="text-xs text-slate-300">18 Months • 5TB Storage • Personal Plan</p>
              <div className="space-y-2.5 pt-1">
                <button
                  onClick={handleOrderGemini}
                  className="w-full rounded-xl bg-orange-500 hover:bg-orange-600 text-white py-3 text-sm font-bold shadow-lg shadow-orange-500/25 inline-flex items-center justify-center gap-2 transition hover:-translate-y-0.5"
                >
                  <Zap className="h-4 w-4" /> Order Gemini Pro — ৳200
                </button>
                <Link
                  href="/product/google-gemini-pro-ai-subscription"
                  className="w-full rounded-xl bg-white/10 hover:bg-white/20 text-white py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
                >
                  View Full Plan Details <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 2. SHOP BY CATEGORY (Exact Simple Betopia Daily 4-Column Card Grid) */}
        {categories.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">Shop by Category</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {categories.map((cat, idx) => {
                const style = CAT_STYLES[idx % CAT_STYLES.length];
                const Icon = style.icon;
                const active = selectedCat === cat.slug;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCat(active ? '' : cat.slug)}
                    className={`text-left rounded-xl border p-3.5 flex items-center gap-3.5 transition-all ${active
                      ? 'border-orange-500 bg-orange-50/50 dark:bg-orange-500/10 shadow-sm'
                      : 'border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111116] hover:border-orange-300 hover:shadow-sm'
                      }`}
                  >
                    <div className={`h-11 w-11 rounded-lg ${style.bg} text-white flex items-center justify-center shrink-0`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{cat.name}</p>
                      <p className="text-[11px] text-slate-400">{cat.product_count || 0} Products</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 3. EXPLORE ALL PRODUCTS (Exact Simple Betopia Daily Toolbar + 4-Column Grid) */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Explore All Products</h2>
              <p className="text-xs text-slate-400 mt-0.5">{filteredProducts.length} products available</p>
            </div>

            <div className="flex items-center gap-2.5">
              <select
                value={selectedCat}
                onChange={(e) => setSelectedCat(e.target.value)}
                className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#111116] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-white focus:outline-none focus:border-orange-500"
              >
                <option value="">All Categories</option>
                {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#111116] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-white focus:outline-none focus:border-orange-500"
              >
                <option value="featured">Sort By</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>

              <div className="inline-flex rounded-lg border border-slate-200 dark:border-white/15 p-0.5 bg-white dark:bg-[#111116]">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded-md transition ${viewMode === 'grid' ? 'bg-orange-500 text-white' : 'text-slate-400'}`}
                  aria-label="Grid view"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-1.5 rounded-md transition ${viewMode === 'list' ? 'bg-orange-500 text-white' : 'text-slate-400'}`}
                  aria-label="List view"
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {filteredProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredProducts.map((p) => (
                <div key={p.id} className="bg-white dark:bg-[#111116] rounded-xl border border-slate-200/80 dark:border-white/10 p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <img src={p.thumbnail_url} alt={p.title} className="h-16 w-16 rounded-lg object-cover border border-slate-200 shrink-0" />
                    <div className="min-w-0">
                      <Link href={`/product/${p.slug}`} className="text-sm font-bold text-slate-900 dark:text-white hover:text-orange-500 truncate block">{p.title}</Link>
                      <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{p.short_description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-extrabold text-rose-600">৳{Number(p.sale_price ?? p.regular_price).toLocaleString('en-US')}</span>
                    <button onClick={() => addToCart(p.id, p.product_variations?.[0]?.id || null, 1)} className="rounded-lg bg-orange-500 hover:bg-orange-600 text-white px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1">
                      <ShoppingCart className="h-3.5 w-3.5" /> Add
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
