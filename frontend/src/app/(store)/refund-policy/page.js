import Link from 'next/link';
import { RotateCcw, CheckCircle2, XCircle } from 'lucide-react';

export const metadata = {
  title: 'Refund & Replacement Policy — BuyPremiumTools',
  description: 'Clear refund and replacement rules for digital subscriptions, license keys, and downloadable products.',
};

export default function RefundPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-12 space-y-8">
      <div className="space-y-3 border-b border-zinc-200 dark:border-white/10 pb-6">
        <span className="inline-flex items-center gap-2 rounded-full bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 px-3.5 py-1 text-xs font-bold">
          <RotateCcw className="h-4 w-4" /> Buyer Protection
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
          Refund &amp; Replacement Policy
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Last updated: December 2026 • Full-Period Warranty &amp; Fair Refund Guarantee
        </p>
      </div>

      <div className="rounded-3xl bg-white dark:bg-[#111116] border border-zinc-200/90 dark:border-white/10 p-6 sm:p-10 space-y-8 text-zinc-700 dark:text-zinc-300 leading-relaxed shadow-sm">
        <p>
          Because digital products (license keys, downloadable files, and activated AI subscriptions) cannot be physically returned once delivered, we maintain a transparent, customer-first <strong>Replacement &amp; Refund Policy</strong> designed to protect every genuine buyer.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 p-5 space-y-2.5">
            <h2 className="text-base font-extrabold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5" /> Eligible for Refund or Replacement
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-sm">
              <li>Order not delivered within the promised timeframe after payment verification.</li>
              <li>Defective, invalid, or already-redeemed license key that cannot be replaced within 24 hours.</li>
              <li>Subscription fails to activate on your account or stops working during the warranty period and we cannot restore it.</li>
              <li>Duplicate payment sent by mistake for the same order (verified via TrxID).</li>
              <li>Downloadable archive is corrupted and our team cannot provide a working file.</li>
            </ul>
          </div>

          <div className="rounded-2xl bg-rose-50/70 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 p-5 space-y-2.5">
            <h2 className="text-base font-extrabold text-rose-800 dark:text-rose-300 flex items-center gap-2">
              <XCircle className="h-5 w-5" /> Not Eligible for Refund
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-sm">
              <li>Change of mind after a valid license key has been revealed or a digital file has been downloaded.</li>
              <li>Subscriptions already activated and working properly on your account.</li>
              <li>Customer violated third-party provider terms (e.g., sharing credentials or abusing platform policies).</li>
              <li>Incompatibility caused by not checking system requirements listed on the product page.</li>
            </ul>
          </div>
        </div>

        <section className="space-y-2.5">
          <h2 className="text-xl font-extrabold text-zinc-900 dark:text-white">How to Request a Replacement or Refund</h2>
          <ol className="list-decimal pl-6 space-y-2">
            <li>Log in to your <Link href="/customer/support" className="text-orange-500 hover:underline font-semibold">Customer Dashboard → Support &amp; Chat</Link> or message our official WhatsApp.</li>
            <li>Include your <strong>Order Number</strong>, <strong>Transaction ID (TrxID)</strong>, and a screenshot of the issue.</li>
            <li>Our technical team will inspect the issue within 2–12 hours and either issue an immediate replacement or approve a refund.</li>
          </ol>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-xl font-extrabold text-zinc-900 dark:text-white">Refund Processing Time</h2>
          <p>
            Approved refunds are sent directly back to your original <strong>bKash, Nagad, Rocket, or Upay</strong> number within <strong>24 to 72 hours</strong>. Once processed, associated download access or license keys for the refunded order are automatically revoked.
          </p>
        </section>
      </div>
    </div>
  );
}
