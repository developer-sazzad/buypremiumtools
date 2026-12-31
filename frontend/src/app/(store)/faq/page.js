'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, HelpCircle, Search, MessageCircle, ShieldCheck } from 'lucide-react';

const FAQ_DATA = [
  {
    category: 'Orders & Delivery',
    q: 'How will I receive my digital product after placing an order?',
    a: 'Once you complete payment via bKash, Nagad, Rocket, or Upay and submit your Transaction ID (TrxID), our team verifies the payment (typically within 5–30 minutes during active hours). As soon as your order is confirmed, you will receive an instant notification via Email and WhatsApp, and your download links, license keys, or subscription details will unlock inside your Customer Dashboard.',
  },
  {
    category: 'Orders & Delivery',
    q: 'How long does payment verification take?',
    a: 'Most bKash, Nagad, Rocket, and Upay payments are verified within 5 to 30 minutes between 9:00 AM and 11:59 PM (BST). Orders placed late at night are verified first thing in the morning. For urgent orders, you can share your Order Number directly on our Live Chat or WhatsApp.',
  },
  {
    category: 'AI Subscriptions',
    q: 'How does the Google Gemini AI Pro (18 Months + 5TB Storage) activation work?',
    a: 'Google Gemini AI Pro is activated directly on your personal Gmail account so all your chats, Google Drive 5TB storage, and Workspace integrations remain 100% private to you. After checkout, you can provide your Gmail address in the order note or coordinate activation securely with our support team via Live Chat or WhatsApp.',
  },
  {
    category: 'AI Subscriptions',
    q: 'Are AI subscriptions shared accounts or personal plans?',
    a: 'We clearly label every product on its product page. Our flagship Gemini AI Pro 18-Month plan is a private personal-account activation — nobody else has access to your files, prompts, or Google Drive storage.',
  },
  {
    category: 'Payments & Billing',
    q: 'Which payment methods do you accept?',
    a: 'We accept bKash, Nagad, Rocket, and Upay (Send Money). Simply choose your preferred wallet at checkout, send the exact order total to the displayed merchant/personal number, enter your sender number and Transaction ID (TrxID), and submit.',
  },
  {
    category: 'Payments & Billing',
    q: 'Can I use a coupon code for an additional discount?',
    a: 'Yes! Enter any active promotional code (such as WELCOME10) in the Coupon box on the Checkout page and click Apply. Your discount is calculated and verified server-side before you send payment.',
  },
  {
    category: 'Licenses & Downloads',
    q: 'Are your Windows, Office, and software license keys genuine?',
    a: 'Yes. All software license keys are 100% genuine retail or volume keys sourced from authorized distributors. Keys are delivered directly to your Customer Dashboard under "Licenses" with one-click copy and activation instructions.',
  },
  {
    category: 'Licenses & Downloads',
    q: 'How do WordPress themes, plugins, and Next.js template downloads work?',
    a: 'Once your order is verified, private time-limited signed download links are generated in your Customer Dashboard under "Downloads". All files are scanned, clean, and ready for immediate installation.',
  },
  {
    category: 'Warranty & Refunds',
    q: 'What warranty do you provide on subscriptions and license keys?',
    a: 'Every subscription includes a full-period service warranty matching the plan duration listed on the product page. If you ever face an activation or access issue, open a Support Ticket from your dashboard or message us on WhatsApp and we will resolve or replace it promptly.',
  },
  {
    category: 'Warranty & Refunds',
    q: 'What is your refund policy if a product cannot be activated?',
    a: 'If we are unable to deliver or activate your purchased digital product as described, or if a key is defective and cannot be replaced, you are eligible for a 100% refund back to your bKash, Nagad, Rocket, or Upay account within 24–72 hours. See our Refund Policy page for full details.',
  },
];

const CATEGORIES = ['All', 'Orders & Delivery', 'AI Subscriptions', 'Payments & Billing', 'Licenses & Downloads', 'Warranty & Refunds'];

export default function FaqPage() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [openIndex, setOpenIndex] = useState(0);

  const filtered = FAQ_DATA.filter((item) => {
    const matchCat = activeCategory === 'All' || item.category === activeCategory;
    const q = search.trim().toLowerCase();
    const matchSearch = !q || item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-12 space-y-8">
      {/* Header */}
      <div className="text-center space-y-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 px-4 py-1.5 text-xs font-bold">
          <HelpCircle className="h-4 w-4" /> Help Center &amp; FAQs
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
          Frequently Asked Questions
        </h1>
        <p className="text-base text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto">
          Everything you need to know about ordering, bKash/Nagad/Rocket/Upay payments, AI subscription activation, and warranty support.
        </p>
      </div>

      {/* Search + Category Filter Pills */}
      <div className="space-y-4">
        <div className="relative max-w-xl mx-auto">
          <Search className="h-4 w-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search questions (e.g. Gemini, bKash, refund, license)..."
            className="w-full rounded-2xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#111116] pl-11 pr-4 py-3 text-base text-zinc-900 dark:text-white focus:border-orange-500 focus:outline-none shadow-sm"
          />
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => { setActiveCategory(cat); setOpenIndex(0); }}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold border transition ${
                activeCategory === cat
                  ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                  : 'border-zinc-200 dark:border-white/15 bg-white dark:bg-[#111116] text-zinc-700 dark:text-zinc-300 hover:border-orange-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Accordion */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-white/10 p-10 text-center text-zinc-500">
            No matching questions found. Try a different keyword or contact our support team below.
          </div>
        ) : (
          filtered.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.q}
                className={`rounded-2xl border bg-white dark:bg-[#111116] transition-all duration-200 overflow-hidden ${
                  isOpen
                    ? 'border-orange-400 dark:border-orange-500/60 shadow-md'
                    : 'border-zinc-200/90 dark:border-white/10 hover:border-zinc-300 dark:hover:border-white/20'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4"
                >
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-orange-500 block mb-1">
                      {item.category}
                    </span>
                    <span className="text-base font-bold text-zinc-900 dark:text-white">
                      {item.q}
                    </span>
                  </div>
                  <ChevronDown
                    className={`h-5 w-5 text-zinc-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-orange-500' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 pt-1 text-base text-zinc-600 dark:text-zinc-300 leading-relaxed border-t border-zinc-100 dark:border-white/10 animate-fade-in-up">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Support CTA */}
      <div className="rounded-3xl bg-zinc-900 text-white p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-5">
        <div className="space-y-1 text-center sm:text-left">
          <h2 className="text-xl font-extrabold flex items-center justify-center sm:justify-start gap-2">
            <ShieldCheck className="h-5 w-5 text-orange-400" /> Still have questions?
          </h2>
          <p className="text-sm text-zinc-300">
            Chat with our support team live or send us a message anytime.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/contact" className="inline-flex items-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white px-5 py-2.5 text-sm font-bold transition">
            <MessageCircle className="h-4 w-4" /> Contact Support
          </Link>
          <Link href="/shop" className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 text-white px-5 py-2.5 text-sm font-bold transition">
            Browse Shop
          </Link>
        </div>
      </div>
    </div>
  );
}
