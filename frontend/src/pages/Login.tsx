import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import GoogleSignInButton from '../components/GoogleSignInButton';
import { Wallet } from 'lucide-react';
import { Spinner } from '../components/ui';

export default function Login() {
  const { login, verify2fa } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [pendingToken, setPendingToken] = useState<string | null>(null);
  const [code, setCode] = useState('');

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = await login(email, password);
      if (result.requires2fa && result.pendingToken) {
        setPendingToken(result.pendingToken);
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setBusy(false);
    }
  }

  async function onVerify2fa(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingToken) return;
    setError('');
    setBusy(true);
    try {
      await verify2fa(pendingToken, code);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid code');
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

        {pendingToken ? (
          <form onSubmit={onVerify2fa} className="bg-panel border border-line rounded-lg p-6 space-y-4">
            <p className="text-sm text-paper-dim">Enter the 6-digit code from your authenticator app.</p>
            <input
              autoFocus inputMode="numeric" maxLength={6} placeholder="123456" value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full bg-ink border border-line rounded-md px-3 py-2 text-center text-lg tracking-[0.5em] focus:outline-none focus:border-gold"
            />
            {error && <p className="text-sm text-rust">{error}</p>}
            <button type="submit" disabled={busy}
              className="w-full bg-gold text-ink font-medium py-2 rounded-md text-sm hover:bg-gold-dim transition-colors disabled:opacity-50">
              {busy ? <span className="flex items-center justify-center gap-2"><Spinner size={14} /> Verifying…</span> : 'Verify'}
            </button>
            <button type="button" onClick={() => { setPendingToken(null); setCode(''); }} className="w-full text-xs text-paper-dim hover:text-paper">
              Back to login
            </button>
          </form>
        ) : (
          <>
            <form onSubmit={onSubmit} className="bg-panel border border-line rounded-lg p-6 space-y-4">
              <div>
                <label className="text-xs text-paper-dim uppercase tracking-wider">Email</label>
                <input
                  type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                  className="w-full mt-1 bg-ink border border-line rounded-md px-3 py-2 text-sm text-paper focus:outline-none focus:border-gold"
                />
              </div>
              <div>
                <div className="flex justify-between items-baseline">
                  <label className="text-xs text-paper-dim uppercase tracking-wider">Password</label>
                  <Link to="/forgot-password" className="text-xs text-gold hover:underline">Forgot?</Link>
                </div>
                <input
                  type="password" value={password} onChange={(e) => setPassword(e.target.value)} required
                  className="w-full mt-1 bg-ink border border-line rounded-md px-3 py-2 text-sm text-paper focus:outline-none focus:border-gold"
                />
              </div>
              {error && <p className="text-sm text-rust">{error}</p>}
              <button
                type="submit" disabled={busy}
                className="w-full bg-gold text-ink font-medium py-2 rounded-md text-sm hover:bg-gold-dim transition-colors disabled:opacity-50"
              >
                {busy ? <span className="flex items-center justify-center gap-2"><Spinner size={14} /> Signing in…</span> : 'Sign in'}
              </button>
            </form>

            <div className="flex items-center gap-3 my-4">
              <div className="flex-1 h-px bg-line" />
              <span className="text-xs text-paper-dim">or</span>
              <div className="flex-1 h-px bg-line" />
            </div>
            <GoogleSignInButton onError={setError} />

            <p className="text-center text-sm text-paper-dim mt-4">
              No account? <Link to="/register" className="text-gold hover:underline">Create one</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
