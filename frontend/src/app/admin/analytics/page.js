'use client';

import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import {
  Download, Eye, TrendingUp, Globe, Search, CheckCircle2, Pencil, BarChart3, ExternalLink,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { apiFetch } from '@/lib/api/client';
import { formatPrice } from '@/lib/utils/format';
import { useApp } from '@/contexts/AppContext';
import { StatCard } from '@/components/ui/DashboardUI';

const DEFAULT_SEO_KEYS = [
  { page_key: 'home', label: 'Homepage (/)' },
  { page_key: 'shop', label: 'Shop Catalog (/shop)' },
  { page_key: 'faq', label: 'FAQ (/faq)' },
  { page_key: 'contact', label: 'Contact (/contact)' },
  { page_key: 'about', label: 'About Us (/about)' },
  { page_key: 'terms', label: 'Terms & Conditions (/terms)' },
  { page_key: 'privacy-policy', label: 'Privacy Policy (/privacy-policy)' },
  { page_key: 'refund-policy', label: 'Refund Policy (/refund-policy)' },
  { page_key: 'delivery-policy', label: 'Delivery Policy (/delivery-policy)' },
];

function computePageSeoScore(row) {
  let score = 20;
  if (row?.meta_title && row.meta_title.length >= 20 && row.meta_title.length <= 65) score += 35;
  else if (row?.meta_title) score += 20;
  if (row?.meta_description && row.meta_description.length >= 50 && row.meta_description.length <= 160) score += 35;
  else if (row?.meta_description) score += 20;
  if (row?.og_image || row?.canonical_url) score += 10;
  return Math.min(100, score);
}

export default function AdminAnalyticsPage() {
  const { notify } = useApp();
  const [report, setReport] = useState(null);
  const [seoList, setSeoList] = useState([]);

  const load = () => {
    Promise.all([
      apiFetch('/reports', { skipCache: true }),
      apiFetch('/seo', { skipCache: true }).catch(() => ({ data: [] })),
    ])
      .then(([repRes, seoRes]) => {
        setReport(repRes.data);
        setSeoList(seoRes.data || []);
      })
      .catch(() => {});
  };

  useEffect(() => { load(); }, []);

  const exportCsv = () => {
    if (!report?.productPerformance) return;
    const lines = ['Title,Type,Sales,Price'];
    for (const p of report.productPerformance) {
      lines.push(`"${p.title}",${p.product_type},${p.sales_count},${p.sale_price ?? p.regular_price}`);
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'buypremiumtools-analytics.csv';
    a.click();
  };

  const openSeoEditor = async (pageKey, existing = {}) => {
    const { value: formValues } = await Swal.fire({
      title: `Edit SEO — ${pageKey}`,
      html: `
        <div style="text-align:left;display:flex;flex-direction:column;gap:10px;margin-top:8px;">
          <div>
            <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Meta Title (recommended 30–60 chars)</label>
            <input id="swal-seo-title" class="swal2-input" style="margin:0;width:100%;font-size:14px;" value="${String(existing.meta_title || '').replace(/"/g, '&quot;')}" placeholder="BuyPremiumTools — Verified AI Subscriptions & Digital Tools" />
          </div>
          <div>
            <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Meta Description (recommended 80–155 chars)</label>
            <textarea id="swal-seo-desc" class="swal2-textarea" style="margin:0;width:100%;font-size:14px;min-height:80px;" placeholder="Buy genuine Gemini AI Pro, software keys, and digital tools with bKash/Nagad/Rocket/Upay.">${String(existing.meta_description || '').replace(/</g, '&lt;')}</textarea>
          </div>
          <div>
            <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Canonical URL (optional)</label>
            <input id="swal-seo-canon" class="swal2-input" style="margin:0;width:100%;font-size:14px;" value="${String(existing.canonical_url || '').replace(/"/g, '&quot;')}" placeholder="https://buypremiumtools.com/${pageKey === 'home' ? '' : pageKey}" />
          </div>
          <div>
            <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">OG Share Image URL (optional)</label>
            <input id="swal-seo-og" class="swal2-input" style="margin:0;width:100%;font-size:14px;" value="${String(existing.og_image || '').replace(/"/g, '&quot;')}" placeholder="https://..." />
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonColor: '#f97316',
      confirmButtonText: 'Save SEO',
      preConfirm: () => ({
        page_key: pageKey,
        meta_title: document.getElementById('swal-seo-title')?.value?.trim() || '',
        meta_description: document.getElementById('swal-seo-desc')?.value?.trim() || '',
        canonical_url: document.getElementById('swal-seo-canon')?.value?.trim() || '',
        og_image: document.getElementById('swal-seo-og')?.value?.trim() || '',
      }),
    });

    if (!formValues) return;
    try {
      await apiFetch('/seo', { method: 'PUT', body: JSON.stringify(formValues) });
      notify(`SEO metadata saved for "${pageKey}"!`);
      load();
    } catch (err) {
      notify(err.message || 'Failed to save SEO', 'error');
    }
  };

  if (!report) {
    return <div className="card p-8 text-center text-sm text-zinc-500">Loading Traffic &amp; SEO Analytics...</div>;
  }

  const traffic = report.traffic || { totalVisits: 0, todayVisits: 0, conversionRate: 0, dailyVisits: [], topPages: [], topReferrers: [] };
  const seoSummary = report.seoSummary || { score: 0, configuredPages: 0, productsWithSeo: 0, totalProducts: 0 };

  const seoMap = new Map((seoList || []).map((r) => [r.page_key, r]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-xl font-extrabold flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-orange-500" /> Website Traffic, Revenue &amp; SEO Analytics
          </h1>
          <p className="text-sm text-zinc-500">Live visitor counts, top pages, search engine health, and revenue breakdown.</p>
        </div>
        <div className="flex items-center gap-2">
          <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="btn-secondary text-sm py-2">
            <ExternalLink className="h-4 w-4" /> Sitemap
          </a>
          <button onClick={exportCsv} className="btn-primary text-sm py-2">
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* Traffic + Revenue + SEO KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Website Visits"
          value={traffic.totalVisits.toLocaleString()}
          icon={Eye}
          tone="orange"
          subtext={`${traffic.todayVisits} visits today`}
        />
        <StatCard
          label="Conversion Rate"
          value={`${traffic.conversionRate}%`}
          icon={TrendingUp}
          tone="blue"
          subtext={`${report.revenueSummary.paidOrderCount} paid / ${report.revenueSummary.orderCount} orders`}
        />
        <StatCard
          label="Gross Paid Revenue"
          value={formatPrice(report.revenueSummary.grossPaidRevenue)}
          icon={Globe}
          tone="emerald"
          subtext={`Discounts: ${formatPrice(report.revenueSummary.totalDiscounts)}`}
        />
        <StatCard
          label="SEO Health Score"
          value={`${seoSummary.score}/100`}
          icon={Search}
          tone="indigo"
          subtext={`${seoSummary.configuredPages} pages • ${seoSummary.productsWithSeo}/${seoSummary.totalProducts} products`}
        />
      </div>

      {/* 7-Day Website Visits Chart + Top Visited Pages */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 card p-6">
          <h2 className="text-base font-bold mb-1">7-Day Website Visits</h2>
          <p className="text-xs text-zinc-500 mb-4">Real-time page views tracked across your storefront</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={traffic.dailyVisits || []}>
                <defs>
                  <linearGradient id="visitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" opacity={0.4} />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="visits" stroke="#2563eb" strokeWidth={2.5} fill="url(#visitGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 card p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold">Top Visited Pages</h2>
            <p className="text-xs text-zinc-500">Most viewed storefront URLs</p>
          </div>
          {traffic.topPages.length === 0 ? (
            <p className="text-sm text-zinc-400 py-6 text-center">Browse storefront pages to record visits.</p>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-sm">
              {traffic.topPages.map((p) => (
                <div key={p.path} className="py-2.5 flex items-center justify-between gap-2">
                  <span className="font-mono text-xs truncate">{p.path}</span>
                  <span className="rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 px-2.5 py-0.5 text-xs font-bold shrink-0">
                    {p.visits}
                  </span>
                </div>
              ))}
            </div>
          )}

          {traffic.topReferrers.length > 0 && (
            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
              <h3 className="text-xs font-bold uppercase text-zinc-500">Traffic Sources</h3>
              <div className="flex flex-wrap gap-1.5">
                {traffic.topReferrers.map((r) => (
                  <span key={r.source} className="rounded-lg bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1 text-xs font-semibold">
                    {r.source}: <strong>{r.visits}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SEO Manager Table */}
      <div className="card overflow-hidden">
        <div className="p-5 border-b border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" /> On-Page SEO Manager &amp; Score Audit
            </h2>
            <p className="text-xs text-zinc-500">Optimize Meta Titles, Descriptions, Canonical URLs &amp; OpenGraph images for Google indexing.</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
                <th className="p-4">Page</th>
                <th className="p-4">Meta Title</th>
                <th className="p-4">Meta Description</th>
                <th className="p-4">SEO Score</th>
                <th className="p-4 text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {DEFAULT_SEO_KEYS.map((item) => {
                const row = seoMap.get(item.page_key) || {};
                const score = computePageSeoScore(row);
                const scoreColor =
                  score >= 80
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400'
                    : score >= 50
                      ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-400'
                      : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-400';

                return (
                  <tr key={item.page_key} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    <td className="p-4 font-bold whitespace-nowrap">{item.label}</td>
                    <td className="p-4 max-w-xs truncate text-zinc-700 dark:text-zinc-300">
                      {row.meta_title || <span className="text-zinc-400 italic">Not configured</span>}
                    </td>
                    <td className="p-4 max-w-sm truncate text-zinc-500">
                      {row.meta_description || <span className="text-zinc-400 italic">Not configured</span>}
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-bold ${scoreColor}`}>
                        {score} / 100
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <button
                        type="button"
                        onClick={() => openSeoEditor(item.page_key, row)}
                        className="btn-secondary py-1.5 px-3 text-xs"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit SEO
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Gateway Breakdown */}
      <div className="card p-5">
        <h2 className="text-base font-bold mb-3">Payment Method Revenue Breakdown</h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-sm">
          {(report.paymentBreakdown || []).map((g) => (
            <div key={g.gateway} className="rounded-xl bg-zinc-50 dark:bg-zinc-900/50 p-4 border border-zinc-200/80 dark:border-zinc-800">
              <p className="font-bold uppercase text-zinc-600 dark:text-zinc-300">{g.gateway}</p>
              <p className="text-lg font-extrabold text-orange-600 dark:text-orange-400 mt-1">{formatPrice(g.total)}</p>
              <p className="text-xs text-zinc-500">{g.count} transactions</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
