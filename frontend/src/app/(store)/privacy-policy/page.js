import Link from 'next/link';
import { Lock, Shield } from 'lucide-react';

export const metadata = {
  title: 'Privacy Policy — BuyPremiumTools',
  description: 'How BuyPremiumTools collects, protects, and uses your personal information, Google sign-in data, and payment records.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-12 space-y-8">
      <div className="space-y-3 border-b border-zinc-200 dark:border-white/10 pb-6">
        <span className="inline-flex items-center gap-2 rounded-full bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 px-3.5 py-1 text-xs font-bold">
          <Lock className="h-4 w-4" /> Data Protection
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
          Privacy Policy
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Last updated: December 2026 • Your Privacy &amp; Account Security Come First
        </p>
      </div>

      <div className="rounded-3xl bg-white dark:bg-[#111116] border border-zinc-200/90 dark:border-white/10 p-6 sm:p-10 space-y-8 text-zinc-700 dark:text-zinc-300 leading-relaxed shadow-sm">
        <section className="space-y-2.5">
          <h2 className="text-xl font-extrabold text-zinc-900 dark:text-white">1. Information We Collect</h2>
          <p>When you create an account, place an order, or contact our support team, we collect only the information necessary to deliver your digital products and secure your account:</p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li><strong>Account Details:</strong> Full name, email address, WhatsApp/phone number, and optional profile photo (auto-imported if you sign in with Google, or uploaded by you).</li>
            <li><strong>Order &amp; Payment Verification Data:</strong> Payment method (bKash/Nagad/Rocket/Upay), sender mobile number, Transaction ID (TrxID), and order history. We never store your mobile banking PIN or OTP.</li>
            <li><strong>Security &amp; Session Metadata:</strong> Browser type, operating system, and IP address to display your active login devices under <strong>Account Security</strong> and prevent unauthorized access.</li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-xl font-extrabold text-zinc-900 dark:text-white">2. How We Use Your Information</h2>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>Verify your payment Transaction ID and fulfill your digital orders, license keys, and subscriptions.</li>
            <li>Notify you via <strong>Email and WhatsApp</strong> when your order is confirmed, delivered, or replied to by support.</li>
            <li>Protect against fraud, chargebacks, and unauthorized account logins.</li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-xl font-extrabold text-zinc-900 dark:text-white">3. Google Sign-In &amp; Password Protection</h2>
          <p>
            Passwords created on BuyPremiumTools are hashed with industry-standard <code>bcrypt</code> encryption and are never stored in plain text. If you choose <strong>Continue with Google</strong>, we verify your token cryptographically against Google&apos;s official public keys and only read your basic profile (name, email, and avatar).
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-xl font-extrabold text-zinc-900 dark:text-white">4. Data Sharing &amp; Storage</h2>
          <p>
            We <strong>never sell, rent, or trade</strong> your personal data, email address, or WhatsApp number to third-party marketers. Data is stored securely on encrypted cloud infrastructure with strict role-based access control.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-xl font-extrabold text-zinc-900 dark:text-white">5. Your Rights</h2>
          <p>
            You may update your profile details, change your password, or review active login devices at any time inside your Customer Dashboard. To request account deletion or a copy of your data, please contact us via our{' '}
            <Link href="/contact" className="text-orange-500 hover:underline font-semibold">Contact Page</Link>.
          </p>
        </section>

        <div className="rounded-2xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/25 p-4 flex items-center gap-3 text-sm text-blue-800 dark:text-blue-300">
          <Shield className="h-5 w-5 shrink-0" />
          <span>We never ask for your bKash/Nagad/Rocket/Upay PIN or OTP. Only your Transaction ID (TrxID) is needed to verify orders.</span>
        </div>
      </div>
    </div>
  );
}
