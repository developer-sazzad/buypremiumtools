'use client';

import { useEffect, useRef, useState } from 'react';
import { User, Camera, CheckCircle2, Loader2 } from 'lucide-react';
import { API_URL, apiFetch, getStoredToken, invalidateApiCache } from '@/lib/api/client';
import { useApp } from '@/contexts/AppContext';

export default function CustomerProfilePage() {
  const { user, refreshProfile, notify } = useApp();
  const fileInputRef = useRef(null);
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    avatar_url: user?.avatar_url || '',
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    if (user) {
      setForm({
        full_name: user.full_name || '',
        phone: user.phone || '',
        avatar_url: user.avatar_url || '',
      });
    }
  }, [user]);

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('Please choose a valid image file (PNG, JPG, WebP).', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify('Image must be 5MB or smaller.', 'error');
      return;
    }

    setUploading(true);
    setUploadProgress(5);

    const formData = new FormData();
    formData.append('avatar', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_URL}/users/avatar`, true);
    const token = getStoredToken();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        setUploadProgress(Math.min(95, Math.round((ev.loaded / ev.total) * 100)));
      }
    };

    xhr.onload = async () => {
      try {
        const res = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && res.success !== false) {
          setUploadProgress(100);
          const newUrl = res.data?.avatar_url || '';
          setForm((prev) => ({ ...prev, avatar_url: newUrl }));
          invalidateApiCache();
          await refreshProfile();
          notify('Profile picture updated!');
        } else {
          notify(res.message || 'Avatar upload failed', 'error');
        }
      } catch {
        notify('Avatar upload failed', 'error');
      } finally {
        setTimeout(() => {
          setUploading(false);
          setUploadProgress(0);
        }, 400);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };

    xhr.onerror = () => {
      notify('Network error while uploading avatar', 'error');
      setUploading(false);
      setUploadProgress(0);
    };

    xhr.send(formData);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/users/profile', { method: 'PATCH', body: JSON.stringify(form) });
      invalidateApiCache();
      await refreshProfile();
      notify('Profile updated!');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const avatarSrc = form.avatar_url || user?.avatar_url || '';
  const initial = (form.full_name || user?.email || 'U').slice(0, 1).toUpperCase();

  return (
    <div className="max-w-2xl bg-white dark:bg-[#111116] rounded-2xl border border-zinc-200/90 dark:border-white/10 shadow-sm p-6 sm:p-8 space-y-6">
      <div className="flex items-center justify-between border-b border-zinc-100 dark:border-white/10 pb-4">
        <h1 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
          <User className="h-5 w-5 text-orange-500" /> Personal Info
        </h1>
      </div>

      {/* Profile Picture Section (Auto-detected from Google or Uploadable) */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-5 p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
        <div className="relative shrink-0">
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt={form.full_name || 'Profile'}
              referrerPolicy="no-referrer"
              className="h-20 w-20 rounded-full object-cover border-2 border-white dark:border-zinc-800 shadow-md"
            />
          ) : (
            <div className="h-20 w-20 rounded-full bg-orange-100 text-orange-600 font-extrabold text-2xl flex items-center justify-center border-2 border-white shadow-md">
              {initial}
            </div>
          )}
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center shadow-md transition"
            title="Upload Profile Picture"
          >
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleAvatarUpload}
            className="hidden"
          />
        </div>

        <div className="flex-1 space-y-2">
          <div>
            <p className="font-bold text-slate-900 dark:text-white">Profile Picture</p>
            <p className="text-sm text-slate-500 dark:text-zinc-400">
              {avatarSrc?.includes('googleusercontent.com')
                ? 'Automatically synced from your Google account. You can upload a custom photo anytime.'
                : 'Upload a JPG, PNG, or WebP photo (max 5MB).'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 px-4 py-2 text-sm font-semibold transition disabled:opacity-60"
            >
              {uploading ? `Uploading ${uploadProgress}%...` : avatarSrc ? 'Change Photo' : 'Upload Photo'}
            </button>
            {avatarSrc && !uploading && (
              <span className="inline-flex items-center gap-1 text-sm font-medium text-emerald-600">
                <CheckCircle2 className="h-4 w-4" /> Active
              </span>
            )}
          </div>

          {uploading && (
            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full bg-orange-500 transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">Email Address</label>
          <input disabled value={user?.email || ''} className="input-field bg-slate-50 dark:bg-white/5 text-slate-500" />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">Full Name</label>
          <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="input-field" />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">Phone / WhatsApp</label>
          <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" placeholder="01XXXXXXXXX" />
        </div>
        <button type="submit" disabled={saving} className="btn-primary px-6 py-2.5">
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
