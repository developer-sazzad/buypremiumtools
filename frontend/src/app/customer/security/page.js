'use client';

import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { Shield, Monitor, Smartphone, Tablet, Eye, EyeOff, LogOut, Clock, Globe } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { apiFetch } from '@/lib/api/client';
import { formatDate } from '@/lib/utils/format';

export default function CustomerSecurityPage() {
  const { changePassword, logout, notify } = useApp();
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [devicesData, setDevicesData] = useState({ total: 0, devices: [] });
  const [loadingDevices, setLoadingDevices] = useState(true);

  useEffect(() => {
    apiFetch('/users/devices', { skipCache: true })
      .then((r) => { if (r.data) setDevicesData(r.data); })
      .catch(() => {})
      .finally(() => setLoadingDevices(false));
  }, []);

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (form.new_password.length < 6) {
      notify('New password must be at least 6 characters', 'error');
      return;
    }
    if (form.new_password !== form.confirm_password) {
      notify('New password and confirm password do not match', 'error');
      return;
    }
    setSaving(true);
    try {
      await changePassword(form.current_password, form.new_password, form.confirm_password);
      setForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      notify(err.message || 'Could not update password', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoutAll = async () => {
    const res = await Swal.fire({
      title: 'Sign out of your account?',
      text: 'You will need to sign in again to access your dashboard.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      confirmButtonText: 'Yes, Sign Out',
    });
    if (res.isConfirmed) {
      logout({ redirectToLogin: true });
    }
  };

  const DeviceIcon = ({ type }) => {
    if (type === 'Mobile') return <Smartphone className="h-5 w-5 text-orange-500" />;
    if (type === 'Tablet') return <Tablet className="h-5 w-5 text-blue-500" />;
    return <Monitor className="h-5 w-5 text-blue-500" />;
  };

  return (
    <div className="max-w-2xl space-y-6">
      {/* Change Password Card */}
      <div className="rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200/90 dark:border-white/10 shadow-sm p-6 sm:p-7 space-y-5">
        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-white/10 pb-4">
          <h1 className="text-xl font-extrabold text-zinc-900 dark:text-white flex items-center gap-2.5">
            <Shield className="h-5 w-5 text-orange-500" /> Account Security
          </h1>
          <button
            type="button"
            onClick={() => setShowPw((s) => !s)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
          >
            {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            <span>{showPw ? 'Hide' : 'Show'}</span>
          </button>
        </div>

        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
              Current Password
            </label>
            <input
              type={showPw ? 'text' : 'password'}
              value={form.current_password}
              onChange={(e) => setForm({ ...form, current_password: e.target.value })}
              className="input-field"
              placeholder="Enter current password (leave blank if Google-only account)"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                New Password *
              </label>
              <input
                type={showPw ? 'text' : 'password'}
                required
                minLength={6}
                value={form.new_password}
                onChange={(e) => setForm({ ...form, new_password: e.target.value })}
                className="input-field"
                placeholder="Minimum 6 characters"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                Confirm New Password *
              </label>
              <input
                type={showPw ? 'text' : 'password'}
                required
                minLength={6}
                value={form.confirm_password}
                onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
                className="input-field"
                placeholder="Re-enter new password"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button type="submit" disabled={saving} className="btn-primary px-6 py-2.5">
              {saving ? 'Updating...' : 'Update Password'}
            </button>
            <button type="button" onClick={handleLogoutAll} className="btn-danger px-4 py-2.5">
              <LogOut className="h-4 w-4" /> Sign Out
            </button>
          </div>
        </form>
      </div>

      {/* Logged-In Devices Card */}
      <div className="rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200/90 dark:border-white/10 shadow-sm p-6 sm:p-7 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-zinc-900 dark:text-white">
              Logged-in Devices ({devicesData.total})
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Devices and browsers that have recently signed into your account.
            </p>
          </div>
        </div>

        {loadingDevices ? (
          <p className="text-sm text-zinc-500 py-4">Loading devices...</p>
        ) : devicesData.devices.length === 0 ? (
          <p className="text-sm text-zinc-500 py-4">No device sessions recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {devicesData.devices.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-zinc-200/80 dark:border-white/10 bg-zinc-50/70 dark:bg-white/5 p-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-10 w-10 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 flex items-center justify-center shrink-0">
                    <DeviceIcon type={d.device_type} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-zinc-900 dark:text-white truncate">
                        {d.browser} on {d.os}
                      </p>
                      {d.is_current && (
                        <span className="rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-2.5 py-0.5 text-xs font-bold">
                          Current Device
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                      <span className="inline-flex items-center gap-1">
                        <Globe className="h-3.5 w-3.5" /> {d.device_type} • IP {d.ip}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> Last active {formatDate(d.last_active_at)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
