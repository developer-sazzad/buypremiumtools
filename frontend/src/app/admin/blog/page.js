'use client';

import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { formatDate } from '@/lib/utils/format';
import { useApp } from '@/contexts/AppContext';
import { StatusBadge } from '@/components/ui/DashboardUI';
import { useAdminTable, AdminTableToolbar, AdminTablePagination } from '@/components/admin/AdminTableTools';

export default function AdminBlogPage() {
  const { notify } = useApp();
  const [posts, setPosts] = useState([]);
  const [form, setForm] = useState({ title: '', category: 'Guides', excerpt: '', content: '', cover_image: '', status: 'published' });

  const load = () =>
    apiFetch('/blog?admin=true', { skipCache: true })
      .then((r) => setPosts(r.data || []))
      .catch(() => {});

  useEffect(() => { load(); }, []);

  const tbl = useAdminTable(posts, {
    searchFields: ['title', 'category', 'excerpt', 'status'],
    initialPerPage: 10,
  });

  const create = async (e) => {
    e.preventDefault();
    await apiFetch('/blog', { method: 'POST', body: JSON.stringify(form) });
    setForm({ title: '', category: 'Guides', excerpt: '', content: '', cover_image: '', status: 'published' });
    notify('Blog post published');
    load();
  };

  const bulkDelete = async () => {
    const res = await Swal.fire({
      title: `Delete ${tbl.selectedIds.length} blog posts?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      confirmButtonText: 'Delete Selected',
    });
    if (!res.isConfirmed) return;
    await Promise.all(tbl.selectedIds.map((id) => apiFetch(`/blog/${id}`, { method: 'DELETE' }).catch(() => {})));
    tbl.clearSelection();
    notify('Selected posts deleted');
    load();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form onSubmit={create} className="lg:col-span-5 card p-5 space-y-3">
        <h2 className="text-base font-bold">Write Blog Post</h2>
        <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Post Title" className="input-field text-sm" />
        <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Category" className="input-field text-sm" />
        <input value={form.cover_image} onChange={(e) => setForm({ ...form, cover_image: e.target.value })} placeholder="Cover Image URL" className="input-field text-sm" />
        <input value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} placeholder="Short Excerpt" className="input-field text-sm" />
        <textarea required rows={5} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Article content..." className="input-field text-sm" />
        <button type="submit" className="btn-primary w-full text-sm">Publish Post</button>
      </form>

      <div className="lg:col-span-7 space-y-4">
        <AdminTableToolbar
          search={tbl.search}
          onSearchChange={tbl.setSearch}
          searchPlaceholder="Search blog posts..."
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
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 text-zinc-500">
                  <th className="p-4 w-10">
                    <input type="checkbox" checked={tbl.allPageSelected} onChange={tbl.toggleSelectAllPage} className="h-4 w-4 accent-orange-500 rounded" />
                  </th>
                  <th className="p-4">Title</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {tbl.paginated.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    <td className="p-4">
                      <input type="checkbox" checked={tbl.selectedIds.includes(p.id)} onChange={() => tbl.toggleRow(p.id)} className="h-4 w-4 accent-orange-500 rounded" />
                    </td>
                    <td className="p-4">
                      <p className="font-bold">{p.title}</p>
                      <p className="text-xs text-zinc-400">{formatDate(p.published_at || p.created_at)}</p>
                    </td>
                    <td className="p-4 text-zinc-500">{p.category}</td>
                    <td className="p-4"><StatusBadge status={p.status || 'published'} /></td>
                    <td className="p-4 text-right">
                      <button
                        onClick={async () => {
                          const r = await Swal.fire({ title: `Delete "${p.title}"?`, icon: 'warning', showCancelButton: true, confirmButtonColor: '#e11d48', confirmButtonText: 'Delete' });
                          if (!r.isConfirmed) return;
                          await apiFetch(`/blog/${p.id}`, { method: 'DELETE' });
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
