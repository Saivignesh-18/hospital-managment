import { FormEvent, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { HeartPulse, ShieldCheck } from 'lucide-react';
import { api, apiErrorMessage } from '../lib/api';
import { Spinner } from '../components/ui/States';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      setDone(true);
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-4">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 shadow-card">
        <div className="mb-6 flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-700 text-white dark:bg-brand-500 dark:text-brand-950">
            <HeartPulse className="h-4 w-4" strokeWidth={2.5} />
          </span>
          <span className="text-base font-bold tracking-tight text-ink">LifeCare</span>
        </div>

        <h1 className="font-serif text-2xl text-ink">Set a new password</h1>
        <p className="mt-1 text-sm text-ink-soft">Choose a strong password for your account.</p>

        {!token && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            Missing or invalid reset link. Request a new one from the sign-in page.
          </div>
        )}

        {done ? (
          <div className="mt-6 flex flex-col items-center gap-2 text-center">
            <ShieldCheck className="h-10 w-10 text-emerald-500" />
            <p className="font-medium text-ink">Password updated</p>
            <p className="text-sm text-ink-soft">Redirecting you to sign in…</p>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                {error}
              </div>
            )}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-soft">New password</label>
              <input type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 8 chars, upper, lower, number" required />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-soft">Confirm password</label>
              <input type="password" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
            </div>
            <button type="submit" disabled={loading || !token} className="btn-primary w-full">
              {loading ? <Spinner className="h-4 w-4 border-white/40 border-t-white" /> : 'Update password'}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-sm text-ink-soft">
          <Link to="/login" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
