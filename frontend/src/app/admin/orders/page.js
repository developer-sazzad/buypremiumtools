'use client';

import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { apiFetch } from '@/lib/api/client';
import { formatDate, formatPrice } from '@/lib/utils/format';
import { useApp } from '@/contexts/AppContext';
import { StatusBadge } from '@/components/ui/DashboardUI';
import { useAdminTable, AdminTableToolbar, AdminTablePagination } from '@/components/admin/AdminTableTools';

export default function AdminOrdersPage() {
  const { notify } = useApp();
  const [orders, setOrders] = useState([]);

  const load = () =>
    apiFetch('/admin/orders?limit=200', { skipCache: true })
      .then((r) => setOrders(r.data || []))
      .catch(() => {});

  useEffect(() => { load(); }, []);

  const tbl = useAdminTable(orders, {
    searchFields: ['order_number', 'customer_name', 'customer_email', 'customer_phone', 'status', 'payment_status'],
    initialPerPage: 10,
  });

  const updateStatus = async (id, status) => {
    await apiFetch(`/admin/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    notify(`Order updated to ${status}`);
    load();
  };

  const bulkStatus = async (status) => {
    const res = await Swal.fire({
      title: `Mark ${tbl.selectedIds.length} orders as "${status}"?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: status === 'cancelled' ? '#e11d48' : '#16a34a',
      confirmButtonText: 'Confirm',
    });
    if (!res.isConfirmed) return;
    await Promise.all(
      tbl.selectedIds.map((id) =>
        apiFetch(`/admin/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }).catch(() => {})
      )
    );
    tbl.clearSelection();
    notify(`Updated selected orders to ${status}`);
    load();
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold">Orders Management</h1>

      <AdminTableToolbar
        search={tbl.search}
        onSearchChange={tbl.setSearch}
        searchPlaceholder="Search order #, customer, email..."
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
              { value: '', label: 'All Order Status' },
              { value: 'pending', label: 'Pending' },
              { value: 'processing', label: 'Processing' },
              { value: 'completed', label: 'Completed' },
              { value: 'cancelled', label: 'Cancelled' },
              { value: 'refunded', label: 'Refunded' },
            ],
          },
          {
            key: 'payment_status',
            value: tbl.filterValues.payment_status,
            onChange: (v) => tbl.setFilter('payment_status', v),
            options: [
              { value: '', label: 'All Payment Status' },
              { value: 'paid', label: 'Paid' },
              { value: 'pending', label: 'Pending' },
              { value: 'failed', label: 'Failed' },
            ],
          },
        ]}
        bulkActions={[
          { label: 'Mark Completed', onClick: () => bulkStatus('completed'), variant: 'success' },
          { label: 'Mark Processing', onClick: () => bulkStatus('processing') },
          { label: 'Cancel Selected', onClick: () => bulkStatus('cancelled'), variant: 'danger' },
        ]}
      />

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 text-zinc-500">
                <th className="p-4 w-10">
                  <input type="checkbox" checked={tbl.allPageSelected} onChange={tbl.toggleSelectAllPage} className="h-4 w-4 accent-orange-500 rounded" />
                </th>
                <th className="p-4">Order #</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Total</th>
                <th className="p-4">Payment</th>
                <th className="p-4">Status</th>
                <th className="p-4">Date</th>
                <th className="p-4 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {tbl.paginated.length === 0 ? (
                <tr><td colSpan={8} className="p-8 text-center text-zinc-500">No orders found.</td></tr>
              ) : (
                tbl.paginated.map((o) => (
                  <tr key={o.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    <td className="p-4">
                      <input type="checkbox" checked={tbl.selectedIds.includes(o.id)} onChange={() => tbl.toggleRow(o.id)} className="h-4 w-4 accent-orange-500 rounded" />
                    </td>
                    <td className="p-4 font-bold">{o.order_number}</td>
                    <td className="p-4">
                      <p className="font-semibold">{o.customer_name}</p>
                      <p className="text-xs text-zinc-500">{o.customer_email}</p>
                    </td>
                    <td className="p-4 font-extrabold text-blue-600 dark:text-blue-400">{formatPrice(o.total_amount)}</td>
                    <td className="p-4"><StatusBadge status={o.payment_status} /></td>
                    <td className="p-4"><StatusBadge status={o.status} /></td>
                    <td className="p-4 text-xs text-zinc-500">{formatDate(o.created_at)}</td>
                    <td className="p-4 text-right">
                      <select value={o.status} onChange={(e) => updateStatus(o.id, e.target.value)} className="input-field py-1.5 text-xs w-36 inline-block">
                        <option value="pending">Pending</option>
                        <option value="processing">Processing</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                        <option value="refunded">Refunded</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <AdminTablePagination page={tbl.page} totalPages={tbl.totalPages} total={tbl.total} perPage={tbl.perPage} onPageChange={tbl.setPage} />
      </div>
    </div>
  );
}
