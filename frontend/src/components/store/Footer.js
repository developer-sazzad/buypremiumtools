'use client';

import Link from 'next/link';
import { Sparkles, Mail, MessageCircle, MapPin, ShieldCheck } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';

const DEFAULT_BADGES = ['bKash', 'Nagad', 'Rocket', 'Upay'];

export default function Footer() {
  const { siteSettings } = useApp();
  const info = siteSettings?.site_info || {};
  const siteName = info.name || 'BuyPremiumTools';
  const tagline =
    info.tagline ||
    'Your trusted marketplace for authentic AI subscriptions, WordPress themes & plugins, website templates, and verified software license keys.';
  const supportEmail = info.support_email || info.email || 'support@buypremiumtools.com';
  const supportPhone = info.whatsapp || info.phone || '+880 1700-000000';
  const address = info.address || 'Dhaka, Bangladesh';

  // Pull live enabled payment methods configured in Admin Settings
  let paymentBadges = DEFAULT_BADGES;
  const pm = siteSettings?.payment_methods;
  if (Array.isArray(pm)) {
    const enabled = pm.filter((m) => m?.enabled !== false).map((m) => m.label).filter(Boolean);
    if (enabled.length) paymentBadges = enabled;
  } else if (pm && typeof pm === 'object') {
    const enabled = Object.values(pm).filter((m) => m?.enabled !== false).map((m) => m.label).filter(Boolean);
    if (enabled.length) paymentBadges = enabled;
  }

  return (
    <footer className="bg-white dark:bg-[#0c0c10] border-t border-slate-200 dark:border-white/10 mt-16">
      <div className="max-w-[1420px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          <div className="lg:col-span-1 space-y-3">
            <Link href="/" className="flex items-center gap-1.5">
              <Sparkles className="h-5 w-5 text-orange-500" />
              <span className="text-base font-extrabold text-slate-900 dark:text-white">
                {siteName}
              </span>
            </Link>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {tagline}
            </p>
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-100 dark:border-emerald-500/30 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" /> Verified Digital Store
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">Categories</h3>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li><Link href="/shop?category=ai-tools" className="hover:text-orange-500 transition">AI Tools &amp; Subscriptions</Link></li>
              <li><Link href="/shop?category=wordpress-themes" className="hover:text-orange-500 transition">WordPress Themes</Link></li>
              <li><Link href="/shop?category=wordpress-plugins" className="hover:text-orange-500 transition">WordPress Plugins</Link></li>
              <li><Link href="/shop?category=software-licenses" className="hover:text-orange-500 transition">Software Licenses</Link></li>
              <li><Link href="/shop?category=website-templates" className="hover:text-orange-500 transition">Website Templates</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">Useful Links</h3>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li><Link href="/about" className="hover:text-orange-500 transition">About Us</Link></li>
              <li><Link href="/shop" className="hover:text-orange-500 transition">All Products</Link></li>
              <li><Link href="/shop?sort=popular" className="hover:text-orange-500 transition">Most Popular</Link></li>
              <li><Link href="/contact" className="hover:text-orange-500 transition">Contact Us</Link></li>
              <li><Link href="/track-order" className="hover:text-orange-500 transition">Order Tracking</Link></li>
              <li><Link href="/customer/dashboard" className="hover:text-orange-500 transition">Customer Dashboard</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">Policies &amp; Help</h3>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li><Link href="/faq" className="hover:text-orange-500 transition">FAQ</Link></li>
              <li><Link href="/terms" className="hover:text-orange-500 transition">Terms &amp; Conditions</Link></li>
              <li><Link href="/refund-policy" className="hover:text-orange-500 transition">Refund Policy</Link></li>
              <li><Link href="/privacy-policy" className="hover:text-orange-500 transition">Privacy Policy</Link></li>
              <li><Link href="/delivery-policy" className="hover:text-orange-500 transition">Digital Delivery Policy</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">Need Help?</h3>
            <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
              <li className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-orange-500 shrink-0" /> {supportEmail}</li>
              <li className="flex items-center gap-2"><MessageCircle className="h-3.5 w-3.5 text-emerald-600 shrink-0" /> {supportPhone}</li>
              <li className="flex items-start gap-2"><MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" /> {address}</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-8 border-t border-slate-100 dark:border-white/10">
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/5 px-6 py-4 flex flex-wrap items-center justify-center gap-2.5">
            <span className="text-xs font-bold text-slate-500 mr-2">Accepted Payments:</span>
            {paymentBadges.map((badge) => (
              <span key={badge} className="rounded-lg bg-white dark:bg-white/10 border border-slate-200 dark:border-white/15 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-white/85">
                {badge}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-6 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} <span className="font-semibold text-slate-700 dark:text-white/80">{siteName}</span>. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
