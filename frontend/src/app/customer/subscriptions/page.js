'use client';

import { useEffect, useState } from 'react';
import { Sparkles, Copy, ExternalLink } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { formatDate } from '@/lib/utils/format';
import { useApp } from '@/contexts/AppContext';
import { EmptyState, StatusBadge } from '@/components/ui/DashboardUI';

function extractAccessInfo(sub) {
  const details = sub?.activation_details && typeof sub.activation_details === 'object' ? sub.activation_details : {};
  let url = String(details.access_url || details.url || '').trim();
  const note = String(details.note || sub?.notes || '').trim();
  if (!url && note) {
    const match = note.match(/https?:\/\/[^\s]+/i);
    if (match) url = match[0];
  }
  return { url, note };
}

export default function CustomerSubscriptionsPage() {
  const { notify } = useApp();
  const [subs, setSubs] = useState([]);

  useEffect(() => {
    apiFetch('/subscriptions', { skipCache: true })
      .then((r) => setSubs(r.data || []))
      .catch(() => {});
  }, []);

  const copyText = (val, label = 'Copied') => {
    if (!val) return;
    navigator.clipboard.writeText(val);
    notify(`${label} copied!`);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-zinc-900 dark:text-white">My Subscriptions</h1>
      {subs.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No subscriptions yet"
          description="Your Gemini Pro, Claude Pro, Adobe CC, and Microsoft 365 subscriptions will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {subs.map((s) => {
            const { url, note } = extractAccessInfo(s);
            return (
              <div
                key={s.id}
                className="rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200/90 dark:border-white/10 p-5 space-y-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                      {s.product?.title || s.plan_name}
                    </h3>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                      {s.plan_name} • Order {s.order?.order_number}
                    </p>
                  </div>
                  <StatusBadge status={s.status} />
                </div>

                <div className="grid grid-cols-2 gap-2 text-sm bg-zinc-50 dark:bg-white/5 p-3 rounded-xl border border-zinc-100 dark:border-white/10">
                  <div>
                    <span className="text-xs text-zinc-400 block">Starts</span>
                    <strong className="text-zinc-900 dark:text-white">{formatDate(s.starts_at)}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-zinc-400 block">Expires</span>
                    <strong className="text-zinc-900 dark:text-white">{formatDate(s.expires_at)}</strong>
                  </div>
                </div>

                {(url || note) && (
                  <div className="space-y-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200/80 dark:border-blue-500/25 p-3.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                      Subscription Access &amp; Note
                    </p>

                    {url && (
                      <div className="flex items-center justify-between gap-2 rounded-lg bg-white dark:bg-[#0b0b0f] border border-blue-100 dark:border-white/10 px-3 py-2">
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-sm text-blue-600 dark:text-blue-400 hover:underline truncate"
                        >
                          {url}
                        </a>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => copyText(url, 'Subscription URL')}
                            className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 dark:bg-white/10 hover:bg-zinc-200 dark:hover:bg-white/20 px-2.5 py-1 text-xs font-semibold text-zinc-800 dark:text-white transition"
                          >
                            <Copy className="h-3.5 w-3.5" /> Copy
                          </button>
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1 text-xs font-semibold transition"
                          >
                            <ExternalLink className="h-3.5 w-3.5" /> Open
                          </a>
                        </div>
                      </div>
                    )}

                    {note && note !== url && (
                      <div className="flex items-start justify-between gap-2 rounded-lg bg-white dark:bg-[#0b0b0f] border border-blue-100 dark:border-white/10 px-3 py-2.5">
                        <p className="text-sm text-zinc-700 dark:text-zinc-200 whitespace-pre-wrap break-words flex-1">
                          {note}
                        </p>
                        <button
                          type="button"
                          onClick={() => copyText(note, 'Activation note')}
                          className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 dark:bg-white/10 hover:bg-zinc-200 dark:hover:bg-white/20 px-2.5 py-1 text-xs font-semibold text-zinc-800 dark:text-white transition shrink-0"
                        >
                          <Copy className="h-3.5 w-3.5" /> Copy
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
