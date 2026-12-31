'use client';

import { useState } from 'react';
import { Mail, MessageCircle, MapPin, Send } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { useApp } from '@/contexts/AppContext';

export default function ContactPage() {
  const { notify, siteSettings } = useApp();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const info = siteSettings?.site_info || {};
  const supportEmail = info.support_email || info.email || 'support@buypremiumtools.com';
  const supportPhone = info.whatsapp || info.phone || '+880 1700-000000';
  const address = info.address || 'Dhaka, Bangladesh';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch('/contact', { method: 'POST', body: JSON.stringify(form) });
      setSent(true);
      setForm({ name: '', email: '', subject: '', message: '' });
      notify('Message sent! Our team will reply soon.');
    } catch (err) {
      notify(err.message || 'Could not send message', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-5 space-y-4">
        <h1 className="text-3xl font-extrabold text-zinc-900 dark:text-white">Contact Support</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Need help with an order, license key, or AI subscription activation? Reach out anytime.
        </p>
        <div className="rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200/90 dark:border-white/10 p-5 space-y-4 text-sm shadow-sm">
          <div className="flex items-center gap-3">
            <Mail className="h-5 w-5 text-orange-500 shrink-0" />
            <div><p className="font-bold text-zinc-900 dark:text-white">Email</p><p className="text-xs text-zinc-500">{supportEmail}</p></div>
          </div>
          <div className="flex items-center gap-3">
            <MessageCircle className="h-5 w-5 text-emerald-600 shrink-0" />
            <div><p className="font-bold text-zinc-900 dark:text-white">WhatsApp</p><p className="text-xs text-zinc-500">{supportPhone}</p></div>
          </div>
          <div className="flex items-center gap-3">
            <MapPin className="h-5 w-5 text-zinc-400 shrink-0" />
            <div><p className="font-bold text-zinc-900 dark:text-white">Location</p><p className="text-xs text-zinc-500">{address}</p></div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200/90 dark:border-white/10 p-6 sm:p-8 shadow-sm">
        {sent ? (
          <div className="py-10 text-center space-y-3">
            <h2 className="text-xl font-extrabold text-emerald-600">Message Received!</h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">We will get back to you shortly via Email or WhatsApp.</p>
            <button onClick={() => setSent(false)} className="btn-secondary">Send Another</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" placeholder="Your Name *" />
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" placeholder="Email Address *" />
            </div>
            <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="input-field" placeholder="Subject" />
            <textarea required rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="input-field" placeholder="How can we help?" />
            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              <Send className="h-4 w-4" /> {submitting ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
