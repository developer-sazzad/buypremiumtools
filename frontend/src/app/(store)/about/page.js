import Link from 'next/link';
import { ShieldCheck, Zap, Lock, Award } from 'lucide-react';

export const metadata = { title: 'About Us' };

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-12 space-y-8">
      <div className="card p-8 sm:p-12 space-y-4">
        <span className="inline-block rounded-full bg-blue-50 text-blue-700 text-xs font-bold px-3 py-1">About BuyPremiumTools</span>
        <h1 className="text-3xl font-extrabold text-slate-900">Making Authentic Digital Tools Accessible to Everyone</h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          BuyPremiumTools is a custom digital products marketplace built for developers, students, agencies, and creators — offering genuine AI subscriptions (Gemini Pro, Claude Pro, Cursor Pro), clean WordPress themes & plugins, website templates, and authentic software license keys.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: ShieldCheck, title: 'Verified Inventory', desc: 'Authorized digital assets and genuine software licenses.' },
          { icon: Zap, title: 'Automated Fulfillment', desc: 'Instant downloads & license vaults right in your dashboard.' },
          { icon: Lock, title: 'Privacy First', desc: 'Zero password sharing and private encrypted file delivery.' },
          { icon: Award, title: 'Full Warranty', desc: 'Clear replacement & refund policies backed by real support.' },
        ].map((item) => (
          <div key={item.title} className="card p-5">
            <item.icon className="h-6 w-6 text-blue-600 mb-3" />
            <h2 className="text-sm font-bold text-slate-900">{item.title}</h2>
            <p className="text-xs text-slate-500 mt-1">{item.desc}</p>
          </div>
        ))}
      </div>
      <div className="text-center"><Link href="/shop" className="btn-primary px-8 py-3">Explore Shop</Link></div>
    </div>
  );
}
