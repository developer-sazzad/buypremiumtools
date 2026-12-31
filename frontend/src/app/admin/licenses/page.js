'use client';

import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { KeyRound, Copy } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { useApp } from '@/contexts/AppContext';
import { StatusBadge } from '@/components/ui/DashboardUI';
import { useAdminTable, AdminTableToolbar, AdminTablePagination } from '@/components/admin/AdminTableTools';

export default function AdminLicensesPage() {
  const { notify } = useApp();
  const [keys, setKeys] = useState([]);
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [genCount, setGenCount] = useState(0);

  const load = async () => {
    const [kRes, pRes] = await Promise.all([
      apiFetch('/admin/licenses', { skipCache: true }),
      apiFetch('/products?admin=true&limit=100'),
    ]);
    setKeys(kRes.data || []);
    setProducts(pRes.data || []);
  };
  useEffect(() => { load().catch(() => {}); }, []);

  const tbl = useAdminTable(keys, {
    searchFields: ['license_key', 'product.title', 'user.email', 'status'],
    initialPerPage: 10,
  });

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      const list = bulkText.split('\n').map((s) => s.trim()).filter(Boolean);
      await apiFetch('/admin/licenses', {
        method: 'POST',
        body: JSON.stringify({ product_id: productId, keys: list, generate_count: Number(genCount) }),
      });
      setBulkText('');
      setGenCount(0);
      notify('License keys added');
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const bulkRevoke = async () => {
    const res = await Swal.fire({
      title: `Revoke ${tbl.selectedIds.length} license keys?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      confirmButtonText: 'Revoke Selected',
    });
    if (!res.isConfirmed) return;
    await Promise.all(
      tbl.selectedIds.map((id) =>
        apiFetch(`/admin/licenses/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'revoked' }) }).catch(() => {})
      )
    );
    tbl.clearSelection();
    notify('Selected keys revoked');
    load();
  };

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-extrabold flex items-center gap-2">
        <KeyRound className="h-5 w-5 text-orange-500" /> License Key Vault
      </h1>

      <form onSubmit={handleAdd} className="card p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        <div className="md:col-span-4 space-y-2">
          <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">Product</label>
          <select required value={productId} onChange={(e) => setProductId(e.target.value)} className="input-field text-sm">
            <option value="">Select Product...</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
          <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 pt-1">Auto-Generate Count</label>
          <input type="number" min="0" max="100" value={genCount} onChange={(e) => setGenCount(e.target.value)} className="input-field text-sm" />
        </div>
        <div className="md:col-span-6">
          <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">Paste Bulk License Keys (one per line)</label>
          <textarea rows={4} value={bulkText} onChange={(e) => setBulkText(e.target.value)} placeholder="XXXX-YYYY-ZZZZ-1111" className="input-field font-mono text-sm" />
        </div>
        <div className="md:col-span-2 pt-6">
          <button type="submit" className="btn-primary w-full text-sm">Add Keys</button>
        </div>
      </form>

      <AdminTableToolbar
        search={tbl.search}
        onSearchChange={tbl.setSearch}
        searchPlaceholder="Search license key, product, email..."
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
              { value: 'available', label: 'Available' },
              { value: 'assigned', label: 'Assigned' },
              { value: 'revoked', label: 'Revoked' },
            ],
          },
        ]}
        bulkActions={[{ label: 'Revoke Selected', onClick: bulkRevoke, variant: 'danger' }]}
      />

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
                <th className="p-3.5 w-10">
                  <input type="checkbox" checked={tbl.allPageSelected} onChange={tbl.toggleSelectAllPage} className="h-4 w-4 accent-orange-500 rounded" />
                </th>
                <th className="p-3.5">License Key</th>
                <th className="p-3.5">Product</th>
                <th className="p-3.5">Assigned To</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {tbl.paginated.map((k) => (
                <tr key={k.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                  <td className="p-3.5">
                    <input type="checkbox" checked={tbl.selectedIds.includes(k.id)} onChange={() => tbl.toggleRow(k.id)} className="h-4 w-4 accent-orange-500 rounded" />
                  </td>
                  <td className="p-3.5 font-mono font-bold">
                    <div className="flex items-center gap-1.5">
                      <span>{k.license_key}</span>
                      <button type="button" onClick={() => { navigator.clipboard.writeText(k.license_key); notify('License key copied!'); }} className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-400">
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="p-3.5">{k.product?.title}</td>
                  <td className="p-3.5 text-zinc-500">{k.user?.email || 'Unassigned'}</td>
                  <td className="p-3.5"><StatusBadge status={k.status} /></td>
                  <td className="p-3.5 text-right">
                    {k.status !== 'revoked' && (
                      <button onClick={async () => { await apiFetch(`/admin/licenses/${k.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'revoked' }) }); notify('Revoked'); load(); }} className="text-rose-600 font-semibold hover:underline text-xs">
                        Revoke
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <AdminTablePagination page={tbl.page} totalPages={tbl.totalPages} total={tbl.total} perPage={tbl.perPage} onPageChange={tbl.setPage} />
      </div>
    </div>
  );
}
