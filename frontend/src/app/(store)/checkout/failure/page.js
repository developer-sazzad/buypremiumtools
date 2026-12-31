'use client';

import Link from 'next/link';
import { XCircle, RefreshCw } from 'lucide-react';

export default function CheckoutFailurePage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-16">
      <div className="card p-8 sm:p-10 text-center space-y-5">
        <div className="h-16 w-16 rounded-2xl bg-rose-50 text-rose-600 mx-auto flex items-center justify-center"><XCircle className="h-9 w-9" /></div>
        <h1 className="text-2xl font-extrabold text-slate-900">Payment Failed or Cancelled</h1>
        <p className="text-sm text-slate-600">Your payment could not be verified. You can retry checkout anytime.</p>
        <div className="flex justify-center gap-3">
          <Link href="/checkout" className="btn-primary"><RefreshCw className="h-4 w-4" /> Try Again</Link>
          <Link href="/contact" className="btn-secondary">Contact Support</Link>
        </div>
      </div>
    </div>
  );
}
