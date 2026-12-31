'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { formatDate } from '@/lib/utils/format';
import { useApp } from '@/contexts/AppContext';
import { EmptyState, StatusBadge } from '@/components/ui/DashboardUI';

export default function CustomerDownloadsPage() {
  const { notify } = useApp();
  const [downloads, setDownloads] = useState([]);
  const [downloadingId, setDownloadingId] = useState(null);

  const load = () => apiFetch('/downloads').then((r) => setDownloads(r.data || [])).catch(() => {});
  useEffect(() => { load(); }, []);

  const handleDownload = async (id) => {
    setDownloadingId(id);
    try {
      const res = await apiFetch(`/downloads/${id}/url`);
      window.open(res.data.url, '_blank', 'noopener,noreferrer');
      notify(`Download started (${res.data.file_name})`);
      load();
    } catch (err) {
      notify(err.message || 'Download unavailable', 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-slate-900">My Downloads</h1>
      {downloads.length === 0 ? (
        <EmptyState icon={Download} title="No downloadable files yet" description="Purchased WordPress themes, plugins, and templates unlock here immediately after payment verification." />
      ) : (
        <div className="space-y-4">
          {downloads.map((d) => (
            <div key={d.id} className="card p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-slate-900">{d.product?.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">File: <strong>{d.asset?.file_name}</strong> (v{d.asset?.version || '1.0'}) • Order {d.order?.order_number}</p>
                <p className="text-[11px] text-slate-400 mt-1">Downloads used: {d.download_count} / {d.download_limit ?? '∞'} • Expires: {d.expires_at ? formatDate(d.expires_at) : 'Never'}</p>
              </div>
              {d.is_revoked ? (
                <StatusBadge status="revoked" />
              ) : (
                <button disabled={downloadingId === d.id} onClick={() => handleDownload(d.id)} className="btn-primary text-xs">
                  <Download className="h-3.5 w-3.5" /> {downloadingId === d.id ? 'Generating Link...' : 'Download File'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
