'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, ShoppingBag, Download, Sparkles, KeyRound,
  Heart, LifeBuoy, User, Shield, LogOut,
} from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { getStoredToken } from '@/lib/api/client';
import { SessionLoader } from '@/components/ui/DashboardUI';
import Header from '@/components/store/Header';
import Footer from '@/components/store/Footer';
import CartDrawer from '@/components/store/CartDrawer';
import SalesChatbot from '@/components/store/SalesChatbot';

const ACCOUNT_LINKS = [
  { href: '/customer/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/customer/orders', label: 'My Orders', icon: ShoppingBag },
  { href: '/customer/downloads', label: 'Downloads', icon: Download },
  { href: '/customer/subscriptions', label: 'Subscriptions', icon: Sparkles },
  { href: '/customer/licenses', label: 'Licenses', icon: KeyRound },
  { href: '/customer/wishlist', label: 'Wishlist', icon: Heart },
  { href: '/customer/support', label: 'Support & Chat', icon: LifeBuoy },
  { href: '/customer/profile', label: 'Personal Info', icon: User },
  { href: '/customer/security', label: 'Security', icon: Shield },
];

export default function CustomerLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, authLoading, logout } = useApp();

  // Strict Isolation: Logged-out -> /login, Admin -> /admin/dashboard
  useEffect(() => {
    if (!authLoading) {
      if (!user || !getStoredToken()) {
        router.replace('/login');
      } else if (user.isAdmin) {
        router.replace('/admin/dashboard');
      }
    }
  }, [authLoading, user, router]);

  if (authLoading || !user || !getStoredToken() || user.isAdmin) {
    return <SessionLoader text="Verifying customer account..." />;
  }

  const initial = (user.full_name || user.email || 'U').slice(0, 1).toUpperCase();

  return (
    <div className="customer-portal min-h-screen flex flex-col bg-[#F8F9FB] dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 transition-colors duration-150">
      {/* Same Storefront Header & CartDrawer */}
      <Header />
      <CartDrawer />

      {/* Main 2-Column Customer Workspace */}
      <main className="flex-1 pt-[96px] pb-12">
        <div className="max-w-[1250px] mx-auto px-6 sm:px-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT SIDE: Account Menu Card (Exact 2nd Screenshot Card Style) */}
          <aside className="lg:col-span-3 bg-white dark:bg-[#111116] rounded-2xl border border-zinc-200/90 dark:border-white/10 shadow-sm overflow-hidden lg:sticky lg:top-[92px]">
            {/* Profile Header */}
            <div className="p-5 border-b border-zinc-100 dark:border-white/10 flex items-center gap-3.5">
              {user.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.full_name || 'Customer'}
                  referrerPolicy="no-referrer"
                  className="h-11 w-11 rounded-full object-cover border border-zinc-200 dark:border-white/15 shrink-0"
                />
              ) : (
                <span className="h-11 w-11 rounded-full bg-orange-100 text-orange-600 font-extrabold text-base flex items-center justify-center shrink-0">
                  {initial}
                </span>
              )}
              <div className="min-w-0">
                <p className="font-bold text-zinc-900 dark:text-white truncate">
                  {user.full_name || 'Customer'}
                </p>
                <p className="text-[13px] text-zinc-500 dark:text-zinc-400 truncate">
                  {user.email}
                </p>
              </div>
            </div>

            {/* Vertical Account Links */}
            <nav className="p-2.5 space-y-1">
              {ACCOUNT_LINKS.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== '/customer/dashboard' && pathname?.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={true}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 font-medium transition-colors ${
                      active
                        ? 'bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 font-semibold'
                        : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/5 hover:text-zinc-950 dark:hover:text-white'
                    }`}
                  >
                    <item.icon className={`h-4 w-4 shrink-0 ${active ? 'text-orange-500' : 'text-zinc-400'}`} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Logout Footer */}
            <div className="p-2.5 border-t border-zinc-100 dark:border-white/10">
              <button
                onClick={() => logout({ redirectToLogin: true })}
                className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span>Logout</span>
              </button>
            </div>
          </aside>

          {/* RIGHT SIDE: Active Customer Page Content */}
          <section className="lg:col-span-9 min-w-0">
            {children}
          </section>
        </div>
      </main>

      {/* Same Storefront Footer & Live Chat */}
      <Footer />
      <SalesChatbot />
    </div>
  );
}
