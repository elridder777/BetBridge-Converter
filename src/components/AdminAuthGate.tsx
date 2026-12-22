import { useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';

interface AdminAuthGateProps {
  mode: 'env' | 'claimed' | 'unclaimed';
  loading: boolean;
  onAuthenticated: (token: string, email: string, mode: 'env' | 'claimed') => void;
  onBackHome: () => void;
}

export function AdminAuthGate({
  mode,
  loading,
  onAuthenticated,
  onBackHome,
}: AdminAuthGateProps) {
  const isBootstrap = mode === 'unclaimed';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();

    if (isBootstrap || mode === 'claimed') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        setError('Enter a valid admin email address.');
        return;
      }
    }

    if (password.length < (isBootstrap ? 8 : 1)) {
      setError(
        isBootstrap
          ? 'Choose an admin password with at least 8 characters.'
          : 'Enter your web admin password.'
      );
      return;
    }

    if (isBootstrap && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const endpoint = isBootstrap ? '/api/admin/bootstrap' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.token) {
        setError(data?.error || 'Could not sign in as web admin.');
        return;
      }
      onAuthenticated(data.token, data.email || trimmedEmail || 'admin', data.mode || (isBootstrap ? 'claimed' : mode));
    } catch {
      setError('Network error while contacting the admin auth server.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <div className="rounded-xl border border-[#1B262B] bg-[#101619] p-8 space-y-3">
          <div className="mx-auto h-10 w-10 rounded-lg bg-[#06B6D4]/15 border border-[#06B6D4]/30 flex items-center justify-center text-[#22D3EE]">
            <Lock className="h-5 w-5 animate-pulse" aria-hidden="true" />
          </div>
          <p className="text-[14px] text-[#94A6AE]">Checking web admin session…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:py-24">
      <div className="rounded-2xl border border-[#1B262B] bg-[#101619] p-6 sm:p-8 space-y-6 shadow-2xl">
        <div className="space-y-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#06B6D4]/15 border border-[#06B6D4]/30 text-[#22D3EE]">
            {isBootstrap ? (
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Lock className="h-6 w-6" aria-hidden="true" />
            )}
          </div>
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#22D3EE]">
            {isBootstrap ? 'First-Run Admin Setup' : 'Restricted Area'}
          </p>
          <h1 className="text-[22px] font-bold tracking-tight text-[#EFF4F6]">
            {isBootstrap ? 'Create Web Admin Account' : 'Web Admin Sign In'}
          </h1>
          <p className="text-[13px] text-[#94A6AE] leading-relaxed">
            {isBootstrap
              ? 'Claim the one-time web admin login to unlock site content, social media links, affiliate codes, support links, and ad slot controls.'
              : 'Sign in with your web admin credentials to edit website content, social media links, affiliate codes, and sponsor placements.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-auth-email"
              className="block text-[12px] font-medium text-[#C7D3D8] mb-1.5"
            >
              Admin Email{mode === 'env' ? ' (if required)' : ''}
            </label>
            <input
              id="admin-auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder="admin@swapmyslip.app"
              className="w-full h-11 px-3.5 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] placeholder:text-[#667982] focus:border-[#06B6D4] focus:outline-none"
              required={mode !== 'env'}
            />
          </div>

          <div>
            <label
              htmlFor="admin-auth-password"
              className="block text-[12px] font-medium text-[#C7D3D8] mb-1.5"
            >
              {isBootstrap ? 'New Admin Password (min 8 chars)' : 'Admin Password'}
            </label>
            <div className="relative">
              <input
                id="admin-auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={isBootstrap ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={isBootstrap ? 'Choose a strong password' : 'Enter your password'}
                className="w-full h-11 pl-3.5 pr-10 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] placeholder:text-[#667982] focus:border-[#06B6D4] focus:outline-none"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#667982] hover:text-[#EFF4F6]"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {isBootstrap && (
            <div>
              <label
                htmlFor="admin-auth-confirm"
                className="block text-[12px] font-medium text-[#C7D3D8] mb-1.5"
              >
                Confirm Admin Password
              </label>
              <input
                id="admin-auth-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Re-enter password"
                className="w-full h-11 px-3.5 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[13px] text-[#EFF4F6] placeholder:text-[#667982] focus:border-[#06B6D4] focus:outline-none"
                required
              />
            </div>
          )}

          {error && (
            <p className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-300" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] disabled:opacity-60 text-[#03161A] text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]"
          >
            {submitting
              ? isBootstrap
                ? 'Creating Admin…'
                : 'Signing In…'
              : isBootstrap
              ? 'Create Admin & Unlock Dashboard'
              : 'Sign In to Admin Dashboard'}
          </button>
        </form>

        <div className="pt-4 border-t border-[#1B262B] flex items-center justify-between text-[12px] text-[#667982]">
          <button
            type="button"
            onClick={onBackHome}
            className="hover:text-[#EFF4F6] transition-colors"
          >
            ← Back to SwapMySlip
          </button>
          <span className="font-mono text-[11px]">
            {isBootstrap ? 'One-time setup' : 'Protected route'}
          </span>
        </div>
      </div>
    </div>
  );
}
