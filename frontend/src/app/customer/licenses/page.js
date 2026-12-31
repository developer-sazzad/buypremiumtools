'use client';

import { useEffect, useState } from 'react';
import { KeyRound, Copy } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { formatDate } from '@/lib/utils/format';
import { useApp } from '@/contexts/AppContext';
import { EmptyState, StatusBadge } from '@/components/ui/DashboardUI';

export default function CustomerLicensesPage() {
  const { notify } = useApp();
  const [keys, setKeys] = useState([]);
  useEffect(() => { apiFetch('/licenses').then((r) => setKeys(r.data || [])).catch(() => {}); }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-slate-900">My License Keys</h1>
      {keys.length === 0 ? (
        <EmptyState icon={KeyRound} title="No license keys yet" description="Purchased software activation keys are stored securely in this vault." />
      ) : (
        <div className="space-y-3">
          {keys.map((k) => (
            <div key={k.id} className="card p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-slate-900">{k.product?.title}</p>
                <p className="text-xs text-slate-500">Order {k.order?.order_number} • Assigned {formatDate(k.assigned_at)}</p>
                <div className="mt-2 inline-flex items-center gap-2 rounded-lg bg-slate-900 text-emerald-400 font-mono text-xs px-3 py-1.5">
                  <span>{k.license_key}</span>
                  <button onClick={() => { navigator.clipboard.writeText(k.license_key); notify('License key copied!'); }} className="text-white hover:text-emerald-300">
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <StatusBadge status={k.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
