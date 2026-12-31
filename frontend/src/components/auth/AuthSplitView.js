'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { getStoredToken } from '@/lib/api/client';
import { SessionLoader } from '@/components/ui/DashboardUI';

function GoogleLogo() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45c-.28 1.49-1.12 2.75-2.38 3.6v2.99h3.85c2.25-2.07 3.57-5.12 3.57-8.62z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.85-2.99c-1.07.72-2.44 1.14-4.08 1.14-3.14 0-5.8-2.12-6.75-4.97H1.27v3.08C3.24 21.26 7.3 24 12 24z" />
      <path fill="#FBBC05" d="M5.25 14.27A7.22 7.22 0 0 1 4.87 12c0-.79.14-1.56.38-2.27V6.65H1.27A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.27 5.35l3.98-3.08z" />
      <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.3 0 3.24 2.74 1.27 6.65l3.98 3.08c.95-2.85 3.61-4.97 6.75-4.97z" />
    </svg>
  );
}

const INPUT_CLASS =
  'w-full h-[44px] rounded-lg border border-slate-300/90 dark:border-white/15 bg-white dark:bg-white/5 px-3.5 text-[15px] text-[#1a1f36] dark:text-white placeholder:text-slate-400 transition focus:border-[#071251] dark:focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-[#071251]/10 dark:focus:ring-indigo-400/20';

const LINK_CLASS = 'font-medium text-[#071251] dark:text-indigo-400 hover:underline';

function FieldLabel({ htmlFor, children }) {
  return (
    <label htmlFor={htmlFor} className="mb-2 block text-[14px] font-medium text-[#3c4257] dark:text-slate-300">
      {children} <span aria-hidden="true" className="text-rose-500">*</span>
    </label>
  );
}

function PasswordInput({ visible, onToggle, ...inputProps }) {
  return (
    <div className="relative">
      <input {...inputProps} type={visible ? 'text' : 'password'} required className={`${INPUT_CLASS} pr-11`} />
      <button
        type="button"
        onClick={onToggle}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
        aria-label={visible ? 'Hide password' : 'Show password'}
      >
        {visible ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
      </button>
    </div>
  );
}

function SubmitButton({ loading, children }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="flex h-[44px] w-full items-center justify-center rounded-lg bg-[#071251] hover:bg-[#0d1e7a] dark:bg-indigo-600 dark:hover:bg-indigo-500 text-[15px] font-medium text-white shadow-sm transition-colors disabled:opacity-60"
    >
      {loading ? (
        <span role="status" aria-label="Loading" className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
      ) : (
        children
      )}
    </button>
  );
}

export default function AuthSplitView({ initialMode = 'login' }) {
  const router = useRouter();
  const { user, authLoading, login, register, loginWithGoogle, getDashboardPath } = useApp();

  const [mode, setMode] = useState(initialMode); // 'login' | 'register'
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    acceptTerms: true,
  });

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  // The store Header normally applies the saved theme, but it isn't rendered on this page.
  useEffect(() => {
    if (window.localStorage.getItem('bpt_theme') === 'dark') {
      document.documentElement.classList.add('dark');
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user && getStoredToken()) {
      router.replace(getDashboardPath(user));
    }
  }, [authLoading, user, router, getDashboardPath]);

  if (authLoading || (user && getStoredToken())) {
    return <SessionLoader text="Redirecting to your dashboard..." />;
  }

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setShowPassword(false);
    if (typeof window !== 'undefined') {
      const targetPath = nextMode === 'register' ? '/register' : '/login';
      if (window.location.pathname !== targetPath) {
        window.history.replaceState(null, '', targetPath);
      }
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(loginForm.email, loginForm.password, { redirect: true });
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (!regForm.fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!regForm.phone.trim()) {
      setError('Please enter your WhatsApp or phone number for order delivery.');
      return;
    }
    if (regForm.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (regForm.password !== regForm.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!regForm.acceptTerms) {
      setError('Please agree to the Terms & Digital Delivery Policy.');
      return;
    }
    setLoading(true);
    try {
      await register(
        {
          fullName: regForm.fullName.trim(),
          email: regForm.email.trim(),
          password: regForm.password,
          phone: regForm.phone.trim(),
        },
        { redirect: true }
      );
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      await loginWithGoogle({ redirect: true });
    } catch (err) {
      setError(err.message || 'Google sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  const isLogin = mode === 'login';

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col bg-[#f8fafc] dark:bg-[#0b0f17] text-[#1a1f36] dark:text-white">
      {/* Soft diagonal gradient + vertical grid lines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-[36%] h-[120vh] w-[720px] -rotate-[22deg] bg-gradient-to-b from-indigo-500/20 via-teal-400/20 to-sky-400/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(15,23,42,0.03)_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[length:160px_100%]"
      />

      <header className="relative z-10 h-20 border-b border-slate-200/70 dark:border-white/10">
        <div className="mx-auto flex h-full max-w-[1264px] items-center px-6">
          <Link href="/" aria-label="BuyPremiumTools home" className="text-[22px] font-extrabold tracking-tight">
            BuyPremium<span className="text-orange-500">.TOOLS</span>
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className={`w-full animate-fade-in-up ${isLogin ? 'max-w-[440px]' : 'max-w-[600px]'}`}>
          <div className="overflow-hidden rounded-2xl border border-slate-200/70 dark:border-white/10 bg-white dark:bg-[#121926] shadow-[0_12px_32px_rgba(15,23,42,0.07)]">
            <div className="px-6 pb-8 pt-9 sm:px-10">
              <h1 className="text-[24px] font-semibold leading-8 tracking-[-0.02em]">
                {isLogin ? 'Welcome Back!' : 'Create your account'}
              </h1>
              <p className="mb-7 mt-1.5 text-[14px] text-slate-500 dark:text-slate-400">
                {isLogin
                  ? 'Enter your email and password to sign in to your account.'
                  : 'Fill in your details to start ordering digital products.'}
              </p>

              {error && (
                <div
                  role="alert"
                  className="mb-5 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2.5 text-[14px] font-medium text-rose-700 dark:text-rose-300"
                >
                  {error}
                </div>
              )}

              {isLogin ? (
                <form onSubmit={handleLogin} className="space-y-5">
                  <div>
                    <FieldLabel htmlFor="auth-email">Email address</FieldLabel>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={loginForm.email}
                      onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between">
                      <FieldLabel htmlFor="auth-password">Password</FieldLabel>
                      <Link href="/forgot-password" className={`mb-2 text-[13.5px] ${LINK_CLASS}`}>
                        Forgot your password?
                      </Link>
                    </div>
                    <PasswordInput
                      id="auth-password"
                      autoComplete="current-password"
                      visible={showPassword}
                      onToggle={() => setShowPassword((s) => !s)}
                      value={loginForm.password}
                      onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    />
                  </div>
                  <SubmitButton loading={loading}>Sign in</SubmitButton>
                </form>
              ) : (
                <form onSubmit={handleRegister} className="space-y-5">
                  <div>
                    <FieldLabel htmlFor="reg-name">Full name</FieldLabel>
                    <input
                      id="reg-name"
                      required
                      autoComplete="name"
                      value={regForm.fullName}
                      onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4">
                    <div>
                      <FieldLabel htmlFor="reg-email">Email address</FieldLabel>
                      <input
                        id="reg-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={regForm.email}
                        onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <FieldLabel htmlFor="reg-phone">WhatsApp / Phone</FieldLabel>
                      <input
                        id="reg-phone"
                        type="tel"
                        required
                        autoComplete="tel"
                        value={regForm.phone}
                        onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                        className={INPUT_CLASS}
                        placeholder="01XXXXXXXXX"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4">
                    <div>
                      <FieldLabel htmlFor="reg-password">Password</FieldLabel>
                      <PasswordInput
                        id="reg-password"
                        minLength={6}
                        autoComplete="new-password"
                        visible={showPassword}
                        onToggle={() => setShowPassword((s) => !s)}
                        value={regForm.password}
                        onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                        placeholder="Min 6 characters"
                      />
                    </div>
                    <div>
                      <FieldLabel htmlFor="reg-confirm">Confirm password</FieldLabel>
                      <PasswordInput
                        id="reg-confirm"
                        autoComplete="new-password"
                        visible={showPassword}
                        onToggle={() => setShowPassword((s) => !s)}
                        value={regForm.confirmPassword}
                        onChange={(e) => setRegForm({ ...regForm, confirmPassword: e.target.value })}
                      />
                    </div>
                  </div>
                  <label className="flex cursor-pointer items-start gap-2.5 text-[14px] text-[#3c4257] dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={regForm.acceptTerms}
                      onChange={(e) => setRegForm({ ...regForm, acceptTerms: e.target.checked })}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-[#071251] dark:accent-indigo-500"
                    />
                    <span>
                      I agree to the{' '}
                      <Link href="/terms" className={LINK_CLASS}>Terms</Link> &amp;{' '}
                      <Link href="/delivery-policy" className={LINK_CLASS}>Digital Delivery Policy</Link>.
                    </span>
                  </label>
                  <SubmitButton loading={loading}>Create account</SubmitButton>
                </form>
              )}

              <div className="my-5 flex items-center gap-3 text-[13px] text-slate-500 dark:text-slate-400">
                <div className="flex-grow border-t border-slate-200 dark:border-white/10" />
                or
                <div className="flex-grow border-t border-slate-200 dark:border-white/10" />
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleGoogle}
                className="flex h-[44px] w-full items-center justify-center gap-2.5 rounded-lg border border-slate-300/90 dark:border-white/15 bg-white dark:bg-white/5 text-[15px] font-medium transition-colors hover:bg-slate-50 dark:hover:bg-white/10 disabled:opacity-60"
              >
                <GoogleLogo />
                Continue with Google
              </button>
            </div>

            <div className="border-t border-slate-200/60 dark:border-white/10 bg-slate-50/90 dark:bg-white/[0.02] px-6 py-[18px] text-center text-[14px] text-[#3c4257] dark:text-slate-300">
              {isLogin ? 'New to BuyPremiumTools?' : 'Already have an account?'}{' '}
              <button
                type="button"
                onClick={() => switchMode(isLogin ? 'register' : 'login')}
                className={LINK_CLASS}
              >
                {isLogin ? 'Create account' : 'Sign in'}
              </button>
            </div>
          </div>

          <nav
            aria-label="Footer"
            className="mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[13px] text-slate-500 dark:text-slate-400"
          >
            <Link href="/" className="hover:text-slate-800 dark:hover:text-slate-200">© BuyPremiumTools</Link>
            <span aria-hidden="true">•</span>
            <Link href="/contact" className="hover:text-slate-800 dark:hover:text-slate-200">Support</Link>
            <span aria-hidden="true">•</span>
            <Link href="/privacy-policy" className="hover:text-slate-800 dark:hover:text-slate-200">Privacy</Link>
            <span aria-hidden="true">•</span>
            <Link href="/terms" className="hover:text-slate-800 dark:hover:text-slate-200">Terms</Link>
          </nav>
        </div>
      </main>
    </div>
  );
}
