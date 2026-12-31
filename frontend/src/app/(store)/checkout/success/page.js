'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Mail, MessageCircle, ArrowRight, ShieldCheck } from 'lucide-react';

function SuccessContent() {
  const params = useSearchParams();
  const orderNumber = params.get('order') || '';
  const txn = params.get('txn') || '';
  const method = params.get('method') || '';
  const verified = params.get('verified') === 'true';

  return (
    <div className="max-w-2xl mx-auto px-4 py-14">
      <div className="rounded-3xl bg-white dark:bg-[#111116] border border-zinc-200/90 dark:border-white/10 shadow-xl p-8 sm:p-10 text-center space-y-6 animate-fade-in-up">
        <div className="h-20 w-20 rounded-3xl mx-auto flex items-center justify-center bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shadow-sm">
          <CheckCircle2 className="h-11 w-11" />
        </div>

        <div className="space-y-2">
          <span className="inline-block rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-3.5 py-1 text-xs font-bold uppercase tracking-wider">
            Thank You!
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
            {verified ? 'Order Confirmed & Verified!' : 'Payment Received — Under Verification'}
          </h1>
          <p className="text-base text-zinc-600 dark:text-zinc-300 leading-relaxed max-w-lg mx-auto">
            {verified
              ? 'Thank you for your purchase! Your digital products, downloads, or license keys are now unlocked inside your Customer Dashboard.'
              : 'We have received your order and payment Transaction ID (TrxID). Once our admin confirms your payment, we will notify you immediately via Email and WhatsApp.'}
          </p>
        </div>

        {(orderNumber || txn || method) && (
          <div className="rounded-2xl bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10 p-5 text-sm space-y-2.5 text-left">
            {orderNumber && (
              <div className="flex justify-between gap-3">
                <span className="text-zinc-500">Order Number:</span>
                <strong className="font-mono text-zinc-900 dark:text-white">{orderNumber}</strong>
              </div>
            )}
            {method && (
              <div className="flex justify-between gap-3">
                <span className="text-zinc-500">Payment Method:</span>
                <strong className="uppercase text-zinc-900 dark:text-white">{method}</strong>
              </div>
            )}
            {txn && (
              <div className="flex justify-between gap-3">
                <span className="text-zinc-500">Transaction ID (TrxID):</span>
                <span className="font-mono font-extrabold text-orange-600 dark:text-orange-400">{txn}</span>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
          <div className="rounded-2xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200/70 dark:border-blue-500/25 p-4 flex items-start gap-3">
            <Mail className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-zinc-900 dark:text-white">Email Notification</p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                Order receipt &amp; activation details sent to your email once confirmed.
              </p>
            </div>
          </div>
          <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/25 p-4 flex items-start gap-3">
            <MessageCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-zinc-900 dark:text-white">WhatsApp Update</p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                Our admin will message you on WhatsApp as soon as your order is approved.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/customer/orders" className="btn-primary px-6 py-2.5">
            View My Orders <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/track-order" className="btn-secondary px-5 py-2.5">
            Track Order
          </Link>
          <Link href="/shop" className="btn-secondary px-5 py-2.5">
            Continue Shopping
          </Link>
        </div>

        <p className="text-xs text-zinc-500 flex items-center justify-center gap-1.5 pt-2">
          <ShieldCheck className="h-4 w-4 text-emerald-500" /> Protected by BuyPremiumTools Buyer Guarantee
        </p>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-zinc-500">Loading confirmation...</div>}>
      <SuccessContent />
    </Suspense>
  );
}
