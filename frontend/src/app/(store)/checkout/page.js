'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck, Tag, Lock, Copy, Check, Smartphone } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { apiFetch } from '@/lib/api/client';
import { formatPrice } from '@/lib/utils/format';

const BASE_PAYMENT_OPTIONS = [
  {
    id: 'bkash',
    label: 'bKash',
    type: 'Personal (Send Money)',
    number: '01700-000000',
    badgeBg: 'bg-[#E2136E]',
    ring: 'border-[#E2136E] bg-pink-50/70 dark:bg-pink-500/15 ring-2 ring-[#E2136E]/20',
    instruction: 'Open bKash app or dial *247#, choose "Send Money", and send the exact order total.',
    enabled: true,
  },
  {
    id: 'nagad',
    label: 'Nagad',
    type: 'Personal (Send Money)',
    number: '01700-000000',
    badgeBg: 'bg-[#F6921E]',
    ring: 'border-[#F6921E] bg-orange-50/70 dark:bg-orange-500/15 ring-2 ring-[#F6921E]/20',
    instruction: 'Open Nagad app or dial *167#, choose "Send Money", and send the exact order total.',
    enabled: true,
  },
  {
    id: 'rocket',
    label: 'Rocket',
    type: 'Personal (Send Money)',
    number: '01700-000000',
    badgeBg: 'bg-[#8C3494]',
    ring: 'border-[#8C3494] bg-purple-50/70 dark:bg-purple-500/15 ring-2 ring-[#8C3494]/20',
    instruction: 'Open Rocket app or dial *322#, choose "Send Money", and send the exact order total.',
    enabled: true,
  },
  {
    id: 'upay',
    label: 'Upay',
    type: 'Personal (Send Money)',
    number: '01700-000000',
    badgeBg: 'bg-[#0052A5]',
    ring: 'border-[#0052A5] bg-blue-50/70 dark:bg-blue-500/15 ring-2 ring-[#0052A5]/20',
    instruction: 'Open Upay app or dial *268#, choose "Send Money", and send the exact order total.',
    enabled: true,
  },
];

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, user, notify, refreshCart } = useApp();

  const [paymentOptions, setPaymentOptions] = useState(BASE_PAYMENT_OPTIONS);
  const [form, setForm] = useState({
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    city: 'Dhaka',
    address: '',
    customer_note: '',
    payment_method: 'bkash',
    sender_number: '',
    trx_id: '',
  });
  const [copied, setCopied] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Load admin-configured payment methods (supports both custom array and legacy object)
  useEffect(() => {
    apiFetch('/settings/public')
      .then((r) => {
        const pm = r.data?.payment_methods;
        if (!pm) return;
        let normalized = [];
        if (Array.isArray(pm)) {
          normalized = pm
            .filter((m) => m && m.enabled !== false)
            .map((m) => ({
              id: m.id,
              label: m.label || m.id,
              type: m.account_type || 'Personal (Send Money)',
              number: m.number || '',
              color: m.color || '#f97316',
              badgeBg: '',
              ring: 'border-orange-500 bg-orange-50/70 dark:bg-orange-500/15 ring-2 ring-orange-500/20',
              instruction: m.instruction || '',
              enabled: true,
            }));
        } else if (typeof pm === 'object') {
          normalized = BASE_PAYMENT_OPTIONS.map((base) => {
            const cfg = pm[base.id];
            if (!cfg) return base;
            return {
              ...base,
              enabled: cfg.enabled !== false,
              label: cfg.label || base.label,
              number: cfg.number || base.number,
              type: cfg.account_type || base.type,
              instruction: cfg.instruction || base.instruction,
            };
          }).filter((m) => m.enabled);
        }
        if (normalized.length > 0) {
          setPaymentOptions(normalized);
          setForm((prev) => ({
            ...prev,
            payment_method: normalized.some((x) => x.id === prev.payment_method) ? prev.payment_method : normalized[0].id,
          }));
        }
      })
      .catch(() => { });
  }, []);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        customer_name: prev.customer_name || user.full_name || '',
        customer_email: prev.customer_email || user.email || '',
        customer_phone: prev.customer_phone || user.phone || '',
      }));
    }
  }, [user]);

  const selectedMethod = paymentOptions.find((m) => m.id === form.payment_method) || paymentOptions[0];

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(selectedMethod.number.replace(/-/g, ''));
      setCopied(true);
      notify(`${selectedMethod.label} number copied!`);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      notify('Could not copy number', 'error');
    }
  };

  const handleApplyCoupon = async () => {
    if (!couponInput.trim() || !cart.items?.length) return;
    setApplyingCoupon(true);
    try {
      const res = await apiFetch('/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({
          code: couponInput.trim(),
          items: cart.items.map((i) => ({ product_id: i.product_id, variation_id: i.variation_id || null, quantity: i.quantity })),
        }),
      });
      setAppliedCoupon(res.data);
      notify(`Coupon ${res.data.code} applied!`);
    } catch (err) {
      setAppliedCoupon(null);
      notify(err.message || 'Invalid coupon', 'error');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!cart.items || cart.items.length === 0) return;
    if (!form.sender_number.trim() || !form.trx_id.trim()) {
      notify(`Please enter your ${selectedMethod.label} sender number and Transaction ID (TrxID).`, 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch('/checkout', {
        method: 'POST',
        body: JSON.stringify({
          customer_name: form.customer_name,
          customer_email: form.customer_email,
          customer_phone: form.customer_phone,
          billing_address: { city: form.city, address: form.address, country: 'Bangladesh' },
          payment_method: form.payment_method,
          coupon_code: appliedCoupon?.code || null,
          customer_note: form.customer_note,
          payer_details: {
            method: form.payment_method,
            sender_number: form.sender_number.trim(),
            trx_id: form.trx_id.trim(),
          },
          items: cart.items.map((i) => ({ product_id: i.product_id, variation_id: i.variation_id || null, quantity: i.quantity })),
        }),
      });
      await refreshCart();
      const { flow, order, payment } = res.data;
      const trxOut = encodeURIComponent(form.trx_id.trim() || payment?.transaction_id || '');
      router.push(
        `/checkout/success?order=${order.order_number}&txn=${trxOut}&method=${encodeURIComponent(selectedMethod.label)}&flow=${flow || 'manual_mobile_payment'}`
      );
    } catch (err) {
      notify(err.message || 'Checkout failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const subtotal = Number(cart.subtotal || 0);
  const discount = Number(appliedCoupon?.discount_amount || 0);
  const finalTotal = Math.max(0, subtotal - discount);

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Your cart is empty</h1>
        <Link href="/shop" className="btn-primary mt-5">Return to Shop</Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1420px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-6">Secure Checkout</h1>
      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="card p-6 space-y-4">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">1. Billing &amp; Delivery Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input required value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} placeholder="Full Name *" className="input-field" />
              <input type="email" required value={form.customer_email} onChange={(e) => setForm({ ...form, customer_email: e.target.value })} placeholder="Email Address *" className="input-field" />
              <input required value={form.customer_phone} onChange={(e) => setForm({ ...form, customer_phone: e.target.value })} placeholder="Phone / WhatsApp *" className="input-field" />
              <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City" className="input-field" />
            </div>
            <textarea rows={2} value={form.customer_note} onChange={(e) => setForm({ ...form, customer_note: e.target.value })} placeholder="Enter your Gmail address & activation note (optional)" className="input-field" />
          </div>

          {/* 2. Mobile Banking Payment (bKash, Nagad, Rocket, Upay) */}
          <div className="card p-6 space-y-5">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">2. Select Payment Method (bKash / Nagad / Rocket / Upay)</h2>
              <p className="text-sm text-slate-500 mt-1">Send money to our number below, then enter your sender number and Transaction ID (TrxID).</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {paymentOptions.map((opt) => {
                const active = form.payment_method === opt.id;
                return (
                  <button
                    type="button"
                    key={opt.id}
                    onClick={() => setForm({ ...form, payment_method: opt.id })}
                    className={`text-left rounded-2xl border p-3.5 transition flex flex-col items-start gap-2 ${active ? opt.ring : 'border-slate-200 dark:border-white/15 hover:border-slate-300 bg-white dark:bg-[#111116]'
                      }`}
                  >
                    <span
                      style={opt.color ? { backgroundColor: opt.color } : undefined}
                      className={`h-9 w-9 rounded-xl ${opt.badgeBg || 'bg-orange-500'} text-white font-extrabold flex items-center justify-center shrink-0 shadow-sm`}
                    >
                      <Smartphone className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-extrabold text-slate-900 dark:text-white leading-tight">{opt.label}</p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">Send Money</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Method Instructions & Number Box */}
            {selectedMethod && (
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-white/10">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {selectedMethod.label} {selectedMethod.type}
                    </p>
                    <p className="text-2xl font-extrabold tracking-wide text-slate-900 dark:text-white mt-0.5">
                      {selectedMethod.number}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyNumber}
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-orange-500 hover:opacity-90 text-white px-4 py-2.5 text-sm font-semibold transition"
                  >
                    {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
                    <span>{copied ? 'Copied!' : 'Copy Number'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-white dark:bg-[#111116] border border-slate-200 dark:border-white/10 px-4 py-3">
                  <span className="text-sm font-semibold text-slate-600 dark:text-zinc-300">Exact Amount to Send:</span>
                  <span className="text-lg font-extrabold text-orange-600 dark:text-orange-400">{formatPrice(finalTotal)}</span>
                </div>

                <p className="text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
                  {selectedMethod.instruction}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <label className="block text-sm font-bold text-slate-800 dark:text-zinc-200 mb-1.5">
                      Your {selectedMethod.label} Number *
                    </label>
                    <input
                      required
                      value={form.sender_number}
                      onChange={(e) => setForm({ ...form, sender_number: e.target.value })}
                      placeholder="01XXXXXXXXX"
                      className="input-field bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-800 dark:text-zinc-200 mb-1.5">
                      Transaction ID (TrxID) *
                    </label>
                    <input
                      required
                      value={form.trx_id}
                      onChange={(e) => setForm({ ...form, trx_id: e.target.value })}
                      placeholder="e.g. 8N7A6B5C4D"
                      className="input-field bg-white uppercase"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <aside className="lg:col-span-5 card p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">Order Summary</h2>
          <ul className="divide-y divide-slate-100 dark:divide-white/10 max-h-60 overflow-y-auto text-sm">
            {cart.items.map((item) => (
              <li key={item.id} className="py-2.5 flex justify-between gap-2">
                <span><strong>{item.product_title}</strong> × {item.quantity}</span>
                <span className="font-bold">{formatPrice(item.line_total)}</span>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input value={couponInput} onChange={(e) => setCouponInput(e.target.value)} placeholder="Coupon (WELCOME10)" className="input-field pl-10 py-2 text-sm uppercase" />
            </div>
            <button type="button" disabled={applyingCoupon} onClick={handleApplyCoupon} className="btn-secondary py-2 px-4 text-sm">Apply</button>
          </div>
          <div className="space-y-1.5 text-sm border-t border-slate-100 dark:border-white/10 pt-3">
            <div className="flex justify-between text-slate-600 dark:text-zinc-400"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
            {discount > 0 && <div className="flex justify-between text-emerald-600"><span>Discount</span><span>-{formatPrice(discount)}</span></div>}
            <div className="flex justify-between text-lg font-extrabold text-slate-900 dark:text-white pt-2"><span>Total</span><span className="text-orange-600 dark:text-orange-400">{formatPrice(finalTotal)}</span></div>
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
            <Lock className="h-4 w-4" /> {submitting ? 'Confirming Order...' : `Confirm Payment & Place Order (${formatPrice(finalTotal)})`}
          </button>
          <p className="text-xs text-slate-500 flex items-center justify-center gap-1.5"><ShieldCheck className="h-4 w-4 text-emerald-600" /> Verified server-side pricing</p>
        </aside>
      </form>
    </div>
  );
}
