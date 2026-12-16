import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { verifyAdminPassword } from '../utils/security';

interface AdminLockScreenProps {
  onUnlock: () => void;
}

export function AdminLockScreen({ onUnlock }: AdminLockScreenProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError('Enter the Secret Admin Password.');
      return;
    }
    setChecking(true);
    setError('');
    const valid = await verifyAdminPassword(password);
    setChecking(false);

    if (valid) {
      setPassword('');
      onUnlock();
    } else {
      setError('Incorrect Admin Password. Access denied.');
    }
  };

  return (
    <div className="max-w-md mx-auto py-4">
      <div className="royal-card rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2.5">
          <div className="w-14 h-14 rounded-2xl bg-[#1C180E] border border-[#D4AF37]/45 flex items-center justify-center text-[#F5D061] mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="font-royal text-2xl font-bold text-gold-gradient">
            Admin Access Locked
          </h2>
          <p className="text-xs sm:text-sm text-[#C5B358]/80 leading-relaxed">
            Enter your secret master password to unlock Card Studio, customer analytics, and business settings.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="secret-admin-password"
              className="block text-xs font-medium text-[#C5B358] mb-1.5"
            >
              Secret Admin Password
            </label>
            <div className="relative">
              <input
                id="secret-admin-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                placeholder="Enter secret password"
                autoComplete="current-password"
                className="royal-input w-full rounded-xl pl-4 pr-11 py-3 text-sm min-h-[48px]"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-[#C5B358]/70 hover:text-[#F8F5EE] cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-300 bg-red-950/40 border border-red-500/35 rounded-xl px-3.5 py-2.5 text-center">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={checking}
            className="w-full min-h-[48px] rounded-xl bg-gold-gradient text-[#09090B] font-bold text-sm inline-flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(212,175,55,0.22)] cursor-pointer disabled:opacity-50"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{checking ? 'Verifying...' : 'Unlock Admin Studio'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
