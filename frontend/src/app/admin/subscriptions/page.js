'use client';

import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { Sparkles, Copy, ExternalLink, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { formatDate } from '@/lib/utils/format';
import { useApp } from '@/contexts/AppContext';
import { StatusBadge } from '@/components/ui/DashboardUI';
import { useAdminTable, AdminTableToolbar, AdminTablePagination } from '@/components/admin/AdminTableTools';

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

export default function AdminSubscriptionsPage() {
  const { notify } = useApp();
  const [subs, setSubs] = useState([]);

  const load = () =>
    apiFetch('/admin/subscriptions', { skipCache: true })
      .then((r) => setSubs(r.data || []))
      .catch(() => {});

  useEffect(() => { load(); }, []);

  const tbl = useAdminTable(subs, {
    searchFields: ['user.full_name', 'user.email', 'product.title', 'plan_name', 'order.order_number', 'status'],
    initialPerPage: 10,
  });

  const updateSub = async (id, payload) => {
    await apiFetch(`/admin/subscriptions/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    notify('Subscription updated!');
    load();
  };

  const bulkAction = async (payload, label) => {
    const res = await Swal.fire({
      title: `${label} for ${tbl.selectedIds.length} subscriptions?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#16a34a',
      confirmButtonText: 'Confirm',
    });
    if (!res.isConfirmed) return;
    await Promise.all(
      tbl.selectedIds.map((id) =>
        apiFetch(`/admin/subscriptions/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }).catch(() => {})
      )
    );
    tbl.clearSelection();
    notify(`${label} completed!`);
    load();
  };

  const openDeliverModal = async (sub) => {
    const { url: existingUrl, note: existingNote } = extractAccessInfo(sub);
    const { value: formValues } = await Swal.fire({
      title: 'Deliver / Activate Subscription',
      html: `
        <div style="text-align:left;display:flex;flex-direction:column;gap:12px;margin-top:8px;">
          <div>
            <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Access / Invite URL (optional)</label>
            <input id="swal-sub-url" class="swal2-input" style="margin:0;width:100%;font-size:14px;" placeholder="https://one.google.com/invite/..." value="${existingUrl.replace(/"/g, '&quot;')}" />
          </div>
          <div>
            <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Activation Note / Credentials</label>
            <textarea id="swal-sub-note" class="swal2-textarea" style="margin:0;width:100%;font-size:14px;min-height:90px;" placeholder="Paste activation link, account note, or instructions...">${existingNote.replace(/</g, '&lt;')}</textarea>
          </div>
        </div>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonColor: '#16a34a',
      confirmButtonText: 'Save & Activate',
      preConfirm: () => {
        const access_url = document.getElementById('swal-sub-url')?.value?.trim() || '';
        const note = document.getElementById('swal-sub-note')?.value?.trim() || '';
        if (!access_url && !note) {
          Swal.showValidationMessage('Please enter an Access URL or Activation Note');
          return false;
        }
        return { access_url, note };
      },
    });

    if (!formValues) return;

    await updateSub(sub.id, {
      status: 'active',
      fulfillment_status: 'fulfilled',
      activation_details: {
        ...(sub.activation_details && typeof sub.activation_details === 'object' ? sub.activation_details : {}),
        access_url: formValues.access_url,
        note: formValues.note,
      },
      notes: formValues.note || formValues.access_url,
    });
  };

  const copyValue = (val, label = 'Copied') => {
    if (!val) return;
    navigator.clipboard.writeText(val);
    notify(`${label} copied!`);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-orange-500" /> Subscription Management
      </h1>

      <AdminTableToolbar
        search={tbl.search}
        onSearchChange={tbl.setSearch}
        searchPlaceholder="Search customer, product, order #..."
        perPage={tbl.perPage}
        onPerPageChange={tbl.setPerPage}
        selectedCount={tbl.selectedIds.length}
        onClearSelection={tbl.clearSelection}
        filters={[
          {
            key: 'status',
            value: tbl.filterValues.status,
            onChange: (v) => tbl.setFilter('status', v),
            options: [
              { value: '', label: 'All Status' },
              { value: 'active', label: 'Active' },
              { value: 'pending_activation', label: 'Pending Activation' },
              { value: 'suspended', label: 'Suspended' },
              { value: 'expired', label: 'Expired' },
            ],
          },
        ]}
        bulkActions={[
          { label: 'Extend +30 Days', onClick: () => bulkAction({ extend_days: 30 }, 'Extend +30 days'), variant: 'success' },
          { label: 'Suspend Selected', onClick: () => bulkAction({ status: 'suspended' }, 'Suspend'), variant: 'danger' },
        ]}
      />

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
                <th className="p-4 w-10">
                  <input type="checkbox" checked={tbl.allPageSelected} onChange={tbl.toggleSelectAllPage} className="h-4 w-4 accent-orange-500 rounded" />
                </th>
                <th className="p-4">Customer</th>
                <th className="p-4">Product / Plan</th>
                <th className="p-4">Delivered Access / Note</th>
                <th className="p-4">Status</th>
                <th className="p-4">Expires</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {tbl.paginated.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-zinc-500">No subscriptions found.</td></tr>
              ) : (
                tbl.paginated.map((s) => {
                  const { url, note } = extractAccessInfo(s);
                  const copyTarget = url || note;
                  return (
                    <tr key={s.id} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30">
                      <td className="p-4">
                        <input type="checkbox" checked={tbl.selectedIds.includes(s.id)} onChange={() => tbl.toggleRow(s.id)} className="h-4 w-4 accent-orange-500 rounded" />
                      </td>
                      <td className="p-4">
                        <p className="font-bold">{s.user?.full_name || 'Customer'}</p>
                        <p className="text-xs text-zinc-500">{s.user?.email}</p>
                      </td>
                      <td className="p-4 font-semibold">
                        <p>{s.product?.title || s.plan_name}</p>
                        <p className="text-xs text-zinc-500">{s.order?.order_number}</p>
                      </td>
                      <td className="p-4 max-w-xs">
                        {copyTarget ? (
                          <div className="space-y-1.5">
                            {url && (
                              <div className="flex items-center gap-1.5">
                                <a href={url} target="_blank" rel="noopener noreferrer" className="text-xs font-mono text-blue-600 dark:text-blue-400 hover:underline truncate max-w-[180px]">{url}</a>
                                <button type="button" onClick={() => copyValue(url, 'Subscription URL')} className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-500"><Copy className="h-3.5 w-3.5" /></button>
                                <a href={url} target="_blank" rel="noopener noreferrer" className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 text-blue-600"><ExternalLink className="h-3.5 w-3.5" /></a>
                              </div>
                            )}
                            {note && note !== url && (
                              <div className="flex items-center gap-1.5">
                                <p className="text-xs text-zinc-600 dark:text-zinc-300 truncate max-w-[200px]">{note}</p>
                                <button type="button" onClick={() => copyValue(note, 'Subscription note')} className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-500 shrink-0"><Copy className="h-3.5 w-3.5" /></button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-zinc-400">Not delivered yet</span>
                        )}
                      </td>
                      <td className="p-4"><StatusBadge status={s.status} /></td>
                      <td className="p-4 text-xs text-zinc-500">{formatDate(s.expires_at)}</td>
                      <td className="p-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button onClick={() => openDeliverModal(s)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 text-xs font-semibold transition">
                            <CheckCircle2 className="h-3.5 w-3.5" /> {url || note ? 'Edit Access' : 'Activate'}
                          </button>
                          <button onClick={() => updateSub(s.id, { extend_days: 30 })} className="btn-secondary py-1.5 px-2 text-xs">+30d</button>
                          <button onClick={() => updateSub(s.id, { status: 'suspended' })} className="btn-secondary py-1.5 px-2 text-xs text-rose-600">Suspend</button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <AdminTablePagination page={tbl.page} totalPages={tbl.totalPages} total={tbl.total} perPage={tbl.perPage} onPageChange={tbl.setPage} />
      </div>
    </div>
  );
}
