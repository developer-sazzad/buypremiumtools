import Link from 'next/link';
import { Zap, Mail, MessageCircle, KeyRound, Download, Sparkles, Clock } from 'lucide-react';

export const metadata = {
  title: 'Digital Delivery Policy — BuyPremiumTools',
  description: 'How instant downloads, genuine license keys, and personal AI subscriptions are delivered after checkout.',
};

export default function DeliveryPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-12 space-y-8">
      <div className="space-y-3 border-b border-zinc-200 dark:border-white/10 pb-6">
        <span className="inline-flex items-center gap-2 rounded-full bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 px-3.5 py-1 text-xs font-bold">
          <Zap className="h-4 w-4" /> Fast Digital Fulfillment
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
          Digital Delivery Policy
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Last updated: December 2026 • 100% Electronic Delivery via Dashboard, Email &amp; WhatsApp
        </p>
      </div>

      <div className="rounded-3xl bg-white dark:bg-[#111116] border border-zinc-200/90 dark:border-white/10 p-6 sm:p-10 space-y-8 text-zinc-700 dark:text-zinc-300 leading-relaxed shadow-sm">
        <section className="space-y-2.5">
          <h2 className="text-xl font-extrabold text-zinc-900 dark:text-white">1. How Digital Delivery Works</h2>
          <p>
            All products on <strong>BuyPremiumTools</strong> are delivered electronically — there are zero shipping fees and no physical parcels. After you submit your bKash, Nagad, Rocket, or Upay payment with your Transaction ID (TrxID), our admin team verifies the transfer and immediately triggers fulfillment.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="rounded-2xl bg-zinc-50 dark:bg-white/5 border border-zinc-200/80 dark:border-white/10 p-4 space-y-2">
              <Download className="h-6 w-6 text-blue-500" />
              <h3 className="font-bold text-zinc-900 dark:text-white">Downloadable Files</h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                WordPress themes, plugins, and templates unlock instantly under <strong>My Downloads</strong> with private signed URLs.
              </p>
            </div>
            <div className="rounded-2xl bg-zinc-50 dark:bg-white/5 border border-zinc-200/80 dark:border-white/10 p-4 space-y-2">
              <KeyRound className="h-6 w-6 text-emerald-500" />
              <h3 className="font-bold text-zinc-900 dark:text-white">Software License Keys</h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Genuine retail keys are assigned automatically to your account under <strong>Licenses</strong> with 1-click copy.
              </p>
            </div>
            <div className="rounded-2xl bg-zinc-50 dark:bg-white/5 border border-zinc-200/80 dark:border-white/10 p-4 space-y-2">
              <Sparkles className="h-6 w-6 text-orange-500" />
              <h3 className="font-bold text-zinc-900 dark:text-white">AI Subscriptions</h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Personal plans like Gemini AI Pro (18M + 5TB) are activated on your Gmail and delivered with an invite link/note under <strong>Subscriptions</strong>.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-xl font-extrabold text-zinc-900 dark:text-white flex items-center gap-2">
            <Clock className="h-5 w-5 text-orange-500" /> 2. Verification &amp; Delivery Timeframe
          </h2>
          <ul className="list-disc pl-6 space-y-1.5">
            <li><strong>Standard Hours (9:00 AM – 11:59 PM BST):</strong> 5 to 30 minutes after submitting your valid Transaction ID (TrxID).</li>
            <li><strong>Late Night Orders (12:00 AM – 8:59 AM BST):</strong> Processed with top priority first thing in the morning.</li>
            <li><strong>Custom Account Activations:</strong> Certain personal upgrades may take up to 1–3 hours depending on email invitation confirmation from the customer.</li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-xl font-extrabold text-zinc-900 dark:text-white">3. Confirmation via Email &amp; WhatsApp</h2>
          <p>
            As soon as our admin confirms your payment and activates your order, you will be notified through:
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <span className="inline-flex items-center gap-2 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 px-4 py-2 text-sm font-semibold">
              <Mail className="h-4 w-4" /> Email Notification
            </span>
            <span className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-4 py-2 text-sm font-semibold">
              <MessageCircle className="h-4 w-4" /> WhatsApp Confirmation
            </span>
          </div>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-xl font-extrabold text-zinc-900 dark:text-white">4. Need Help Tracking Your Order?</h2>
          <p>
            You can check your live order status anytime on our{' '}
            <Link href="/track-order" className="text-orange-500 hover:underline font-semibold">Track Order</Link> page or inside your{' '}
            <Link href="/customer/orders" className="text-orange-500 hover:underline font-semibold">Customer Dashboard</Link>.
          </p>
        </section>
      </div>
    </div>
  );
}
