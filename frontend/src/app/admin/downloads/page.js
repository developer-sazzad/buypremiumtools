'use client';

import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { Upload, CheckCircle2, Ban } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { useApp } from '@/contexts/AppContext';
import { StatusBadge } from '@/components/ui/DashboardUI';
import { useAdminTable, AdminTableToolbar, AdminTablePagination } from '@/components/admin/AdminTableTools';

export default function AdminDownloadsPage() {
  const { notify } = useApp();
  const [data, setData] = useState({ assets: [], deliveries: [], downloads: [] });
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState('');
  const [version, setVersion] = useState('1.0.0');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    const [dRes, pRes] = await Promise.all([
      apiFetch('/admin/deliveries', { skipCache: true }),
      apiFetch('/products?admin=true&limit=100'),
    ]);
    setData(dRes.data || { assets: [], deliveries: [], downloads: [] });
    setProducts(pRes.data || []);
  };
  useEffect(() => { load().catch(() => {}); }, []);

  const delTbl = useAdminTable(data.deliveries || [], {
    searchFields: ['order.order_number', 'order.customer_email', 'delivery_type', 'status'],
    initialPerPage: 10,
  });

  const dlTbl = useAdminTable(data.downloads || [], {
    searchFields: ['user.email', 'product.title', 'asset.file_name'],
    initialPerPage: 10,
  });

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!productId || !file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('product_id', productId);
      fd.append('version', version);
      fd.append('file', file);
      await apiFetch('/admin/assets/upload', { method: 'POST', body: fd });
      setFile(null);
      notify('Digital file uploaded to private Supabase Storage!');
      load();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const bulkFulfill = async () => {
    const res = await Swal.fire({
      title: `Mark ${delTbl.selectedIds.length} deliveries as delivered?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#16a34a',
      confirmButtonText: 'Fulfill Selected',
    });
    if (!res.isConfirmed) return;
    await Promise.all(
      delTbl.selectedIds.map((id) =>
        apiFetch(`/admin/deliveries/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'delivered', delivery_notes: 'Fulfilled' }) }).catch(() => {})
      )
    );
    delTbl.clearSelection();
    notify('Selected deliveries fulfilled');
    load();
  };

  const bulkRevokeDownloads = async (revoke) => {
    const res = await Swal.fire({
      title: `${revoke ? 'Revoke' : 'Restore'} ${dlTbl.selectedIds.length} download grants?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: revoke ? '#e11d48' : '#16a34a',
      confirmButtonText: 'Confirm',
    });
    if (!res.isConfirmed) return;
    await Promise.all(
      dlTbl.selectedIds.map((id) =>
        apiFetch(`/admin/downloads/${id}/revoke`, { method: 'PATCH', body: JSON.stringify({ is_revoked: revoke }) }).catch(() => {})
      )
    );
    dlTbl.clearSelection();
    notify('Download access updated');
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-extrabold">Digital Downloads &amp; Private Assets</h1>

      <form onSubmit={handleUpload} className="card p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">Attach to Product</label>
          <select required value={productId} onChange={(e) => setProductId(e.target.value)} className="input-field text-sm">
            <option value="">Select Product...</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">Version</label>
          <input value={version} onChange={(e) => setVersion(e.target.value)} className="input-field text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">ZIP / PDF File</label>
          <input type="file" required accept=".zip,.pdf,.txt" onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-sm w-full" />
        </div>
        <button type="submit" disabled={uploading} className="btn-primary text-sm">
          <Upload className="h-4 w-4" /> {uploading ? 'Uploading...' : 'Upload Asset'}
        </button>
      </form>

      {/* Delivery Queue */}
      <div className="space-y-3">
        <h2 className="text-base font-bold">Delivery Queue</h2>
        <AdminTableToolbar
          search={delTbl.search}
          onSearchChange={delTbl.setSearch}
          searchPlaceholder="Search order #, customer email..."
          perPage={delTbl.perPage}
          onPerPageChange={delTbl.setPerPage}
          selectedCount={delTbl.selectedIds.length}
          onClearSelection={delTbl.clearSelection}
          filters={[
            {
              key: 'status',
              value: delTbl.filterValues.status,
              onChange: (v) => delTbl.setFilter('status', v),
              options: [
                { value: '', label: 'All Status' },
                { value: 'pending', label: 'Pending' },
                { value: 'delivered', label: 'Delivered' },
              ],
            },
          ]}
          bulkActions={[{ label: 'Fulfill Selected', onClick: bulkFulfill, variant: 'success' }]}
        />
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
                  <th className="p-3.5 w-10">
                    <input type="checkbox" checked={delTbl.allPageSelected} onChange={delTbl.toggleSelectAllPage} className="h-4 w-4 accent-orange-500 rounded" />
                  </th>
                  <th className="p-3.5">Order</th>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Type</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {delTbl.paginated.map((d) => (
                  <tr key={d.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    <td className="p-3.5">
                      <input type="checkbox" checked={delTbl.selectedIds.includes(d.id)} onChange={() => delTbl.toggleRow(d.id)} className="h-4 w-4 accent-orange-500 rounded" />
                    </td>
                    <td className="p-3.5 font-bold">{d.order?.order_number}</td>
                    <td className="p-3.5">{d.order?.customer_email}</td>
                    <td className="p-3.5 capitalize">{d.delivery_type}</td>
                    <td className="p-3.5"><StatusBadge status={d.status} /></td>
                    <td className="p-3.5 text-right">
                      {d.status !== 'delivered' && (
                        <button
                          onClick={async () => {
                            const { value: notes } = await Swal.fire({
                              title: 'Fulfill Delivery',
                              input: 'text',
                              inputValue: 'Fulfilled',
                              showCancelButton: true,
                              confirmButtonColor: '#16a34a',
                              confirmButtonText: 'Mark Delivered',
                            });
                            if (!notes) return;
                            await apiFetch(`/admin/deliveries/${d.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'delivered', delivery_notes: notes }) });
                            notify('Marked delivered!');
                            load();
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 text-white px-2.5 py-1 text-xs font-semibold"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Fulfill
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminTablePagination page={delTbl.page} totalPages={delTbl.totalPages} total={delTbl.total} perPage={delTbl.perPage} onPageChange={delTbl.setPage} />
        </div>
      </div>

      {/* Active Download Grants */}
      <div className="space-y-3">
        <h2 className="text-base font-bold">Active Download Grants</h2>
        <AdminTableToolbar
          search={dlTbl.search}
          onSearchChange={dlTbl.setSearch}
          searchPlaceholder="Search customer email, product, file..."
          perPage={dlTbl.perPage}
          onPerPageChange={dlTbl.setPerPage}
          selectedCount={dlTbl.selectedIds.length}
          onClearSelection={dlTbl.clearSelection}
          bulkActions={[
            { label: 'Restore Selected', onClick: () => bulkRevokeDownloads(false), variant: 'success' },
            { label: 'Revoke Selected', onClick: () => bulkRevokeDownloads(true), variant: 'danger' },
          ]}
        />
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
                  <th className="p-3.5 w-10">
                    <input type="checkbox" checked={dlTbl.allPageSelected} onChange={dlTbl.toggleSelectAllPage} className="h-4 w-4 accent-orange-500 rounded" />
                  </th>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Product / File</th>
                  <th className="p-3.5">Used</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {dlTbl.paginated.map((dl) => (
                  <tr key={dl.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    <td className="p-3.5">
                      <input type="checkbox" checked={dlTbl.selectedIds.includes(dl.id)} onChange={() => dlTbl.toggleRow(dl.id)} className="h-4 w-4 accent-orange-500 rounded" />
                    </td>
                    <td className="p-3.5">{dl.user?.email}</td>
                    <td className="p-3.5 font-semibold">{dl.product?.title} ({dl.asset?.file_name})</td>
                    <td className="p-3.5">{dl.download_count} / {dl.download_limit ?? '∞'}</td>
                    <td className="p-3.5"><StatusBadge status={dl.is_revoked ? 'revoked' : 'active'} /></td>
                    <td className="p-3.5 text-right">
                      <button
                        onClick={async () => {
                          await apiFetch(`/admin/downloads/${dl.id}/revoke`, { method: 'PATCH', body: JSON.stringify({ is_revoked: !dl.is_revoked }) });
                          notify('Updated access');
                          load();
                        }}
                        className="btn-secondary py-1 px-2.5 text-xs"
                      >
                        <Ban className="h-3.5 w-3.5" /> {dl.is_revoked ? 'Restore' : 'Revoke'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminTablePagination page={dlTbl.page} totalPages={dlTbl.totalPages} total={dlTbl.total} perPage={dlTbl.perPage} onPageChange={dlTbl.setPage} />
        </div>
      </div>
    </div>
  );
}
