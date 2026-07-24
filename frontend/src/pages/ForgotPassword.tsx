import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { Wallet } from 'lucide-react';
import { Spinner } from '../components/ui';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [devLink, setDevLink] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setSent(true);
      if (res.devResetLink) setDevLink(res.devResetLink);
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
          {sent ? (
            <div className="space-y-3">
              <p className="text-sm text-paper">If that email exists, a reset link has been sent. Check your inbox.</p>
              {devLink && (
                <div className="text-xs bg-ink border border-line rounded-md p-3">
                  <p className="text-paper-dim mb-1">SMTP isn't configured, so here's your reset link directly:</p>
                  <a href={devLink} className="text-gold break-all hover:underline">{devLink}</a>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              <p className="text-sm text-paper-dim">Enter your email and we'll send you a reset link.</p>
              <input
                type="email" required placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-ink border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-gold"
              />
              {error && <p className="text-sm text-rust">{error}</p>}
              <button type="submit" disabled={busy}
                className="w-full bg-gold text-ink font-medium py-2 rounded-md text-sm hover:bg-gold-dim transition-colors disabled:opacity-50">
                {busy ? <span className="flex items-center justify-center gap-2"><Spinner size={14} /> Sending…</span> : 'Send reset link'}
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
