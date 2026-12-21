import { useState } from 'react';
import { X } from 'lucide-react';

interface AuthModalProps {
  mode: 'login' | 'signup';
  onClose: () => void;
  onSuccess: (name: string, email: string) => void;
  onSwitchMode: (mode: 'login' | 'signup') => void;
}

export function AuthModal({ mode, onClose, onSuccess, onSwitchMode }: AuthModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (mode === 'signup' && name.trim().length < 2) {
      setError('Enter your display name.');
      return;
    }
    if (password.trim().length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }
    const displayName = mode === 'signup' ? name.trim() : email.split('@')[0];
    onSuccess(displayName, email.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-[#1B262B] bg-[#101619] p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="auth-modal-title" className="text-[20px] font-bold text-[#EFF4F6]">
              {mode === 'login' ? 'Sign in to BetBridge' : 'Create free account'}
            </h2>
            <p className="mt-1 text-[13px] text-[#94A6AE]">
              Save custom slips, sync bankroll entries, and manage free push alerts.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-[#667982] hover:text-[#EFF4F6]"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="block text-[12px] font-medium text-[#94A6AE] mb-1">
                Display Name
              </label>
              <input
                id="auth-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError(null);
                }}
                placeholder="e.g. Chidi Okafor"
                className="w-full h-11 px-3.5 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[14px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-[12px] font-medium text-[#94A6AE] mb-1">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError(null);
              }}
              placeholder="you@example.com"
              className="w-full h-11 px-3.5 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[14px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-[12px] font-medium text-[#94A6AE] mb-1">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(null);
              }}
              placeholder="••••••••"
              className="w-full h-11 px-3.5 rounded-lg border border-[#1B262B] bg-[#080B0D] text-[14px] text-[#EFF4F6] focus:border-[#06B6D4] focus:outline-none"
            />
          </div>

          {error && (
            <p className="text-[12px] text-rose-400" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full h-11 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#03161A] font-semibold text-[14px] transition-colors"
          >
            {mode === 'login' ? 'Sign In' : 'Create Free Account'}
          </button>
        </form>

        <div className="pt-3 border-t border-[#1B262B] text-center text-[13px] text-[#94A6AE]">
          {mode === 'login' ? (
            <>
              New to BetBridge?{' '}
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  onSwitchMode('signup');
                }}
                className="font-semibold text-[#06B6D4] hover:text-[#22D3EE]"
              >
                Create free account
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  onSwitchMode('login');
                }}
                className="font-semibold text-[#06B6D4] hover:text-[#22D3EE]"
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
