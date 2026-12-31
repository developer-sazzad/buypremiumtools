'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/contexts/AppContext';

export default function ForgotPasswordPage() {
  const { resetPassword } = useApp();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch (err) {
      setError(err.message || 'Could not send reset email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#F5F7FA]">
      <div className="w-full max-w-md card p-8 space-y-5 animate-fade-in-up">
        <h1 className="text-2xl font-extrabold text-slate-900">Forgot Password</h1>
        <p className="text-xs text-slate-500">Enter your email address to receive a password reset link.</p>
        {error && <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">{error}</div>}
        {sent ? (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800">
            Reset link sent to <strong>{email}</strong>.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" placeholder="you@example.com" />
            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">{loading ? 'Sending...' : 'Send Reset Link'}</button>
          </form>
        )}
        <p className="text-center text-xs"><Link href="/login" className="font-bold text-blue-600 hover:underline">Back to Sign In</Link></p>
      </div>
    </div>
  );
}
