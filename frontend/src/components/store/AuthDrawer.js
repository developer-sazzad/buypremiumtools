'use client';

import { useState } from 'react';
import Link from 'next/link';
import { X, Mail, Lock, UserPlus } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';

export default function AuthDrawer() {
  const { authDrawerOpen, setAuthDrawerOpen, login, loginWithGoogle } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!authDrawerOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password, { redirect: true });
    } catch (err) {
      setError(err.message || 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs" onClick={() => setAuthDrawerOpen(false)} />
      <aside className="relative z-10 w-full max-w-sm bg-white h-full shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">Sign In</h2>
          <button onClick={() => setAuthDrawerOpen(false)} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900">
            <X className="h-4 w-4" /> Close
          </button>
        </div>

        <div className="p-6 flex-1 overflow-y-auto">
          {error && <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="input-field pl-11" />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">Password</label>
                <Link href="/forgot-password" onClick={() => setAuthDrawerOpen(false)} className="text-xs font-medium text-blue-600 hover:underline">Forgot?</Link>
              </div>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="input-field pl-11" />
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">{loading ? 'Signing in...' : 'Log In'}</button>
          </form>

          <button
            type="button"
            onClick={async () => {
              setError('');
              try { await loginWithGoogle({ redirect: true }); } catch (err) { setError(err.message); }
            }}
            className="btn-secondary w-full mt-3"
          >
            Continue with Google
          </button>

          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <div className="h-12 w-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
              <UserPlus className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-800">No account yet?</p>
            <Link href="/register" onClick={() => setAuthDrawerOpen(false)} className="text-sm font-bold text-blue-600 hover:underline mt-2 inline-block">
              Create An Account
            </Link>
          </div>
        </div>
      </aside>
    </div>
  );
}
