'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Swal from 'sweetalert2';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { formatPrice } from '@/lib/utils/format';
import { useApp } from '@/contexts/AppContext';
import { StatusBadge } from '@/components/ui/DashboardUI';
import { useAdminTable, AdminTableToolbar, AdminTablePagination } from '@/components/admin/AdminTableTools';

export default function AdminProductsPage() {
  const { notify } = useApp();
  const [products, setProducts] = useState([]);

  const load = () =>
    apiFetch('/products?admin=true&limit=200', { skipCache: true })
      .then((r) => setProducts(r.data || []))
      .catch(() => {});

  useEffect(() => { load(); }, []);

  const tbl = useAdminTable(products, {
    searchFields: ['title', 'slug', 'product_type', 'status'],
    initialPerPage: 10,
  });

  const handleDelete = async (id, title) => {
    const res = await Swal.fire({
      title: `Delete "${title}"?`,
      text: 'This product will be removed permanently.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      confirmButtonText: 'Delete',
    });
    if (!res.isConfirmed) return;
    await apiFetch(`/products/${id}`, { method: 'DELETE' });
    notify('Product deleted');
    load();
  };

  const bulkDelete = async () => {
    const res = await Swal.fire({
      title: `Delete ${tbl.selectedIds.length} products?`,
      text: 'This action cannot be undone.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      confirmButtonText: 'Delete All Selected',
    });
    if (!res.isConfirmed) return;
    await Promise.all(tbl.selectedIds.map((id) => apiFetch(`/products/${id}`, { method: 'DELETE' }).catch(() => {})));
    tbl.clearSelection();
    notify('Selected products deleted');
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">Products</h1>
          <p className="text-sm text-zinc-500">Manage downloadable packages, AI subscriptions, license keys &amp; variable products.</p>
        </div>
        <Link href="/admin/products/create" className="btn-primary">
          <Plus className="h-4 w-4" /> Add Product
        </Link>
      </div>

      <AdminTableToolbar
        search={tbl.search}
        onSearchChange={tbl.setSearch}
        searchPlaceholder="Search product title, slug..."
        perPage={tbl.perPage}
        onPerPageChange={tbl.setPerPage}
        selectedCount={tbl.selectedIds.length}
        onClearSelection={tbl.clearSelection}
        filters={[
          {
            key: 'product_type',
            value: tbl.filterValues.product_type,
            onChange: (v) => tbl.setFilter('product_type', v),
            options: [
              { value: '', label: 'All Types' },
              { value: 'subscription', label: 'Subscription' },
              { value: 'license_key', label: 'License Key' },
              { value: 'downloadable', label: 'Downloadable' },
              { value: 'variable', label: 'Variable' },
            ],
          },
          {
            key: 'status',
            value: tbl.filterValues.status,
            onChange: (v) => tbl.setFilter('status', v),
            options: [
              { value: '', label: 'All Status' },
              { value: 'published', label: 'Published' },
              { value: 'draft', label: 'Draft' },
            ],
          },
        ]}
        bulkActions={[{ label: 'Delete Selected', onClick: bulkDelete, variant: 'danger' }]}
      />

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 bg-zinc-50 dark:bg-zinc-900/50">
                <th className="p-4 w-10">
                  <input type="checkbox" checked={tbl.allPageSelected} onChange={tbl.toggleSelectAllPage} className="h-4 w-4 accent-orange-500 rounded" />
                </th>
                <th className="p-4">Product</th>
                <th className="p-4">Type</th>
                <th className="p-4">Price</th>
                <th className="p-4">Stock</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {tbl.paginated.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-zinc-500">No products found.</td></tr>
              ) : (
                tbl.paginated.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    <td className="p-4">
                      <input type="checkbox" checked={tbl.selectedIds.includes(p.id)} onChange={() => tbl.toggleRow(p.id)} className="h-4 w-4 accent-orange-500 rounded" />
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <img src={p.thumbnail_url || 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=100'} alt="" className="h-10 w-10 rounded-lg object-cover border border-zinc-200 dark:border-zinc-700" />
                        <div>
                          <p className="font-bold">{p.title}</p>
                          <p className="text-xs text-zinc-400">{p.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 capitalize text-zinc-500">{p.product_type?.replace('_', ' ')}</td>
                    <td className="p-4 font-bold text-blue-600 dark:text-blue-400">{formatPrice(p.sale_price ?? p.regular_price)}</td>
                    <td className="p-4"><StatusBadge status={p.stock_status} /></td>
                    <td className="p-4"><StatusBadge status={p.status} /></td>
                    <td className="p-4 text-right space-x-2">
                      <Link href={`/admin/products/edit/${p.id}`} className="text-blue-600 hover:text-blue-800 p-1 inline-block"><Pencil className="h-4 w-4" /></Link>
                      <button onClick={() => handleDelete(p.id, p.title)} className="text-rose-600 hover:text-rose-800 p-1"><Trash2 className="h-4 w-4 inline" /></button>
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
