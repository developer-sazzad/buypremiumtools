'use client';

import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { useApp } from '@/contexts/AppContext';
import { StatusBadge } from '@/components/ui/DashboardUI';
import { useAdminTable, AdminTableToolbar, AdminTablePagination } from '@/components/admin/AdminTableTools';

export default function AdminCategoriesPage() {
  const { notify } = useApp();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: '', description: '', image_url: '', sort_order: 0, is_visible: true });

  const load = () =>
    apiFetch('/categories?all=true', { skipCache: true })
      .then((r) => setCategories(r.data || []))
      .catch(() => {});

  useEffect(() => { load(); }, []);

  const tbl = useAdminTable(categories, {
    searchFields: ['name', 'slug', 'description'],
    initialPerPage: 10,
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/categories', { method: 'POST', body: JSON.stringify(form) });
      setForm({ name: '', description: '', image_url: '', sort_order: 0, is_visible: true });
      notify('Category created');
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const bulkDelete = async () => {
    const res = await Swal.fire({
      title: `Delete ${tbl.selectedIds.length} categories?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      confirmButtonText: 'Delete Selected',
    });
    if (!res.isConfirmed) return;
    await Promise.all(tbl.selectedIds.map((id) => apiFetch(`/categories/${id}`, { method: 'DELETE' }).catch(() => {})));
    tbl.clearSelection();
    notify('Selected categories deleted');
    load();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form onSubmit={handleCreate} className="lg:col-span-4 card p-5 space-y-3">
        <h2 className="text-base font-bold">Add New Category</h2>
        <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Category Name" className="input-field text-sm" />
        <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" className="input-field text-sm" />
        <input value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="Image URL" className="input-field text-sm" />
        <input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} placeholder="Sort Order" className="input-field text-sm" />
        <button type="submit" className="btn-primary w-full text-sm">Create Category</button>
      </form>

      <div className="lg:col-span-8 space-y-4">
        <AdminTableToolbar
          search={tbl.search}
          onSearchChange={tbl.setSearch}
          searchPlaceholder="Search categories..."
          perPage={tbl.perPage}
          onPerPageChange={tbl.setPerPage}
          selectedCount={tbl.selectedIds.length}
          onClearSelection={tbl.clearSelection}
          filters={[
            {
              key: 'is_visible',
              value: tbl.filterValues.is_visible,
              onChange: (v) => tbl.setFilter('is_visible', v),
              options: [
                { value: '', label: 'All Visibility' },
                { value: 'true', label: 'Visible' },
                { value: 'false', label: 'Hidden' },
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
                  <th className="p-4">Name</th>
                  <th className="p-4">Slug</th>
                  <th className="p-4">Products</th>
                  <th className="p-4">Visible</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {tbl.paginated.map((c) => (
                  <tr key={c.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    <td className="p-4">
                      <input type="checkbox" checked={tbl.selectedIds.includes(c.id)} onChange={() => tbl.toggleRow(c.id)} className="h-4 w-4 accent-orange-500 rounded" />
                    </td>
                    <td className="p-4 font-bold">{c.name}</td>
                    <td className="p-4 text-zinc-500">{c.slug}</td>
                    <td className="p-4 font-semibold">{c.product_count || 0}</td>
                    <td className="p-4"><StatusBadge status={c.is_visible ? 'active' : 'draft'} /></td>
                    <td className="p-4 text-right">
                      <button
                        onClick={async () => {
                          const r = await Swal.fire({ title: `Delete ${c.name}?`, icon: 'warning', showCancelButton: true, confirmButtonColor: '#e11d48', confirmButtonText: 'Delete' });
                          if (!r.isConfirmed) return;
                          await apiFetch(`/categories/${c.id}`, { method: 'DELETE' });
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
