'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ShoppingCart, Sun, Moon, ChevronDown, LogOut, LayoutDashboard,
  ShieldCheck, UserPlus, LogIn, ArrowUpRight, Search, X, Package,
} from 'lucide-react';
import { useApp } from '@/contexts/AppContext';

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout, cart, setCartDrawerOpen } = useApp();

  const [scrolled, setScrolled] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const headerRef = useRef(null);
  const loginRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Track real storefront page visits & sync live SEO metadata from Admin Analytics
  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin')) return;
    const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';
    fetch(`${API}/analytics/visit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: pathname, referrer: typeof document !== 'undefined' ? document.referrer : '' }),
    }).catch(() => { });

    const pageKey = pathname === '/' ? 'home' : pathname.replace(/^\//, '').split('/')[0];
    if (pageKey) {
      fetch(`${API}/seo/${encodeURIComponent(pageKey)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          const seo = json?.data;
          if (!seo) return;
          if (seo.meta_title) document.title = seo.meta_title;
          if (seo.meta_description) {
            let meta = document.querySelector('meta[name="description"]');
            if (!meta) {
              meta = document.createElement('meta');
              meta.setAttribute('name', 'description');
              document.head.appendChild(meta);
            }
            meta.setAttribute('content', seo.meta_description);
          }
        })
        .catch(() => { });
    }
  }, [pathname]);

  useEffect(() => {
    const saved = window.localStorage.getItem('bpt_theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
      setDarkMode(true);
    }
  }, []);

  useEffect(() => {
    const onClick = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setProductsOpen(false);
      }
      if (loginRef.current && !loginRef.current.contains(e.target)) {
        setLoginOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle('dark', next);
    window.localStorage.setItem('bpt_theme', next ? 'dark' : 'light');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchOpen(false);
    router.push(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
    setSearchQuery('');
  };

  const dashboardHref = user?.isAdmin ? '/admin/dashboard' : '/customer/dashboard';

  return (
    <>
      <header
        ref={headerRef}
        onMouseLeave={() => setProductsOpen(false)}
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled || productsOpen
          ? 'bg-white/95 dark:bg-[#070709]/90 backdrop-blur-2xl border-b border-slate-200/70 dark:border-white/10 shadow-[0_4px_24px_rgba(0,0,0,0.04)]'
          : 'bg-white/90 dark:bg-[#070709]/75 backdrop-blur-md border-b border-slate-100 dark:border-white/5'
          }`}
      >
        {/* Main 72px Header Bar (Exact Betopia.AI Layout) */}
        <div className="w-full max-w-[1420px] mx-auto px-6 sm:px-10 h-[72px] flex items-center justify-between gap-6">
          {/* LEFT: Wordmark + BETA/PRO Pill */}
          <div className="flex items-center shrink-0">
            <Link href="/" className="flex items-center hover:opacity-80 transition-opacity">
              <span className="text-[22px] font-extrabold tracking-tight text-slate-900 dark:text-white">
                BuyPremium
              </span>
              <span className="text-[22px] font-extrabold tracking-tight text-orange-500">
                .TOOLS
              </span>
            </Link>
            <span className="ml-2.5 px-2 py-0.5 rounded-full border border-slate-200 dark:border-white/20 bg-slate-50 dark:bg-white/10 text-[10px] font-bold tracking-[0.08em] uppercase text-slate-500 dark:text-white/55">
              PRO
            </span>
          </div>

          {/* CENTER: Clean Minimal Nav Links */}
          <nav className="hidden md:flex items-center gap-8">
            <Link
              href="/"
              onMouseEnter={() => setProductsOpen(false)}
              className={`py-6 text-[15px] font-semibold transition-colors ${pathname === '/' ? 'text-orange-500' : 'text-slate-600 hover:text-orange-500 dark:text-white/70 dark:hover:text-white'
                }`}
            >
              Home
            </Link>
            <Link
              href="/shop"
              onMouseEnter={() => setProductsOpen(false)}
              className={`py-6 text-[15px] font-semibold transition-colors ${pathname === '/shop'
                ? 'text-orange-500'
                : 'text-slate-600 hover:text-orange-500 dark:text-white/70 dark:hover:text-white'
                }`}
            >
              Shop
            </Link>
            <Link
              href="/shop?sort=popular"
              onMouseEnter={() => { setLoginOpen(false); setProductsOpen(true); }}
              onClick={() => setProductsOpen(false)}
              className={`py-6 text-[15px] font-semibold transition-colors ${productsOpen
                ? 'text-orange-500'
                : 'text-slate-600 hover:text-orange-500 dark:text-white/70 dark:hover:text-white'
                }`}
            >
              Most Popular
            </Link>
            <Link
              href="/faq"
              onMouseEnter={() => setProductsOpen(false)}
              className={`py-6 text-[15px] font-semibold transition-colors ${pathname === '/faq' ? 'text-orange-500' : 'text-slate-600 hover:text-orange-500 dark:text-white/70 dark:hover:text-white'
                }`}
            >
              FAQs
            </Link>
            <Link
              href="/contact"
              onMouseEnter={() => setProductsOpen(false)}
              className={`py-6 text-[15px] font-semibold transition-colors ${pathname === '/contact' ? 'text-orange-500' : 'text-slate-600 hover:text-orange-500 dark:text-white/70 dark:hover:text-white'
                }`}
            >
              Contacts
            </Link>
          </nav>

          {/* RIGHT: Search, Cart, Circular Theme Toggle & Pill Login Dropdown */}
          <div onMouseEnter={() => setProductsOpen(false)} className="flex items-center gap-2.5">
            <button
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="w-10 h-10 rounded-full border border-slate-200 dark:border-white/20 bg-white dark:bg-white/10 flex items-center justify-center text-slate-600 dark:text-white/80 hover:border-orange-500 hover:text-orange-500 transition-all"
            >
              <Search className="w-[17px] h-[17px]" />
            </button>

            <button
              onClick={() => setCartDrawerOpen(true)}
              aria-label="Cart"
              className="relative w-10 h-10 rounded-full border border-slate-200 dark:border-white/20 bg-white dark:bg-white/10 flex items-center justify-center text-slate-600 dark:text-white/80 hover:border-orange-500 hover:text-orange-500 transition-all"
            >
              <ShoppingCart className="w-[17px] h-[17px]" />
              {cart.item_count > 0 && (
                <span className="absolute -top-1 -right-1 h-5 min-w-[20px] px-1 rounded-full bg-orange-500 text-white text-[10px] font-extrabold flex items-center justify-center">
                  {cart.item_count}
                </span>
              )}
            </button>

            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="relative w-10 h-10 rounded-full border border-slate-200 dark:border-white/20 bg-white dark:bg-white/10 flex items-center justify-center hover:border-orange-500 hover:scale-105 active:scale-95 transition-all"
            >
              <Sun className={`w-4 h-4 text-amber-500 absolute transition-all duration-300 ${darkMode ? 'rotate-0 scale-100 opacity-100' : 'rotate-90 scale-50 opacity-0'}`} />
              <Moon className={`w-4 h-4 text-amber-500 absolute transition-all duration-300 ${darkMode ? '-rotate-90 scale-50 opacity-0' : 'rotate-0 scale-100 opacity-100'}`} />
            </button>

            {/* Pill Login / Account Dropdown */}
            <div ref={loginRef} className="relative hidden sm:block">
              <button
                onClick={() => { setProductsOpen(false); setLoginOpen((o) => !o); }}
                className="px-4 py-1.5 min-h-[40px] rounded-full border border-slate-200 dark:border-white/20 bg-white dark:bg-white/10 text-sm font-semibold text-slate-800 dark:text-white inline-flex items-center gap-2 transition-all duration-200 hover:bg-orange-500 hover:border-orange-500 hover:text-white hover:shadow-[0_4px_18px_rgba(249,115,22,0.3)]"
              >
                {user && (
                  user.avatar_url ? (
                    <img
                      src={user.avatar_url}
                      alt={user.full_name || 'User'}
                      referrerPolicy="no-referrer"
                      className="h-6 w-6 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <span className="h-6 w-6 rounded-full bg-orange-100 text-orange-600 text-xs font-extrabold flex items-center justify-center shrink-0">
                      {(user.full_name || user.email || 'U').slice(0, 1).toUpperCase()}
                    </span>
                  )
                )}
                <span className="max-w-[100px] truncate">{user ? user.full_name?.split(' ')[0] : 'Login'}</span>
                <ChevronDown strokeWidth={2.2} className={`w-3.5 h-3.5 transition-transform ${loginOpen ? 'rotate-180' : ''}`} />
              </button>

              {loginOpen && (
                <div className="absolute right-0 top-full z-10 mt-2 w-60 rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#111116] shadow-xl p-1.5 animate-scale-in">
                  {user ? (
                    <>
                      <Link href={dashboardHref} onClick={() => setLoginOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-white/85 hover:bg-orange-50 hover:text-orange-600 transition">
                        {user.isAdmin ? <ShieldCheck className="w-4 h-4" /> : <LayoutDashboard className="w-4 h-4" />}
                        {user.isAdmin ? 'Dashboard' : 'Dashboard'}
                      </Link>
                      <Link href="/track-order" onClick={() => setLoginOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-white/85 hover:bg-orange-50 hover:text-orange-600 transition">
                        <Package className="w-4 h-4" /> Track Order
                      </Link>
                      <button
                        onClick={() => { setLoginOpen(false); logout({ redirectToLogin: false }); }}
                        className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition"
                      >
                        <LogOut className="w-4 h-4" /> Log Out
                      </button>
                    </>
                  ) : (
                    <>
                      <Link href="/login" onClick={() => setLoginOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-white/85 hover:bg-orange-50 hover:text-orange-600 transition">
                        <LogIn className="w-4 h-4" /> LogIn
                      </Link>
                      <Link href="/register" onClick={() => setLoginOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-white/85 hover:bg-orange-50 hover:text-orange-600 transition">
                        <UserPlus className="w-4 h-4" /> Create Account
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>

            <button
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Menu"
              className="md:hidden w-10 h-10 rounded-full border border-slate-200 dark:border-white/20 flex flex-col items-center justify-center gap-[4px]"
            >
              <span className={`w-[18px] h-[2px] bg-slate-800 dark:bg-white rounded-full transition-all ${mobileOpen ? 'rotate-45 translate-y-[6px]' : ''}`} />
              <span className={`w-[18px] h-[2px] bg-slate-800 dark:bg-white rounded-full transition-all ${mobileOpen ? 'opacity-0' : ''}`} />
              <span className={`w-[18px] h-[2px] bg-slate-800 dark:bg-white rounded-full transition-all ${mobileOpen ? '-rotate-45 -translate-y-[6px]' : ''}`} />
            </button>
          </div>
        </div>

        {/* FULL-WIDTH BETOPIA.AI STYLE PRODUCTS MEGA-MENU */}
        {productsOpen && (
          <div className="hidden md:block w-full bg-white dark:bg-[#0b0b0f] border-t border-slate-100 dark:border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.08)] animate-fade-in-up">
            <div className="max-w-[1420px] mx-auto px-8 py-10 grid grid-cols-12 gap-10">
              {/* Left Column: EXPLORE PRODUCTS */}
              <div className="col-span-8 space-y-6">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  EXPLORE PRODUCTS
                </p>

                <div className="space-y-3">
                  <Link
                    href="/product/google-gemini-pro-ai-subscription"
                    onClick={() => setProductsOpen(false)}
                    className="group flex items-center gap-2 text-2xl font-extrabold text-slate-900 dark:text-white hover:text-orange-500 transition-colors"
                  >
                    <span>Gemini AI Pro</span>
                    <ArrowUpRight className="w-5 h-5 text-orange-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                  <Link
                    href="/shop?category=ai-tools"
                    onClick={() => setProductsOpen(false)}
                    className="group flex items-center gap-2 text-2xl font-extrabold text-slate-900 dark:text-white hover:text-orange-500 transition-colors"
                  >
                    <span>AI Subscriptions</span>
                    <ArrowUpRight className="w-5 h-5 text-orange-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                  <Link
                    href="/shop?category=wordpress-themes"
                    onClick={() => setProductsOpen(false)}
                    className="group flex items-center gap-2 text-2xl font-extrabold text-slate-900 dark:text-white hover:text-orange-500 transition-colors"
                  >
                    <span>WordPress Themes & Plugins</span>
                    <ArrowUpRight className="w-5 h-5 text-orange-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                </div>

                {/* Secondary Two-Column Links (Exact Betopia.AI Sub-Links) */}
                <div className="grid grid-cols-2 gap-x-8 gap-y-2.5 pt-4 text-sm font-semibold text-slate-500 dark:text-slate-400">
                  <Link href="/product/claude-pro-ai-subscription" onClick={() => setProductsOpen(false)} className="hover:text-slate-900 dark:hover:text-white transition">Claude Pro AI</Link>
                  <Link href="/shop?category=software-licenses" onClick={() => setProductsOpen(false)} className="hover:text-slate-900 dark:hover:text-white transition">Windows & Office Keys</Link>
                  <Link href="/product/cursor-pro-ai-editor" onClick={() => setProductsOpen(false)} className="hover:text-slate-900 dark:hover:text-white transition">Cursor Pro IDE</Link>
                  <Link href="/shop?category=website-templates" onClick={() => setProductsOpen(false)} className="hover:text-slate-900 dark:hover:text-white transition">Next.js Templates</Link>
                  <Link href="/product/microsoft-365-one-year-subscription" onClick={() => setProductsOpen(false)} className="hover:text-slate-900 dark:hover:text-white transition">Microsoft 365</Link>
                  <Link href="/shop?category=design-creative" onClick={() => setProductsOpen(false)} className="hover:text-slate-900 dark:hover:text-white transition">Adobe Creative Cloud</Link>
                </div>
              </div>

              {/* Right Column: RESOURCES */}
              <div className="col-span-4 space-y-5 border-l border-slate-100 dark:border-white/10 pl-8">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  RESOURCES
                </p>
                <div className="flex flex-col gap-3 text-sm font-bold text-slate-800 dark:text-white/90">
                  <Link href="/track-order" onClick={() => setProductsOpen(false)} className="hover:text-orange-500 transition">Order Tracking</Link>
                  <Link href="/faq" onClick={() => setProductsOpen(false)} className="hover:text-orange-500 transition">FAQ & Warranty</Link>
                  <Link href="/delivery-policy" onClick={() => setProductsOpen(false)} className="hover:text-orange-500 transition">Digital Delivery Policy</Link>
                  <Link href="/contact" onClick={() => setProductsOpen(false)} className="hover:text-orange-500 transition">Support Center</Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="fixed inset-x-0 top-[72px] z-40 md:hidden bg-white dark:bg-[#0b0b0f] border-b border-slate-200 dark:border-white/10 p-5 space-y-2 shadow-xl">
          <Link href="/" onClick={() => setMobileOpen(false)} className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-white hover:bg-orange-50">Home</Link>
          <Link href="/shop" onClick={() => setMobileOpen(false)} className="block px-4 py-2.5 rounded-xl text-sm font-bold text-orange-600 bg-orange-50 dark:bg-orange-500/15">Shop</Link>
          <Link href="/shop?sort=popular" onClick={() => setMobileOpen(false)} className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-white hover:bg-orange-50">Most Popular</Link>
          <Link href="/faq" onClick={() => setMobileOpen(false)} className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-white hover:bg-orange-50">FAQs</Link>
          <Link href="/contact" onClick={() => setMobileOpen(false)} className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-white hover:bg-orange-50">Contacts</Link>
          <div className="pt-3 border-t border-slate-100 flex gap-2">
            {user ? (
              <Link href={dashboardHref} onClick={() => setMobileOpen(false)} className="btn-primary flex-1 text-xs">Open Dashboard</Link>
            ) : (
              <>
                <Link href="/login" onClick={() => setMobileOpen(false)} className="btn-secondary flex-1 text-xs">Login</Link>
                <Link href="/register" onClick={() => setMobileOpen(false)} className="btn-primary flex-1 text-xs bg-orange-500 hover:bg-orange-600">Sign Up</Link>
              </>
            )}
          </div>
        </div>
      )}

      {/* Clean Search Overlay */}
      {searchOpen && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center pt-24 px-4 bg-slate-900/45 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#111116] border border-slate-200 dark:border-white/15 shadow-2xl p-3">
            <form onSubmit={handleSearch} className="flex items-center gap-3">
              <Search className="w-5 h-5 text-slate-400 ml-2 shrink-0" />
              <input autoFocus value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search Gemini AI Pro, WordPress themes, license keys..." className="flex-1 bg-transparent py-2 text-sm text-slate-900 dark:text-white focus:outline-none" />
              <button type="submit" className="rounded-xl bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 text-xs font-bold">Search</button>
              <button type="button" onClick={() => setSearchOpen(false)} className="p-2 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
