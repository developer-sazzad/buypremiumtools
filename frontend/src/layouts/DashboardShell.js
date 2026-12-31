'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Menu, X, LogOut, ExternalLink, Bell, MessageSquare, LifeBuoy,
  ChevronsLeft, ChevronsRight, Settings, Lock, Sun, Moon, ChevronRight,
  ChevronDown, Sparkles, Eye, EyeOff, Volume2, PanelLeft, ShieldCheck,
  User, Camera, Loader2, Users,
} from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { API_URL, apiFetch, getStoredToken, invalidateApiCache } from '@/lib/api/client';

export default function DashboardShell({ portal = 'customer', navItems = [], children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, changePassword, refreshProfile, notify } = useApp();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [theme, setTheme] = useState('light');
  const [soundAlerts, setSoundAlerts] = useState(true);
  const [settingsModal, setSettingsModal] = useState(null); // null | 'main' | 'profile' | 'password'
  const [profileForm, setProfileForm] = useState({ full_name: '', phone: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarProgress, setAvatarProgress] = useState(0);
  const avatarInputRef = useRef(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileForm({ full_name: user.full_name || '', phone: user.phone || '' });
    }
  }, [user]);

  // Admin top-bar dropdowns
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifData, setNotifData] = useState({ total_count: 0, unread_chats: 0, open_tickets: 0, items: [] });
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const isAdminPortal = portal === 'admin';
  const isDark = theme === 'dark';

  useEffect(() => {
    const savedCol = window.localStorage.getItem('bpt_sidebar_collapsed');
    if (savedCol === 'true') setCollapsed(true);

    const savedSound = window.localStorage.getItem('bpt_admin_sound');
    if (savedSound === 'false') setSoundAlerts(false);

    const savedTheme = window.localStorage.getItem('bpt_dash_theme');
    if (savedTheme === 'dark' || savedTheme === 'light') {
      setTheme(savedTheme);
      document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    }
  }, []);

  useEffect(() => {
    if (!isAdminPortal) return;
    let active = true;
    const poll = () => {
      apiFetch('/admin/notifications', { skipCache: true })
        .then((r) => { if (active && r.data) setNotifData(r.data); })
        .catch(() => { });
    };
    poll();
    const t = setInterval(poll, 5000);
    return () => { active = false; clearInterval(t); };
  }, [isAdminPortal]);

  useEffect(() => {
    const onOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    window.localStorage.setItem('bpt_sidebar_collapsed', String(next));
  };

  const toggleTheme = () => {
    const next = isDark ? 'light' : 'dark';
    setTheme(next);
    window.localStorage.setItem('bpt_dash_theme', next);
    document.documentElement.classList.toggle('dark', next === 'dark');
  };

  const toggleSoundAlerts = () => {
    const next = !soundAlerts;
    setSoundAlerts(next);
    window.localStorage.setItem('bpt_admin_sound', String(next));
    notify(next ? 'Notification alerts enabled' : 'Notification alerts muted', 'info');
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiFetch('/users/profile', { method: 'PATCH', body: JSON.stringify(profileForm) });
      invalidateApiCache();
      await refreshProfile();
      notify('Profile updated!');
      setSettingsModal('main');
    } catch (err) {
      notify(err.message || 'Could not update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('Please choose an image file (PNG, JPG, WebP)', 'error');
      return;
    }
    setUploadingAvatar(true);
    setAvatarProgress(10);
    const fd = new FormData();
    fd.append('avatar', file);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_URL}/users/avatar`, true);
    const token = getStoredToken();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) setAvatarProgress(Math.min(95, Math.round((ev.loaded / ev.total) * 100)));
    };
    xhr.onload = async () => {
      try {
        const res = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && res.success !== false) {
          setAvatarProgress(100);
          invalidateApiCache();
          await refreshProfile();
          notify('Profile picture updated!');
        } else {
          notify(res.message || 'Upload failed', 'error');
        }
      } catch {
        notify('Upload failed', 'error');
      } finally {
        setTimeout(() => { setUploadingAvatar(false); setAvatarProgress(0); }, 300);
        if (avatarInputRef.current) avatarInputRef.current.value = '';
      }
    };
    xhr.onerror = () => {
      notify('Network error uploading avatar', 'error');
      setUploadingAvatar(false);
      setAvatarProgress(0);
    };
    xhr.send(fd);
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) { notify('Password must be at least 6 characters', 'error'); return; }
    if (newPassword !== confirmPw) { notify('Passwords do not match', 'error'); return; }
    setSavingPw(true);
    try {
      await changePassword(currentPassword, newPassword, confirmPw);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPw('');
      setSettingsModal(null);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingPw(false);
    }
  };

  const currentNav = navItems.find(
    (i) => pathname === i.href || (i.href !== '/admin/dashboard' && i.href !== '/customer/dashboard' && pathname?.startsWith(i.href))
  );

  const firstName = (user?.full_name || user?.email || 'Admin').split(' ')[0];
  const initial = (user?.full_name || user?.email || 'A').slice(0, 1).toUpperCase();

  return (
    <div className={`min-h-screen flex transition-colors duration-200 ${isDark ? 'dash-dark dark' : 'dash-light'}`}>
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-black/50 backdrop-blur-xs lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Upgraded Enterprise Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen flex flex-col border-r transition-all duration-300 ease-out lg:translate-x-0 ${isDark
          ? 'bg-[#0e0e12] border-zinc-800/90'
          : 'bg-white border-zinc-200/90 shadow-[1px_0_20px_rgba(15,23,42,0.03)]'
          } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} ${collapsed ? 'w-[78px]' : 'w-[256px]'}`}
      >
        {/* Sleek Floating Edge Expand / Collapse Button (Desktop) */}
        <button
          type="button"
          onClick={toggleCollapsed}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`hidden lg:flex absolute -right-3.5 top-5 z-50 h-7 w-7 rounded-full border items-center justify-center shadow-md transition-all duration-200 hover:scale-110 active:scale-95 ${isDark
            ? 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:border-orange-500 hover:text-orange-400'
            : 'bg-white border-zinc-200 text-zinc-700 hover:border-orange-500 hover:text-orange-600'
            }`}
        >
          {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
        </button>

        {/* Brand Row */}
        <div className={`h-16 px-4 border-b flex items-center justify-between gap-2 ${isDark ? 'border-zinc-800/90' : 'border-zinc-100'}`}>
          <Link href="/" className={`flex items-center gap-3 min-w-0 group ${collapsed ? 'mx-auto' : ''}`}>
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center shadow-md shadow-orange-500/20 shrink-0 group-hover:scale-105 transition-transform">
              <Sparkles className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className={`text-[17px] font-extrabold tracking-tight leading-none truncate ${isDark ? 'text-white' : 'text-zinc-900'}`}>
                  BuyPremium<span className="text-orange-500">.AI</span>
                </p>
                <span className={`block text-[12px] font-medium mt-1 ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
                  {isAdminPortal ? 'Admin Workspace' : 'Customer Account'}
                </span>
              </div>
            )}
          </Link>

          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-zinc-500 hover:text-zinc-900">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          {!collapsed && (
            <p className={`px-3 pb-1.5 text-[11px] font-bold uppercase tracking-[0.12em] ${isDark ? 'text-zinc-500' : 'text-zinc-400'}`}>
              {isAdminPortal ? 'Management' : 'Account'}
            </p>
          )}
          {navItems.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== '/admin/dashboard' &&
                item.href !== '/customer/dashboard' &&
                pathname?.startsWith(item.href));
            const isChatNav = item.href === '/admin/live-chat';

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                title={collapsed ? item.label : undefined}
                onClick={() => setSidebarOpen(false)}
                className={`group relative flex items-center gap-3 rounded-xl px-3 py-3 text-base tracking-[-0.01em] transition-all duration-200 ${collapsed ? 'justify-center px-2' : 'hover:translate-x-0.5'
                  } ${active
                    ? isDark
                      ? 'bg-orange-500/15 text-orange-400 font-semibold shadow-sm'
                      : 'bg-orange-50 text-orange-600 font-semibold shadow-xs'
                    : isDark
                      ? 'text-zinc-300 font-medium hover:bg-zinc-800/70 hover:text-white'
                      : 'text-zinc-600 font-medium hover:bg-zinc-100/80 hover:text-zinc-950'
                  }`}
              >
                {active && !collapsed && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-orange-500" />
                )}
                <item.icon
                  className={`h-[18px] w-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110 ${active ? 'text-orange-500' : isDark ? 'text-zinc-400 group-hover:text-zinc-200' : 'text-zinc-400 group-hover:text-zinc-700'
                    }`}
                />
                {!collapsed && <span className="truncate flex-1">{item.label}</span>}
                {!collapsed && isChatNav && notifData.total_count > 0 && (
                  <span className="rounded-full bg-orange-500 text-white text-[11px] font-bold px-2 py-0.5 leading-none">
                    {notifData.total_count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Utility Links */}
        <div className={`p-3 border-t space-y-1 ${isDark ? 'border-zinc-800/90' : 'border-zinc-100'}`}>
          <button
            onClick={() => setSettingsModal('main')}
            title={collapsed ? 'Preferences' : undefined}
            className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-[14px] font-medium transition-all duration-200 ${collapsed ? 'justify-center px-2' : 'hover:translate-x-0.5'
              } ${isDark ? 'text-zinc-300 hover:bg-zinc-800 hover:text-white' : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'}`}
          >
            <Settings className="h-[18px] w-[18px] shrink-0 text-zinc-400" />
            {!collapsed && <span>Preferences</span>}
          </button>

          <Link
            href="/"
            title={collapsed ? 'Storefront' : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2 text-[14px] font-medium transition-all duration-200 ${collapsed ? 'justify-center px-2' : 'hover:translate-x-0.5'
              } ${isDark ? 'text-zinc-300 hover:bg-zinc-800 hover:text-white' : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'}`}
          >
            <ExternalLink className="h-[18px] w-[18px] shrink-0 text-zinc-400" />
            {!collapsed && <span>View Storefront</span>}
          </Link>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Top Bar (Right Side Matches Storefront Circular Buttons + Profile Pill Dropdown) */}
        <header
          className={`sticky top-0 z-20 h-16 border-b px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 backdrop-blur-xl transition-colors ${isDark
            ? 'bg-[#09090B]/85 border-zinc-800/90'
            : 'bg-white/90 border-zinc-200/80 shadow-[0_1px_12px_rgba(15,23,42,0.03)]'
            }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className={`lg:hidden p-2 rounded-full border transition ${isDark ? 'border-zinc-800 text-zinc-300 hover:bg-zinc-800' : 'border-zinc-200 text-zinc-600 hover:bg-zinc-100'}`}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2.5 min-w-0">
              <h2 className={`text-[17px] font-extrabold tracking-tight truncate ${isDark ? 'text-white' : 'text-zinc-900'}`}>
                {currentNav?.label || (isAdminPortal ? 'Dashboard' : 'Overview')}
              </h2>
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live
              </span>
            </div>
          </div>

          {/* RIGHT SIDE: Circular Notification Bell + Circular Dark/Light Toggle + Profile Pill Dropdown */}
          <div className="flex items-center gap-2.5">
            {isAdminPortal && (
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  title="Notifications"
                  className={`relative h-10 w-10 rounded-full border flex items-center justify-center transition-all duration-200 hover:border-orange-500 hover:text-orange-500 hover:scale-105 active:scale-95 ${isDark
                    ? 'border-white/15 bg-white/10 text-white/85'
                    : 'border-slate-200 bg-white text-slate-600'
                    }`}
                >
                  <Bell className="h-[18px] w-[18px]" />
                  {notifData.total_count > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[19px] h-[19px] px-1 rounded-full bg-orange-500 text-white text-[10px] font-extrabold flex items-center justify-center shadow-sm">
                      {notifData.total_count > 99 ? '99+' : notifData.total_count}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className={`absolute right-0 top-full mt-2 w-80 sm:w-96 rounded-2xl border shadow-2xl overflow-hidden z-50 animate-scale-in ${isDark ? 'bg-[#111114] border-zinc-800 text-white' : 'bg-white border-slate-200 text-zinc-900'}`}>
                    <div className={`px-4 py-3 border-b flex items-center justify-between ${isDark ? 'border-zinc-800' : 'border-slate-100'}`}>
                      <span className="font-bold text-sm">Notifications</span>
                      <span className="text-xs text-zinc-500">
                        {notifData.unread_chats} chat • {notifData.open_tickets} tickets
                      </span>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800">
                      {notifData.items.length === 0 ? (
                        <div className="p-6 text-center text-sm text-zinc-500">
                          All caught up! No unread messages.
                        </div>
                      ) : (
                        notifData.items.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              router.push(item.link || '/admin/live-chat');
                            }}
                            className={`w-full text-left px-4 py-3 flex items-start gap-3 transition ${isDark ? 'hover:bg-zinc-800/70' : 'hover:bg-slate-50'}`}
                          >
                            <span className={`mt-0.5 h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${item.type === 'live_chat' ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'}`}>
                              {item.type === 'live_chat' ? <MessageSquare className="h-4 w-4" /> : <LifeBuoy className="h-4 w-4" />}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold truncate">{item.title}</p>
                              <p className="text-xs text-zinc-500 truncate mt-0.5">{item.message}</p>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                    <div className={`p-2.5 border-t text-center ${isDark ? 'border-zinc-800' : 'border-slate-100'}`}>
                      <Link href="/admin/live-chat" onClick={() => setNotifOpen(false)} className="text-xs font-semibold text-orange-500 hover:underline">
                        Open Support &amp; Live Chat →
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Circular Theme Toggle (Exact Storefront Style) */}
            <button
              onClick={toggleTheme}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle theme"
              className={`relative h-10 w-10 rounded-full border flex items-center justify-center transition-all duration-200 hover:border-orange-500 hover:scale-105 active:scale-95 ${isDark ? 'border-white/15 bg-white/10' : 'border-slate-200 bg-white'
                }`}
            >
              <Sun className={`w-4 h-4 text-amber-500 absolute transition-all duration-300 ${isDark ? 'rotate-0 scale-100 opacity-100' : 'rotate-90 scale-50 opacity-0'}`} />
              <Moon className={`w-4 h-4 text-amber-500 absolute transition-all duration-300 ${isDark ? '-rotate-90 scale-50 opacity-0' : 'rotate-0 scale-100 opacity-100'}`} />
            </button>

            {/* Rounded Profile Pill Dropdown (Exact Screenshot Style) */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((o) => !o)}
                className={`pl-2 pr-3.5 h-10 rounded-full border inline-flex items-center gap-2 text-sm font-semibold transition-all duration-200 hover:border-orange-500 ${isDark
                  ? 'border-white/15 bg-white/10 text-white'
                  : 'border-slate-200 bg-white text-slate-800'
                  }`}
              >
                {user?.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={firstName}
                    referrerPolicy="no-referrer"
                    className="h-7 w-7 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <span className="h-7 w-7 rounded-full bg-orange-100 text-orange-600 text-xs font-extrabold flex items-center justify-center shrink-0">
                    {initial}
                  </span>
                )}
                <span className="max-w-[100px] truncate">{firstName}</span>
                <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${profileOpen ? 'rotate-180' : ''}`} />
              </button>

              {profileOpen && (
                <div className={`absolute right-0 top-full mt-2 w-56 rounded-2xl border shadow-xl p-1.5 z-50 animate-scale-in ${isDark ? 'bg-[#111114] border-zinc-800 text-white' : 'bg-white border-slate-200 text-slate-800'}`}>
                  <div className={`px-3 py-2.5 border-b mb-1 ${isDark ? 'border-zinc-800' : 'border-slate-100'}`}>
                    <p className="text-sm font-bold truncate">{user?.full_name || 'Administrator'}</p>
                    <p className="text-xs text-zinc-500 truncate">{user?.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setProfileOpen(false); setSettingsModal('main'); }}
                    className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isDark ? 'hover:bg-zinc-800' : 'hover:bg-slate-50'}`}
                  >
                    <ShieldCheck className="h-4 w-4 text-slate-400" /> Preferences
                  </button>
                  <Link
                    href="/admin/settings"
                    onClick={() => setProfileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isDark ? 'hover:bg-zinc-800' : 'hover:bg-slate-50'}`}
                  >
                    <Settings className="h-4 w-4 text-slate-400" /> Platform Settings
                  </Link>
                  <Link
                    href="/"
                    onClick={() => setProfileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isDark ? 'hover:bg-zinc-800' : 'hover:bg-slate-50'}`}
                  >
                    <ExternalLink className="h-4 w-4 text-slate-400" /> View Storefront
                  </Link>
                  <div className={`my-1 border-t ${isDark ? 'border-zinc-800' : 'border-slate-100'}`} />
                  <button
                    type="button"
                    onClick={() => { setProfileOpen(false); logout({ redirectToLogin: true }); }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition"
                  >
                    <LogOut className="h-4 w-4" /> Log Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full mx-auto animate-fade-in-up">
          {children}
        </main>
      </div>

      {/* Rich Preferences & Change Password Modal (with Eye Show/Hide Icons) */}
      {settingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className={`w-full max-w-md rounded-2xl border shadow-2xl p-6 space-y-5 animate-scale-in ${isDark ? 'bg-[#111114] border-zinc-800 text-white' : 'bg-white border-zinc-200 text-zinc-900'}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold">
                {settingsModal === 'password'
                  ? 'Change Password'
                  : settingsModal === 'profile'
                    ? 'Profile Settings'
                    : 'Workspace Preferences'}
              </h2>
              <button onClick={() => setSettingsModal(null)} className="text-zinc-400 hover:text-zinc-600 p-1 rounded-lg">
                <X className="h-4 w-4" />
              </button>
            </div>

            {settingsModal === 'main' ? (
              <div className="space-y-3 text-sm">
                {/* Account Summary */}
                <div className={`flex items-center gap-3 rounded-xl border p-3.5 ${isDark ? 'border-zinc-800 bg-zinc-900/60' : 'border-zinc-200 bg-zinc-50'}`}>
                  {user?.avatar_url ? (
                    <img src={user.avatar_url} alt="" referrerPolicy="no-referrer" className="h-11 w-11 rounded-full object-cover" />
                  ) : (
                    <span className="h-11 w-11 rounded-full bg-orange-100 text-orange-600 font-extrabold flex items-center justify-center shrink-0">
                      {initial}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="font-bold truncate">{user?.full_name || 'Administrator'}</p>
                    <p className="text-xs text-zinc-500 truncate">{user?.email}</p>
                  </div>
                </div>

                {/* Dark Mode Toggle */}
                <div className={`flex items-center justify-between rounded-xl border px-4 py-3 ${isDark ? 'border-zinc-800 bg-zinc-900/60' : 'border-zinc-200 bg-zinc-50'}`}>
                  <span className="flex items-center gap-2.5 font-medium">
                    {isDark ? <Moon className="h-4 w-4 text-amber-400" /> : <Sun className="h-4 w-4 text-amber-500" />} Dark Mode
                  </span>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className={`w-11 h-6 rounded-full transition-colors relative ${isDark ? 'bg-orange-500' : 'bg-zinc-300'}`}
                  >
                    <span className={`block h-4 w-4 rounded-full bg-white transition-transform ${isDark ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                </div>

                {/* Compact Sidebar Toggle */}
                <div className={`flex items-center justify-between rounded-xl border px-4 py-3 ${isDark ? 'border-zinc-800 bg-zinc-900/60' : 'border-zinc-200 bg-zinc-50'}`}>
                  <span className="flex items-center gap-2.5 font-medium">
                    <PanelLeft className="h-4 w-4 text-blue-500" /> Compact Sidebar
                  </span>
                  <button
                    type="button"
                    onClick={toggleCollapsed}
                    className={`w-11 h-6 rounded-full transition-colors relative ${collapsed ? 'bg-orange-500' : 'bg-zinc-300'}`}
                  >
                    <span className={`block h-4 w-4 rounded-full bg-white transition-transform ${collapsed ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                </div>

                {/* Notification Alerts Toggle */}
                <div className={`flex items-center justify-between rounded-xl border px-4 py-3 ${isDark ? 'border-zinc-800 bg-zinc-900/60' : 'border-zinc-200 bg-zinc-50'}`}>
                  <span className="flex items-center gap-2.5 font-medium">
                    <Volume2 className="h-4 w-4 text-emerald-500" /> Chat &amp; Ticket Alerts
                  </span>
                  <button
                    type="button"
                    onClick={toggleSoundAlerts}
                    className={`w-11 h-6 rounded-full transition-colors relative ${soundAlerts ? 'bg-orange-500' : 'bg-zinc-300'}`}
                  >
                    <span className={`block h-4 w-4 rounded-full bg-white transition-transform ${soundAlerts ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                </div>

                {/* Profile Settings Button */}
                <button
                  type="button"
                  onClick={() => setSettingsModal('profile')}
                  className={`w-full flex items-center justify-between rounded-xl border px-4 py-3 font-medium transition ${isDark ? 'border-zinc-800 hover:bg-zinc-800' : 'border-zinc-200 hover:bg-zinc-50'}`}
                >
                  <span className="flex items-center gap-2.5"><User className="h-4 w-4 text-orange-500" /> Profile Settings &amp; Photo</span>
                  <ChevronRight className="h-4 w-4 text-zinc-400" />
                </button>

                {/* Manage User Roles Shortcut (Admin) */}
                {isAdminPortal && (
                  <Link
                    href="/admin/users"
                    onClick={() => setSettingsModal(null)}
                    className={`w-full flex items-center justify-between rounded-xl border px-4 py-3 font-medium transition ${isDark ? 'border-zinc-800 hover:bg-zinc-800' : 'border-zinc-200 hover:bg-zinc-50'}`}
                  >
                    <span className="flex items-center gap-2.5"><Users className="h-4 w-4 text-indigo-500" /> Manage Users &amp; Roles</span>
                    <ChevronRight className="h-4 w-4 text-zinc-400" />
                  </Link>
                )}

                {/* Change Password Button */}
                <button
                  type="button"
                  onClick={() => setSettingsModal('password')}
                  className={`w-full flex items-center justify-between rounded-xl border px-4 py-3 font-medium transition ${isDark ? 'border-zinc-800 hover:bg-zinc-800' : 'border-zinc-200 hover:bg-zinc-50'}`}
                >
                  <span className="flex items-center gap-2.5"><Lock className="h-4 w-4 text-zinc-400" /> Change Password</span>
                  <ChevronRight className="h-4 w-4 text-zinc-400" />
                </button>

                {/* Sign Out */}
                <button
                  type="button"
                  onClick={() => { setSettingsModal(null); logout({ redirectToLogin: true }); }}
                  className="w-full flex items-center gap-2.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-4 py-3 font-semibold text-rose-600 dark:text-rose-400 transition"
                >
                  <LogOut className="h-4 w-4" /> Log Out
                </button>
              </div>
            ) : settingsModal === 'profile' ? (
              <form onSubmit={handleProfileSave} className="space-y-4 text-sm">
                <div className={`flex items-center gap-4 rounded-xl border p-3.5 ${isDark ? 'border-zinc-800 bg-zinc-900/60' : 'border-zinc-200 bg-zinc-50'}`}>
                  <div className="relative shrink-0">
                    {user?.avatar_url ? (
                      <img src={user.avatar_url} alt="" referrerPolicy="no-referrer" className="h-14 w-14 rounded-full object-cover border-2 border-white shadow" />
                    ) : (
                      <span className="h-14 w-14 rounded-full bg-orange-100 text-orange-600 text-lg font-extrabold flex items-center justify-center">
                        {initial}
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={uploadingAvatar}
                      onClick={() => avatarInputRef.current?.click()}
                      className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center shadow"
                      title="Upload photo"
                    >
                      {uploadingAvatar ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
                    </button>
                    <input ref={avatarInputRef} type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <button
                      type="button"
                      disabled={uploadingAvatar}
                      onClick={() => avatarInputRef.current?.click()}
                      className="text-sm font-bold text-orange-500 hover:underline"
                    >
                      {uploadingAvatar ? `Uploading ${avatarProgress}%...` : 'Upload Profile Picture'}
                    </button>
                    <p className="text-xs text-zinc-500">Role: <strong className="capitalize">{(user?.roles || ['admin']).join(', ').replace(/_/g, ' ')}</strong></p>
                    {uploadingAvatar && (
                      <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                        <div className="h-full bg-orange-500 transition-all" style={{ width: `${avatarProgress}%` }} />
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">Full Name</label>
                  <input required value={profileForm.full_name} onChange={(e) => setProfileForm((p) => ({ ...p, full_name: e.target.value }))} className="input-field" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">Phone / WhatsApp</label>
                  <input value={profileForm.phone} onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))} placeholder="01XXXXXXXXX" className="input-field" />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setSettingsModal('main')} className="btn-secondary py-2 text-sm">Back</button>
                  <button type="submit" disabled={savingProfile} className="btn-primary py-2 text-sm">{savingProfile ? 'Saving...' : 'Save Profile'}</button>
                </div>
              </form>
            ) : (
              <form onSubmit={handlePasswordSubmit} className="space-y-3.5 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">Current Password</label>
                  <div className="relative">
                    <input
                      type={showCurrentPw ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                      className="input-field pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPw((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                    >
                      {showCurrentPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">New Password</label>
                  <div className="relative">
                    <input
                      type={showNewPw ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="input-field pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                    >
                      {showNewPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">Confirm New Password</label>
                  <div className="relative">
                    <input
                      type={showConfirmPw ? 'text' : 'password'}
                      required
                      value={confirmPw}
                      onChange={(e) => setConfirmPw(e.target.value)}
                      placeholder="Repeat new password"
                      className="input-field pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                    >
                      {showConfirmPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setSettingsModal('main')} className="btn-secondary py-2 text-sm">Back</button>
                  <button type="submit" disabled={savingPw} className="btn-primary py-2 text-sm">{savingPw ? 'Updating...' : 'Update Password'}</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
