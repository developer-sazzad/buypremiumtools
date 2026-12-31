'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ChevronLeft, ChevronRight, PackageOpen, LayoutGrid, Grid3X3, Grid2X2,
  Sparkles, Layout, Plug, KeyRound, Palette, Code2, Cloud,
  Search, SlidersHorizontal, X, RotateCcw, Check, Flame, ChevronDown,
} from 'lucide-react';
import ProductCard from '@/components/store/ProductCard';
import { apiFetch } from '@/lib/api/client';

const CAT_ICONS = [Sparkles, Layout, Plug, KeyRound, Palette, Code2, Cloud];
const CAT_BG = [
  'from-orange-500 to-amber-500',
  'from-blue-600 to-indigo-600',
  'from-emerald-500 to-teal-600',
  'from-violet-600 to-purple-600',
  'from-rose-500 to-pink-600',
  'from-sky-500 to-cyan-600',
  'from-slate-700 to-slate-900',
];

const PRICE_PRESETS = [
  { label: 'All Prices', min: '', max: '' },
  { label: 'Under ৳500', min: '', max: '500' },
  { label: '৳500 – ৳2,000', min: '500', max: '2000' },
  { label: '৳2,000 – ৳5,000', min: '2000', max: '5000' },
  { label: '৳5,000+', min: '5000', max: '' },
];

const PRODUCT_TYPES = [
  { value: '', label: 'All Product Types' },
  { value: 'subscription', label: 'AI & Subscriptions' },
  { value: 'license_key', label: 'Genuine License Keys' },
  { value: 'downloadable', label: 'Digital Downloads (ZIP)' },
  { value: 'variable', label: 'Multi-Plan Packages' },
];

export default function ShopClient({ fixedCategory = null, categoryTitle = 'Shop', categoryDesc = '' }) {
  const searchParams = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [totalPublished, setTotalPublished] = useState(0);
  const [meta, setMeta] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [gridCols, setGridCols] = useState(3);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [openSections, setOpenSections] = useState({
    categories: true,
    price: true,
    type: true,
    availability: true,
  });

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [priceRange, setPriceRange] = useState(Number(searchParams.get('maxPrice') || 25000));
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: fixedCategory || searchParams.get('category') || '',
    type: searchParams.get('type') || '',
    stock: searchParams.get('stock') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    sort: searchParams.get('sort') || 'newest',
    page: Number(searchParams.get('page') || 1),
    limit: 12,
  });

  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    const urlSort = searchParams.get('sort') || 'newest';
    setSearchInput(urlSearch);
    setFilters((prev) => ({
      ...prev,
      search: urlSearch,
      category: fixedCategory || searchParams.get('category') || '',
      sort: urlSort,
      page: 1,
    }));
  }, [searchParams, fixedCategory]);

  useEffect(() => {
    apiFetch('/categories')
      .then((r) => {
        setCategories(r.data || []);
        if (typeof r.meta?.totalPublishedProducts === 'number') {
          setTotalPublished(r.meta.totalPublishedProducts);
        }
      })
      .catch(() => { });
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (filters.search) qs.set('search', filters.search);
      if (filters.category) qs.set('category', filters.category);
      if (filters.type) qs.set('type', filters.type);
      if (filters.stock) qs.set('stock', filters.stock);
      if (filters.minPrice) qs.set('minPrice', filters.minPrice);
      if (filters.maxPrice) qs.set('maxPrice', filters.maxPrice);
      if (filters.sort) qs.set('sort', filters.sort);
      qs.set('page', String(filters.page));
      qs.set('limit', String(filters.limit));

      const res = await apiFetch(`/products?${qs.toString()}`);
      setProducts(res.data || []);
      if (res.meta) setMeta(res.meta);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { loadProducts(); }, [loadProducts]);

  const updateFilter = (key, val) =>
    setFilters((prev) => ({ ...prev, [key]: val, page: key === 'page' ? val : 1 }));

  const resetAllFilters = () => {
    setSearchInput('');
    setPriceRange(25000);
    setFilters({
      search: '',
      category: fixedCategory || '',
      type: '',
      stock: '',
      minPrice: '',
      maxPrice: '',
      sort: 'newest',
      page: 1,
      limit: 12,
    });
  };

  const toggleSection = (key) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const activeCategoryObj = categories.find((c) => c.slug === filters.category);

  const activeChips = [];
  if (filters.search) activeChips.push({ label: `Search: "${filters.search}"`, clear: () => { setSearchInput(''); updateFilter('search', ''); } });
  if (filters.category && !fixedCategory) activeChips.push({ label: `Category: ${activeCategoryObj?.name || filters.category}`, clear: () => updateFilter('category', '') });
  if (filters.type) activeChips.push({ label: `Type: ${PRODUCT_TYPES.find((t) => t.value === filters.type)?.label || filters.type}`, clear: () => updateFilter('type', '') });
  if (filters.stock) activeChips.push({ label: filters.stock === 'in_stock' ? 'In Stock Only' : 'Out of Stock', clear: () => updateFilter('stock', '') });
  if (filters.minPrice || filters.maxPrice) {
    activeChips.push({
      label: `Price: ৳${filters.minPrice || 0} – ৳${filters.maxPrice || '25,000+'}`,
      clear: () => {
        setPriceRange(25000);
        setFilters((p) => ({ ...p, minPrice: '', maxPrice: '', page: 1 }));
      },
    });
  }

  const gridClass =
    gridCols === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : gridCols === 3
        ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';

  const isPopularView = filters.sort === 'popular';

  const SidebarContent = (
    <div className="space-y-4">
      {/* Search Inside Shop */}
      <div className="rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200/90 dark:border-white/10 p-4 shadow-sm">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateFilter('search', searchInput.trim());
          }}
          className="relative"
        >
          <Search className="h-4 w-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search tools, AI plans..."
            className="w-full rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-white/5 pl-10 pr-9 py-2.5 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:border-orange-500 focus:bg-white dark:focus:bg-[#0b0b0f] focus:outline-none transition"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => { setSearchInput(''); updateFilter('search', ''); }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </form>
      </div>

      {/* Collapsible Filter Panel */}
      <div className="rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200/90 dark:border-white/10 shadow-sm divide-y divide-zinc-100 dark:divide-white/10 overflow-hidden">
        {/* Categories Section */}
        {!fixedCategory && categories.length > 0 && (
          <div className="p-4">
            <button
              type="button"
              onClick={() => toggleSection('categories')}
              className="w-full flex items-center justify-between text-sm font-extrabold text-zinc-900 dark:text-white"
            >
              <span>Categories</span>
              <ChevronDown className={`h-4 w-4 text-zinc-400 transition-transform duration-200 ${openSections.categories ? 'rotate-180' : ''}`} />
            </button>

            {openSections.categories && (
              <div className="mt-3 space-y-1">
                <button
                  type="button"
                  onClick={() => updateFilter('category', '')}
                  className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-all ${!filters.category
                    ? 'bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 font-semibold'
                    : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/5 hover:translate-x-0.5'
                    }`}
                >
                  <span className="truncate">All Categories</span>
                  <span className="text-xs rounded-full bg-zinc-100 dark:bg-white/10 px-2 py-0.5 font-semibold text-zinc-500 dark:text-zinc-300">
                    {totalPublished || meta.total}
                  </span>
                </button>
                {categories.map((cat) => {
                  const active = filters.category === cat.slug;
                  return (
                    <button
                      type="button"
                      key={cat.id}
                      onClick={() => updateFilter('category', active ? '' : cat.slug)}
                      className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-all ${active
                        ? 'bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 font-semibold'
                        : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/5 hover:translate-x-0.5'
                        }`}
                    >
                      <span className="truncate">{cat.name}</span>
                      <span className={`text-xs rounded-full px-2 py-0.5 font-semibold ${active ? 'bg-orange-500 text-white' : 'bg-zinc-100 dark:bg-white/10 text-zinc-500 dark:text-zinc-400'}`}>
                        {cat.product_count || 0}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Price Range Section */}
        <div className="p-4">
          <button
            type="button"
            onClick={() => toggleSection('price')}
            className="w-full flex items-center justify-between text-sm font-extrabold text-zinc-900 dark:text-white"
          >
            <span>Price Range</span>
            <ChevronDown className={`h-4 w-4 text-zinc-400 transition-transform duration-200 ${openSections.price ? 'rotate-180' : ''}`} />
          </button>

          {openSections.price && (
            <div className="mt-3 space-y-3">
              {/* Quick Price Presets */}
              <div className="flex flex-wrap gap-1.5">
                {PRICE_PRESETS.map((preset) => {
                  const active = filters.minPrice === preset.min && filters.maxPrice === preset.max;
                  return (
                    <button
                      type="button"
                      key={preset.label}
                      onClick={() => {
                        setPriceRange(preset.max ? Number(preset.max) : 25000);
                        setFilters((prev) => ({ ...prev, minPrice: preset.min, maxPrice: preset.max, page: 1 }));
                      }}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold border transition ${active
                        ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                        : 'border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-white/5 text-zinc-700 dark:text-zinc-300 hover:border-orange-400'
                        }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {/* Interactive Max Price Slider */}
              <div className="pt-1 space-y-2">
                <input
                  type="range"
                  min="100"
                  max="25000"
                  step="100"
                  value={priceRange}
                  onChange={(e) => setPriceRange(Number(e.target.value))}
                  className="w-full accent-orange-500 cursor-pointer"
                />
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-zinc-600 dark:text-zinc-300 font-semibold">
                    Up to <strong className="text-zinc-900 dark:text-white">৳{priceRange.toLocaleString('en-US')}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, minPrice: '', maxPrice: String(priceRange), page: 1 }))}
                    className="rounded-lg bg-zinc-900 dark:bg-orange-500 hover:opacity-90 text-white px-3 py-1.5 text-xs font-bold transition"
                  >
                    Apply
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Product Type Section */}
        <div className="p-4">
          <button
            type="button"
            onClick={() => toggleSection('type')}
            className="w-full flex items-center justify-between text-sm font-extrabold text-zinc-900 dark:text-white"
          >
            <span>Delivery Type</span>
            <ChevronDown className={`h-4 w-4 text-zinc-400 transition-transform duration-200 ${openSections.type ? 'rotate-180' : ''}`} />
          </button>

          {openSections.type && (
            <div className="mt-3 space-y-1.5">
              {PRODUCT_TYPES.map((t) => {
                const active = filters.type === t.value;
                return (
                  <button
                    type="button"
                    key={t.value || 'all'}
                    onClick={() => updateFilter('type', t.value)}
                    className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition ${active
                      ? 'bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 font-semibold'
                      : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/5'
                      }`}
                  >
                    <span
                      className={`h-4 w-4 rounded-full border flex items-center justify-center shrink-0 transition ${active ? 'border-orange-500 bg-orange-500 text-white' : 'border-zinc-300 dark:border-zinc-600'
                        }`}
                    >
                      {active && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                    </span>
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Availability Section */}
        <div className="p-4">
          <button
            type="button"
            onClick={() => toggleSection('availability')}
            className="w-full flex items-center justify-between text-sm font-extrabold text-zinc-900 dark:text-white"
          >
            <span>Availability</span>
            <ChevronDown className={`h-4 w-4 text-zinc-400 transition-transform duration-200 ${openSections.availability ? 'rotate-180' : ''}`} />
          </button>

          {openSections.availability && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => updateFilter('stock', filters.stock === 'in_stock' ? '' : 'in_stock')}
                className={`rounded-xl px-3 py-2 text-xs font-bold border transition ${filters.stock === 'in_stock'
                  ? 'border-emerald-500 bg-emerald-500 text-white'
                  : 'border-zinc-200 dark:border-white/15 text-zinc-700 dark:text-zinc-300 hover:border-emerald-400'
                  }`}
              >
                In Stock
              </button>
              <button
                type="button"
                onClick={() => updateFilter('sort', isPopularView ? 'newest' : 'popular')}
                className={`rounded-xl px-3 py-2 text-xs font-bold border transition inline-flex items-center justify-center gap-1 ${isPopularView
                  ? 'border-orange-500 bg-orange-500 text-white'
                  : 'border-zinc-200 dark:border-white/15 text-zinc-700 dark:text-zinc-300 hover:border-orange-400'
                  }`}
              >
                <Flame className="h-3.5 w-3.5" /> Popular
              </button>
            </div>
          )}
        </div>

        {/* Reset Button */}
        {activeChips.length > 0 && (
          <div className="p-4 bg-zinc-50/70 dark:bg-white/[0.02]">
            <button
              type="button"
              onClick={resetAllFilters}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-zinc-900 hover:border-rose-400 hover:text-rose-600 px-4 py-2 text-sm font-semibold text-zinc-700 dark:text-zinc-200 transition"
            >
              <RotateCcw className="h-4 w-4" /> Reset All Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-6 space-y-5">
      {/* Compact Breadcrumb Row (Hero Removed) */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-zinc-500 dark:text-zinc-400">
        <nav className="flex items-center gap-1.5">
          <Link href="/" className="hover:text-orange-500 transition">Home</Link>
          <span>/</span>
          <span className="text-zinc-900 dark:text-white font-bold">
            {isPopularView && !fixedCategory ? 'Most Popular' : categoryTitle}
          </span>
        </nav>
        <span className="text-xs font-semibold text-zinc-500">
          {totalPublished || meta.total} Verified Digital Products
        </span>
      </div>

      {/* Top Square Category Quick Strip */}
      {!fixedCategory && categories.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          <button
            onClick={() => updateFilter('category', '')}
            className={`group flex flex-col items-center text-center p-3 rounded-2xl border transition-all duration-200 hover:-translate-y-0.5 ${!filters.category
              ? 'border-orange-500 bg-orange-50/80 dark:bg-orange-500/15 shadow-sm'
              : 'border-zinc-200/80 dark:border-white/10 bg-white dark:bg-[#111116] hover:border-orange-300'
              }`}
          >
            <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-zinc-800 to-zinc-950 text-white flex items-center justify-center shadow-sm mb-2 group-hover:scale-105 transition">
              <LayoutGrid className="h-5 w-5" />
            </div>
            <span className="text-xs font-bold text-zinc-800 dark:text-white leading-tight">All Tools</span>
          </button>

          {categories.slice(0, 7).map((cat, idx) => {
            const Icon = CAT_ICONS[idx % CAT_ICONS.length];
            const active = filters.category === cat.slug;
            return (
              <button
                key={cat.id}
                onClick={() => updateFilter('category', active ? '' : cat.slug)}
                className={`group flex flex-col items-center text-center p-3 rounded-2xl border transition-all duration-200 hover:-translate-y-0.5 ${active
                  ? 'border-orange-500 bg-orange-50/80 dark:bg-orange-500/15 shadow-sm'
                  : 'border-zinc-200/80 dark:border-white/10 bg-white dark:bg-[#111116] hover:border-orange-300'
                  }`}
              >
                <div className={`h-11 w-11 rounded-xl bg-gradient-to-br ${CAT_BG[idx % CAT_BG.length]} text-white flex items-center justify-center shadow-sm mb-2 group-hover:scale-105 transition`}>
                  <Icon className="h-5 w-5" />
                </div>
                <span className="text-xs font-bold text-zinc-800 dark:text-white leading-tight">{cat.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative z-10 w-80 max-w-[85vw] bg-[#F8F9FB] dark:bg-[#09090b] h-full overflow-y-auto p-4 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-200 dark:border-white/10">
              <span className="font-extrabold text-zinc-900 dark:text-white flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-orange-500" /> Filters
              </span>
              <button onClick={() => setMobileFiltersOpen(false)} className="p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-white/10">
                <X className="h-5 w-5" />
              </button>
            </div>
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main 2-Column Layout: Sticky Left Filter Sidebar + Right Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="hidden lg:block lg:col-span-3 lg:sticky lg:top-[88px]">
          {SidebarContent}
        </aside>

        <div className="lg:col-span-9 space-y-5">
          {/* Toolbar: Mobile Filter Trigger | Result Count | Grid Switcher | Sort */}
          <div className="rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200/90 dark:border-white/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden inline-flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-white/15 px-3 py-1.5 text-sm font-semibold"
              >
                <SlidersHorizontal className="h-4 w-4 text-orange-500" /> Filters
                {activeChips.length > 0 && (
                  <span className="rounded-full bg-orange-500 text-white text-xs px-1.5 font-bold">
                    {activeChips.length}
                  </span>
                )}
              </button>
              <span className="text-sm text-zinc-500 dark:text-zinc-400">
                Showing <strong className="text-zinc-900 dark:text-white">{products.length}</strong> of{' '}
                <strong className="text-zinc-900 dark:text-white">{meta.total}</strong> results
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="hidden md:inline-flex items-center gap-1 rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-white/5 p-1">
                <button onClick={() => setGridCols(2)} className={`p-1.5 rounded-lg transition ${gridCols === 2 ? 'bg-orange-500 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-700'}`} title="2 Columns"><Grid2X2 className="h-4 w-4" /></button>
                <button onClick={() => setGridCols(3)} className={`p-1.5 rounded-lg transition ${gridCols === 3 ? 'bg-orange-500 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-700'}`} title="3 Columns"><Grid3X3 className="h-4 w-4" /></button>
                <button onClick={() => setGridCols(4)} className={`p-1.5 rounded-lg transition ${gridCols === 4 ? 'bg-orange-500 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-700'}`} title="4 Columns"><LayoutGrid className="h-4 w-4" /></button>
              </div>

              <select
                value={filters.sort}
                onChange={(e) => updateFilter('sort', e.target.value)}
                className="rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-white/5 px-3 py-1.5 text-sm font-semibold text-zinc-800 dark:text-white focus:outline-none focus:border-orange-500"
              >
                <option value="newest">Newest First</option>
                <option value="popular">Most Popular</option>
                <option value="rating">Top Rated</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Active Filter Chips */}
          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <span
                  key={chip.label}
                  className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 dark:bg-orange-500/15 border border-orange-200 dark:border-orange-500/30 text-orange-700 dark:text-orange-300 px-3 py-1 text-xs font-semibold"
                >
                  {chip.label}
                  <button type="button" onClick={chip.clear} className="hover:text-orange-900 dark:hover:text-white">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-semibold text-zinc-500 hover:text-rose-600 underline ml-1"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Product Grid */}
          {loading ? (
            <div className={`grid ${gridClass} gap-4`}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="bg-white dark:bg-[#111116] rounded-2xl border border-zinc-200 dark:border-white/10 p-4 animate-pulse space-y-3">
                  <div className="aspect-square bg-zinc-100 dark:bg-white/5 rounded-xl" />
                  <div className="h-4 bg-zinc-100 dark:bg-white/5 rounded w-3/4" />
                  <div className="h-3 bg-zinc-100 dark:bg-white/5 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white dark:bg-[#111116] rounded-2xl border border-zinc-200 dark:border-white/10 p-12 text-center shadow-sm space-y-3">
              <PackageOpen className="h-12 w-12 text-zinc-300 dark:text-zinc-600 mx-auto" />
              <h3 className="text-lg font-bold text-zinc-800 dark:text-white">No products match your filters</h3>
              <p className="text-sm text-zinc-500">Try clearing a filter or widening your price range.</p>
              <button type="button" onClick={resetAllFilters} className="btn-primary mt-2">
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className={`grid ${gridClass} gap-4`}>
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}

          {/* Numbered Pagination */}
          {meta.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                disabled={meta.page <= 1}
                onClick={() => updateFilter('page', meta.page - 1)}
                className="h-10 w-10 rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#111116] flex items-center justify-center text-zinc-600 dark:text-zinc-300 disabled:opacity-40 hover:border-orange-400 transition"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {Array.from({ length: meta.totalPages }, (_, i) => i + 1).map((pNum) => (
                <button
                  key={pNum}
                  onClick={() => updateFilter('page', pNum)}
                  className={`h-10 w-10 rounded-xl text-sm font-bold transition ${meta.page === pNum
                    ? 'bg-orange-500 text-white shadow-md shadow-orange-500/25'
                    : 'border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#111116] text-zinc-700 dark:text-zinc-200 hover:border-orange-400'
                    }`}
                >
                  {pNum}
                </button>
              ))}
              <button
                disabled={meta.page >= meta.totalPages}
                onClick={() => updateFilter('page', meta.page + 1)}
                className="h-10 w-10 rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#111116] flex items-center justify-center text-zinc-600 dark:text-zinc-300 disabled:opacity-40 hover:border-orange-400 transition"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
