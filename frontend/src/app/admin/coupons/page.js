'use client';

import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { formatPrice } from '@/lib/utils/format';
import { useApp } from '@/contexts/AppContext';
import { StatusBadge } from '@/components/ui/DashboardUI';
import { useAdminTable, AdminTableToolbar, AdminTablePagination } from '@/components/admin/AdminTableTools';

export default function AdminCouponsPage() {
  const { notify } = useApp();
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState({ code: '', discount_type: 'percentage', discount_value: 10, min_order_amount: 0, usage_limit: 100 });

  const load = () =>
    apiFetch('/coupons', { skipCache: true })
      .then((r) => setCoupons(r.data || []))
      .catch(() => {});

  useEffect(() => { load(); }, []);

  const tbl = useAdminTable(coupons, {
    searchFields: ['code', 'discount_type'],
    initialPerPage: 10,
  });

  const create = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/coupons', { method: 'POST', body: JSON.stringify(form) });
      setForm({ code: '', discount_type: 'percentage', discount_value: 10, min_order_amount: 0, usage_limit: 100 });
      notify('Coupon created');
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const bulkDelete = async () => {
    const res = await Swal.fire({
      title: `Delete ${tbl.selectedIds.length} coupons?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      confirmButtonText: 'Delete Selected',
    });
    if (!res.isConfirmed) return;
    await Promise.all(tbl.selectedIds.map((id) => apiFetch(`/coupons/${id}`, { method: 'DELETE' }).catch(() => {})));
    tbl.clearSelection();
    notify('Selected coupons deleted');
    load();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form onSubmit={create} className="lg:col-span-4 card p-5 space-y-3">
        <h2 className="text-base font-bold">Create Coupon</h2>
        <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="CODE (e.g. SAVE25)" className="input-field text-sm uppercase" />
        <select value={form.discount_type} onChange={(e) => setForm({ ...form, discount_type: e.target.value })} className="input-field text-sm">
          <option value="percentage">Percentage (%)</option>
          <option value="fixed">Fixed Amount (৳)</option>
        </select>
        <input type="number" required value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: Number(e.target.value) })} placeholder="Value" className="input-field text-sm" />
        <input type="number" value={form.min_order_amount} onChange={(e) => setForm({ ...form, min_order_amount: Number(e.target.value) })} placeholder="Min Order Amount" className="input-field text-sm" />
        <button type="submit" className="btn-primary w-full text-sm">Save Coupon</button>
      </form>

      <div className="lg:col-span-8 space-y-4">
        <AdminTableToolbar
          search={tbl.search}
          onSearchChange={tbl.setSearch}
          searchPlaceholder="Search coupon code..."
          perPage={tbl.perPage}
          onPerPageChange={tbl.setPerPage}
          selectedCount={tbl.selectedIds.length}
          onClearSelection={tbl.clearSelection}
          filters={[
            {
              key: 'discount_type',
              value: tbl.filterValues.discount_type,
              onChange: (v) => tbl.setFilter('discount_type', v),
              options: [
                { value: '', label: 'All Types' },
                { value: 'percentage', label: 'Percentage (%)' },
                { value: 'fixed', label: 'Fixed (৳)' },
              ],
            },
          ]}
          bulkActions={[{ label: 'Delete Selected', onClick: bulkDelete, variant: 'danger' }]}
        />

        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 text-zinc-500">
                  <th className="p-4 w-10">
                    <input type="checkbox" checked={tbl.allPageSelected} onChange={tbl.toggleSelectAllPage} className="h-4 w-4 accent-orange-500 rounded" />
                  </th>
                  <th className="p-4">Code</th>
                  <th className="p-4">Discount</th>
                  <th className="p-4">Used</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {tbl.paginated.map((c) => (
                  <tr key={c.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    <td className="p-4">
                      <input type="checkbox" checked={tbl.selectedIds.includes(c.id)} onChange={() => tbl.toggleRow(c.id)} className="h-4 w-4 accent-orange-500 rounded" />
                    </td>
                    <td className="p-4 font-mono font-bold text-orange-600 dark:text-orange-400">{c.code}</td>
                    <td className="p-4">{c.discount_type === 'percentage' ? `${c.discount_value}%` : formatPrice(c.discount_value)}</td>
                    <td className="p-4">{c.used_count} / {c.usage_limit ?? '∞'}</td>
                    <td className="p-4"><StatusBadge status={c.is_active ? 'active' : 'draft'} /></td>
                    <td className="p-4 text-right">
                      <button
                        onClick={async () => {
                          const r = await Swal.fire({ title: `Delete coupon ${c.code}?`, icon: 'warning', showCancelButton: true, confirmButtonColor: '#e11d48', confirmButtonText: 'Delete' });
                          if (!r.isConfirmed) return;
                          await apiFetch(`/coupons/${c.id}`, { method: 'DELETE' });
                          notify('Deleted');
                          load();
                        }}
                        className="text-rose-600 hover:text-rose-800"
                      >
                        <Trash2 className="h-4 w-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminTablePagination page={tbl.page} totalPages={tbl.totalPages} total={tbl.total} perPage={tbl.perPage} onPageChange={tbl.setPage} />
        </div>
      </div>
    </div>
  );
}
