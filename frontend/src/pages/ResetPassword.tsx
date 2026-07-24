import { useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { Wallet } from 'lucide-react';
import { Spinner } from '../components/ui';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    setBusy(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      setDone(true);
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-ink px-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 justify-center mb-8">
          <Wallet size={22} className="text-gold" />
          <span className="font-display text-2xl text-paper">FinSight</span>
        </div>
        <div className="bg-panel border border-line rounded-lg p-6">
          {!token ? (
            <p className="text-sm text-rust">Missing reset token. Use the link from your email.</p>
          ) : done ? (
            <p className="text-sm text-sage">Password updated! Redirecting to sign in…</p>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              <input
                type="password" required minLength={6} placeholder="New password" value={password} onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-ink border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-gold"
              />
              <input
                type="password" required minLength={6} placeholder="Confirm password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
                className="w-full bg-ink border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-gold"
              />
              {error && <p className="text-sm text-rust">{error}</p>}
              <button type="submit" disabled={busy}
                className="w-full bg-gold text-ink font-medium py-2 rounded-md text-sm hover:bg-gold-dim transition-colors disabled:opacity-50">
                {busy ? <span className="flex items-center justify-center gap-2"><Spinner size={14} /> Updating…</span> : 'Update password'}
              </button>
            </form>
          )}
        </div>
        <p className="text-center text-sm text-paper-dim mt-4">
          <Link to="/login" className="text-gold hover:underline">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
