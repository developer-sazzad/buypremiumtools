'use client';

import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { Users, Smartphone, Mail, Clock, ShoppingBag, Pencil } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { formatDate, formatPrice } from '@/lib/utils/format';
import { useApp } from '@/contexts/AppContext';
import { StatusBadge } from '@/components/ui/DashboardUI';
import { useAdminTable, AdminTableToolbar, AdminTablePagination } from '@/components/admin/AdminTableTools';

const ROLE_OPTIONS = [
  { slug: 'customer', label: 'Customer' },
  { slug: 'support_agent', label: 'Support Agent' },
  { slug: 'content_editor', label: 'Content Editor' },
  { slug: 'order_manager', label: 'Order Manager' },
  { slug: 'super_admin', label: 'Super Admin' },
];

export default function AdminUsersPage() {
  const { notify } = useApp();
  const [customers, setCustomers] = useState([]);
  const [availableRoles, setAvailableRoles] = useState(ROLE_OPTIONS);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    Promise.all([
      apiFetch('/admin/customers', { skipCache: true }),
      apiFetch('/admin/roles', { skipCache: true }).catch(() => ({ data: null })),
    ])
      .then(([custRes, roleRes]) => {
        setCustomers(custRes.data || []);
        if (roleRes?.data?.roles?.length) {
          setAvailableRoles(roleRes.data.roles.map((r) => ({ slug: r.slug, label: r.name })));
        }
      })
      .catch((err) => notify(err.message || 'Failed to load users', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const tbl = useAdminTable(customers, {
    searchFields: ['full_name', 'email', 'phone', 'status', (u) => (u.roles_list || []).join(' ')],
    initialPerPage: 10,
  });

  const openEditModal = async (c) => {
    const currentRoleName = (c.roles_list?.[0] || 'Customer').toLowerCase();
    const matchedRole =
      availableRoles.find((r) => r.label.toLowerCase() === currentRoleName || r.slug === currentRoleName)?.slug || 'customer';

    const roleOptionsHtml = availableRoles
      .map(
        (r) =>
          `<option value="${r.slug}" ${r.slug === matchedRole ? 'selected' : ''}>${r.label}</option>`
      )
      .join('');

    const { value: vals } = await Swal.fire({
      title: 'Edit User & Role',
      html: `
        <div style="text-align:left;display:flex;flex-direction:column;gap:10px;margin-top:8px;">
          <div>
            <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Full Name</label>
            <input id="swal-u-name" class="swal2-input" style="margin:0;width:100%;font-size:14px;" value="${String(c.full_name || '').replace(/"/g, '&quot;')}" />
          </div>
          <div>
            <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Phone / WhatsApp</label>
            <input id="swal-u-phone" class="swal2-input" style="margin:0;width:100%;font-size:14px;" value="${String(c.phone || '').replace(/"/g, '&quot;')}" placeholder="01XXXXXXXXX" />
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">User Role</label>
              <select id="swal-u-role" class="swal2-select" style="margin:0;width:100%;font-size:14px;padding:8px;border:1px solid #d4d4d8;border-radius:8px;">
                ${roleOptionsHtml}
              </select>
            </div>
            <div>
              <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Account Status</label>
              <select id="swal-u-status" class="swal2-select" style="margin:0;width:100%;font-size:14px;padding:8px;border:1px solid #d4d4d8;border-radius:8px;">
                <option value="active" ${c.status === 'active' ? 'selected' : ''}>Active</option>
                <option value="suspended" ${c.status === 'suspended' ? 'selected' : ''}>Suspended</option>
              </select>
            </div>
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonColor: '#f97316',
      confirmButtonText: 'Save Changes',
      preConfirm: () => ({
        full_name: document.getElementById('swal-u-name')?.value?.trim() || '',
        phone: document.getElementById('swal-u-phone')?.value?.trim() || '',
        role_slug: document.getElementById('swal-u-role')?.value || 'customer',
        status: document.getElementById('swal-u-status')?.value || 'active',
      }),
    });

    if (!vals) return;
    try {
      await apiFetch(`/admin/customers/${c.id}`, {
        method: 'PATCH',
        body: JSON.stringify(vals),
      });
      notify('User profile & role updated!');
      load();
    } catch (err) {
      notify(err.message || 'Update failed', 'error');
    }
  };

  const toggleStatus = async (c) => {
    const next = c.status === 'active' ? 'suspended' : 'active';
    const result = await Swal.fire({
      title: `${next === 'suspended' ? 'Suspend' : 'Activate'} ${c.full_name || c.email}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: next === 'suspended' ? '#e11d48' : '#16a34a',
      confirmButtonText: next === 'suspended' ? 'Yes, Suspend' : 'Yes, Activate',
    });
    if (!result.isConfirmed) return;

    await apiFetch(`/admin/customers/${c.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next }),
    });
    notify(`User marked ${next}`);
    load();
  };

  const bulkStatus = async (status) => {
    const res = await Swal.fire({
      title: `Set ${tbl.selectedIds.length} users to "${status}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: status === 'suspended' ? '#e11d48' : '#16a34a',
      confirmButtonText: 'Confirm',
    });
    if (!res.isConfirmed) return;
    await Promise.all(
      tbl.selectedIds.map((id) =>
        apiFetch(`/admin/customers/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }).catch(() => {})
      )
    );
    tbl.clearSelection();
    notify(`Selected users marked ${status}`);
    load();
  };

  const bulkChangeRole = async () => {
    const opts = Object.fromEntries(availableRoles.map((r) => [r.slug, r.label]));
    const { value: roleSlug } = await Swal.fire({
      title: `Change Role for ${tbl.selectedIds.length} Users`,
      input: 'select',
      inputOptions: opts,
      showCancelButton: true,
      confirmButtonColor: '#f97316',
      confirmButtonText: 'Update Role',
    });
    if (!roleSlug) return;
    await Promise.all(
      tbl.selectedIds.map((id) =>
        apiFetch(`/admin/customers/${id}`, { method: 'PATCH', body: JSON.stringify({ role_slug: roleSlug }) }).catch(() => {})
      )
    );
    tbl.clearSelection();
    notify('Roles updated for selected users!');
    load();
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold flex items-center gap-2">
          <Users className="h-5 w-5 text-orange-500" /> Users &amp; Customers
        </h1>
        <p className="text-sm text-zinc-500">Edit profiles, change user roles, and manage access ({customers.length} total)</p>
      </div>

      <AdminTableToolbar
        search={tbl.search}
        onSearchChange={tbl.setSearch}
        searchPlaceholder="Search name, email, phone, role..."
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
              { value: 'suspended', label: 'Suspended' },
            ],
          },
        ]}
        bulkActions={[
          { label: 'Change Role...', onClick: bulkChangeRole },
          { label: 'Activate Selected', onClick: () => bulkStatus('active'), variant: 'success' },
          { label: 'Suspend Selected', onClick: () => bulkStatus('suspended'), variant: 'danger' },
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
                <th className="p-4">User</th>
                <th className="p-4">Contact</th>
                <th className="p-4">Role</th>
                <th className="p-4">Orders / Spent</th>
                <th className="p-4">Last Login &amp; Device</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {loading ? (
                <tr><td colSpan={8} className="p-8 text-center text-zinc-500">Loading users...</td></tr>
              ) : tbl.paginated.length === 0 ? (
                <tr><td colSpan={8} className="p-8 text-center text-zinc-500">No users found.</td></tr>
              ) : (
                tbl.paginated.map((c) => {
                  const initial = (c.full_name || c.email || 'U').slice(0, 1).toUpperCase();
                  return (
                    <tr key={c.id} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30">
                      <td className="p-4">
                        <input type="checkbox" checked={tbl.selectedIds.includes(c.id)} onChange={() => tbl.toggleRow(c.id)} className="h-4 w-4 accent-orange-500 rounded" />
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          {c.avatar_url ? (
                            <img src={c.avatar_url} alt={c.full_name || 'User'} referrerPolicy="no-referrer" className="h-9 w-9 rounded-full object-cover border border-zinc-200 dark:border-zinc-700 shrink-0" />
                          ) : (
                            <span className="h-9 w-9 rounded-full bg-orange-100 text-orange-600 font-bold text-sm flex items-center justify-center shrink-0">
                              {initial}
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="font-bold truncate">{c.full_name || 'Unnamed User'}</p>
                            <p className="text-xs text-zinc-500">Joined {formatDate(c.created_at)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <p className="flex items-center gap-1.5 text-sm"><Mail className="h-3.5 w-3.5 text-zinc-400" /> {c.email}</p>
                        <p className="flex items-center gap-1.5 text-xs text-zinc-500 mt-0.5"><Smartphone className="h-3.5 w-3.5 text-zinc-400" /> {c.phone || 'Not provided'}</p>
                      </td>
                      <td className="p-4">
                        <div className="flex flex-wrap gap-1">
                          {(c.roles_list || ['Customer']).map((r) => (
                            <span key={r} className="rounded-md bg-orange-50 dark:bg-orange-500/15 text-orange-700 dark:text-orange-300 border border-orange-200/70 dark:border-orange-500/30 px-2 py-0.5 text-xs font-semibold">
                              {r}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="p-4">
                        <p className="font-semibold flex items-center gap-1"><ShoppingBag className="h-3.5 w-3.5 text-zinc-400" /> {c.orders_count || 0} orders</p>
                        <p className="text-xs text-emerald-600 font-semibold mt-0.5">{formatPrice(c.total_spent || 0)}</p>
                      </td>
                      <td className="p-4">
                        <p className="text-xs flex items-center gap-1 text-zinc-600 dark:text-zinc-300">
                          <Clock className="h-3.5 w-3.5 text-zinc-400" /> {c.last_login_at ? formatDate(c.last_login_at) : 'Never'}
                        </p>
                        {c.last_device && (
                          <p className="text-xs text-zinc-500 mt-0.5">{c.last_device.browser} • {c.last_device.os} ({c.devices_count})</p>
                        )}
                      </td>
                      <td className="p-4"><StatusBadge status={c.status} /></td>
                      <td className="p-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button onClick={() => openEditModal(c)} className="btn-secondary py-1.5 px-2.5 text-xs">
                            <Pencil className="h-3.5 w-3.5" /> Edit / Role
                          </button>
                          <button onClick={() => toggleStatus(c)} className="btn-secondary py-1.5 px-2.5 text-xs">
                            {c.status === 'active' ? 'Suspend' : 'Activate'}
                          </button>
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
