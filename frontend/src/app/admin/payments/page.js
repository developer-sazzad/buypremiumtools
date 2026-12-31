'use client';

import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { CheckCircle2, RotateCcw, Copy, Tag, CreditCard } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { formatPrice, formatDate } from '@/lib/utils/format';
import { useApp } from '@/contexts/AppContext';
import { StatusBadge } from '@/components/ui/DashboardUI';
import { useAdminTable, AdminTableToolbar, AdminTablePagination } from '@/components/admin/AdminTableTools';

export default function AdminPaymentsPage() {
  const { notify } = useApp();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    apiFetch('/payments?limit=200', { skipCache: true })
      .then((r) => setPayments(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const enriched = payments.map((p) => ({
    ...p,
    method_key: p.payer_details?.method || p.gateway || '',
  }));

  const tbl = useAdminTable(enriched, {
    searchFields: [
      'transaction_id',
      'gateway_reference',
      'gateway',
      'method_key',
      'payer_details.trx_id',
      'payer_details.sender_number',
      'order.order_number',
      'order.customer_email',
      'order.customer_name',
      'order.coupon_code',
    ],
    initialPerPage: 10,
  });

  const copyText = (val, label = 'Transaction ID') => {
    if (!val) return;
    navigator.clipboard.writeText(val);
    notify(`${label} copied!`);
  };

  const verifyPayment = async (p) => {
    const trxDisplay = p.payer_details?.trx_id || p.gateway_reference || p.transaction_id;
    const result = await Swal.fire({
      title: 'Verify Payment?',
      html: `<p style="font-size:14px">Verify <strong>${trxDisplay}</strong> (${formatPrice(p.amount)}) and trigger digital fulfillment?</p>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#16a34a',
      confirmButtonText: 'Yes, Verify & Fulfill',
    });
    if (!result.isConfirmed) return;

    try {
      await apiFetch('/payments/verify', {
        method: 'POST',
        body: JSON.stringify({ transaction_id: p.transaction_id, verified_amount: Number(p.amount) }),
      });
      notify('Payment verified & digital fulfillment triggered!');
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const bulkVerify = async () => {
    const pendingSelected = tbl.selectedItems.filter((p) => p.status === 'pending');
    if (pendingSelected.length === 0) {
      notify('No pending payments in selection', 'info');
      return;
    }
    const res = await Swal.fire({
      title: `Verify ${pendingSelected.length} pending payments?`,
      text: 'This will verify payments and trigger fulfillment for each order.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#16a34a',
      confirmButtonText: 'Verify All Selected',
    });
    if (!res.isConfirmed) return;
    await Promise.all(
      pendingSelected.map((p) =>
        apiFetch('/payments/verify', {
          method: 'POST',
          body: JSON.stringify({ transaction_id: p.transaction_id, verified_amount: Number(p.amount) }),
        }).catch(() => {})
      )
    );
    tbl.clearSelection();
    notify('Selected payments verified!');
    load();
  };

  const refundPayment = async (p) => {
    const { value: reason } = await Swal.fire({
      title: 'Process Refund',
      input: 'text',
      inputLabel: `Reason for refunding ${formatPrice(p.amount)}`,
      inputPlaceholder: 'Enter refund reason...',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      confirmButtonText: 'Confirm Refund',
      inputValidator: (v) => (!v?.trim() ? 'Please enter a refund reason' : null),
    });
    if (!reason) return;

    try {
      await apiFetch('/payments/refund', {
        method: 'POST',
        body: JSON.stringify({ order_id: p.order_id, payment_id: p.id, amount: Number(p.amount), reason }),
      });
      notify('Refund recorded & downloads revoked');
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-orange-500" /> Payments &amp; Transactions
        </h1>
        <p className="text-sm text-zinc-500">Search by Transaction ID (TrxID), Order #, Coupon, or Customer email</p>
      </div>

      <AdminTableToolbar
        search={tbl.search}
        onSearchChange={tbl.setSearch}
        searchPlaceholder="Search TrxID, Order #, Sender #, Coupon..."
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
              { value: 'pending', label: 'Pending' },
              { value: 'successful', label: 'Successful' },
              { value: 'failed', label: 'Failed' },
              { value: 'refunded', label: 'Refunded' },
            ],
          },
          {
            key: 'method_key',
            value: tbl.filterValues.method_key,
            onChange: (v) => tbl.setFilter('method_key', v),
            options: [
              { value: '', label: 'All Methods' },
              { value: 'bkash', label: 'bKash' },
              { value: 'nagad', label: 'Nagad' },
              { value: 'rocket', label: 'Rocket' },
              { value: 'upay', label: 'Upay' },
            ],
          },
        ]}
        bulkActions={[
          { label: 'Verify Selected Pending', onClick: bulkVerify, variant: 'success' },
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
                <th className="p-4">Transaction ID (TrxID)</th>
                <th className="p-4">Order &amp; Customer</th>
                <th className="p-4">Method</th>
                <th className="p-4">Discount &amp; Coupon</th>
                <th className="p-4">Paid Amount</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {loading ? (
                <tr><td colSpan={8} className="p-8 text-center text-zinc-500">Loading payments...</td></tr>
              ) : tbl.paginated.length === 0 ? (
                <tr><td colSpan={8} className="p-8 text-center text-zinc-500">No matching payments found.</td></tr>
              ) : (
                tbl.paginated.map((p) => {
                  const submittedTrx = p.payer_details?.trx_id || p.gateway_reference || '';
                  const senderNum = p.payer_details?.sender_number || '';
                  const methodLabel = p.payer_details?.method || p.gateway;
                  const discountAmt = Number(p.order?.discount_amount || 0);
                  const couponCode = p.order?.coupon_code || '';

                  return (
                    <tr key={p.id} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30">
                      <td className="p-4">
                        <input type="checkbox" checked={tbl.selectedIds.includes(p.id)} onChange={() => tbl.toggleRow(p.id)} className="h-4 w-4 accent-orange-500 rounded" />
                      </td>
                      <td className="p-4">
                        {submittedTrx && (
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-orange-600 dark:text-orange-400">{submittedTrx}</span>
                            <button type="button" onClick={() => copyText(submittedTrx, 'TrxID')} className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-500" title="Copy TrxID">
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono text-xs text-zinc-500">{p.transaction_id}</span>
                          {!submittedTrx && (
                            <button type="button" onClick={() => copyText(p.transaction_id, 'Transaction ID')} className="p-0.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-400">
                              <Copy className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                        {senderNum && <p className="text-xs text-zinc-500 mt-0.5">From: {senderNum}</p>}
                      </td>
                      <td className="p-4">
                        <p className="font-bold">{p.order?.order_number || '—'}</p>
                        <p className="text-xs text-zinc-500">{p.order?.customer_name || p.order?.customer_email}</p>
                        <p className="text-xs text-zinc-400">{formatDate(p.created_at)}</p>
                      </td>
                      <td className="p-4">
                        <span className="inline-flex items-center rounded-lg bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1 text-xs font-bold uppercase">{methodLabel}</span>
                      </td>
                      <td className="p-4">
                        {discountAmt > 0 || couponCode ? (
                          <div className="space-y-1">
                            {discountAmt > 0 && <p className="text-xs font-bold text-emerald-600">-{formatPrice(discountAmt)} off</p>}
                            {couponCode && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 px-2 py-0.5 text-xs font-mono font-bold">
                                <Tag className="h-3 w-3" /> {couponCode}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-zinc-400">No discount</span>
                        )}
                      </td>
                      <td className="p-4 font-extrabold text-blue-600 dark:text-blue-400">{formatPrice(p.amount)}</td>
                      <td className="p-4"><StatusBadge status={p.status} /></td>
                      <td className="p-4 text-right space-x-2">
                        {p.status === 'pending' && (
                          <button onClick={() => verifyPayment(p)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-semibold transition">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                          </button>
                        )}
                        {p.status === 'successful' && (
                          <button onClick={() => refundPayment(p)} className="inline-flex items-center gap-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3 py-1.5 text-xs font-semibold transition">
                            <RotateCcw className="h-3.5 w-3.5" /> Refund
                          </button>
                        )}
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
