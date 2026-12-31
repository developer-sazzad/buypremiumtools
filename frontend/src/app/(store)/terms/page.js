import Link from 'next/link';
import { FileText, ShieldCheck } from 'lucide-react';

export const metadata = {
  title: 'Terms & Conditions — BuyPremiumTools',
  description: 'Terms of service, digital licensing rules, payment verification, and warranty policies for BuyPremiumTools.',
};

export default function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-12 space-y-8">
      <div className="space-y-3 border-b border-zinc-200 dark:border-white/10 pb-6">
        <span className="inline-flex items-center gap-2 rounded-full bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 px-3.5 py-1 text-xs font-bold">
          <FileText className="h-4 w-4" /> Legal Agreement
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
          Terms &amp; Conditions
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Last updated: December 2026 • Effective for all purchases on BuyPremiumTools
        </p>
      </div>

      <div className="rounded-3xl bg-white dark:bg-[#111116] border border-zinc-200/90 dark:border-white/10 p-6 sm:p-10 space-y-8 text-zinc-700 dark:text-zinc-300 leading-relaxed shadow-sm">
        <section className="space-y-2.5">
          <h2 className="text-xl font-extrabold text-zinc-900 dark:text-white">1. Acceptance of Terms</h2>
          <p>
            By accessing, registering an account, or purchasing digital products from <strong>BuyPremiumTools</strong>, you agree to be bound by these Terms &amp; Conditions, our{' '}
            <Link href="/privacy-policy" className="text-orange-500 hover:underline font-semibold">Privacy Policy</Link>,{' '}
            <Link href="/refund-policy" className="text-orange-500 hover:underline font-semibold">Refund Policy</Link>, and{' '}
            <Link href="/delivery-policy" className="text-orange-500 hover:underline font-semibold">Digital Delivery Policy</Link>.
            If you do not agree with any part of these terms, please refrain from using our services.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-xl font-extrabold text-zinc-900 dark:text-white">2. Digital Products &amp; Services</h2>
          <p>
            BuyPremiumTools sells digital goods exclusively, including AI tool subscriptions (such as Google Gemini AI Pro, Claude Pro, Cursor Pro), genuine software license keys, WordPress themes and plugins, and developer templates. No physical shipping is involved.
          </p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>Product specifications, plan duration, and activation requirements are displayed clearly on each product page.</li>
            <li>Prices are listed in BDT (৳) and calculated server-side to guarantee accuracy and prevent tampering.</li>
            <li>We reserve the right to update product pricing, promotional discounts, or availability at any time without prior notice (existing confirmed orders are unaffected).</li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-xl font-extrabold text-zinc-900 dark:text-white">3. Payments &amp; Verification</h2>
          <p>
            We accept mobile financial service payments via <strong>bKash, Nagad, Rocket, and Upay</strong>. Customers must send the exact payable order total to our official payment number shown at checkout and submit their valid Sender Number and Transaction ID (TrxID).
          </p>
          <p>
            Orders remain in <em>Pending Verification</em> until our admin team confirms receipt of funds. Submitting fabricated, duplicate, or altered Transaction IDs will result in immediate order cancellation and account suspension.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-xl font-extrabold text-zinc-900 dark:text-white">4. Account Security &amp; Fair Usage</h2>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>You are responsible for maintaining the confidentiality of your BuyPremiumTools account credentials and reviewing active login devices under <strong>Account Security</strong>.</li>
            <li>Personal subscriptions and single-seat license keys are licensed strictly for the buyer&apos;s personal or authorized business use and may not be resold, redistributed, or publicly shared.</li>
            <li>Automated abuse, scraping, or unauthorized redistribution of downloadable assets will result in download revocation without refund.</li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-xl font-extrabold text-zinc-900 dark:text-white">5. Warranty &amp; Support</h2>
          <p>
            All subscriptions and software keys carry the warranty period stated on the product listing. If you encounter an issue during your warranty period, contact us via your Customer Dashboard Support Ticket or official WhatsApp with your Order Number. We will repair, reactivate, or replace the product according to our Refund &amp; Replacement Policy.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-xl font-extrabold text-zinc-900 dark:text-white">6. Contact Information</h2>
          <p>
            For legal inquiries or billing questions, please reach out through our{' '}
            <Link href="/contact" className="text-orange-500 hover:underline font-semibold">Contact Page</Link> or open a support ticket from your dashboard.
          </p>
        </section>

        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 p-4 flex items-center gap-3 text-sm text-emerald-800 dark:text-emerald-300">
          <ShieldCheck className="h-5 w-5 shrink-0" />
          <span>All orders on BuyPremiumTools are backed by transparent verification, genuine fulfillment, and dedicated customer support.</span>
        </div>
      </div>
    </div>
  );
}
