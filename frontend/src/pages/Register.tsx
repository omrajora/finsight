import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import GoogleSignInButton from '../components/GoogleSignInButton';
import { Wallet, MailCheck } from 'lucide-react';
import { Spinner } from '../components/ui';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [income, setIncome] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState<{ emailDelivered: boolean; devVerifyLink?: string } | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = await register(name, email, password, income ? Number(income) : undefined);
      if (!result.emailDelivered) {
        setVerifyNotice(result);
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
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

        {verifyNotice ? (
          <div className="bg-panel border border-line rounded-lg p-6 text-center space-y-3">
            <MailCheck size={28} className="text-gold mx-auto" />
            <p className="text-sm text-paper">Account created! Please verify your email to unlock all features.</p>
            {verifyNotice.devVerifyLink && (
              <div className="text-xs bg-ink border border-line rounded-md p-3 text-left">
                <p className="text-paper-dim mb-1">SMTP isn't configured, so here's your verification link directly:</p>
                <a href={verifyNotice.devVerifyLink} className="text-gold break-all hover:underline">{verifyNotice.devVerifyLink}</a>
              </div>
            )}
            <button onClick={() => navigate('/')} className="w-full bg-gold text-ink font-medium py-2 rounded-md text-sm hover:bg-gold-dim transition-colors">
              Continue to dashboard
            </button>
          </div>
        ) : (
          <>
            <form onSubmit={onSubmit} className="bg-panel border border-line rounded-lg p-6 space-y-4">
              <div>
                <label className="text-xs text-paper-dim uppercase tracking-wider">Name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} required
                  className="w-full mt-1 bg-ink border border-line rounded-md px-3 py-2 text-sm text-paper focus:outline-none focus:border-gold" />
              </div>
              <div>
                <label className="text-xs text-paper-dim uppercase tracking-wider">Email</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                  className="w-full mt-1 bg-ink border border-line rounded-md px-3 py-2 text-sm text-paper focus:outline-none focus:border-gold" />
              </div>
              <div>
                <label className="text-xs text-paper-dim uppercase tracking-wider">Password</label>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6}
                  className="w-full mt-1 bg-ink border border-line rounded-md px-3 py-2 text-sm text-paper focus:outline-none focus:border-gold" />
              </div>
              <div>
                <label className="text-xs text-paper-dim uppercase tracking-wider">Monthly income (optional)</label>
                <input type="number" value={income} onChange={(e) => setIncome(e.target.value)} placeholder="60000"
                  className="w-full mt-1 bg-ink border border-line rounded-md px-3 py-2 text-sm text-paper focus:outline-none focus:border-gold" />
              </div>
              {error && <p className="text-sm text-rust">{error}</p>}
              <button type="submit" disabled={busy}
                className="w-full bg-gold text-ink font-medium py-2 rounded-md text-sm hover:bg-gold-dim transition-colors disabled:opacity-50">
                {busy ? <span className="flex items-center justify-center gap-2"><Spinner size={14} /> Creating account…</span> : 'Create account'}
              </button>
            </form>

            <div className="flex items-center gap-3 my-4">
              <div className="flex-1 h-px bg-line" />
              <span className="text-xs text-paper-dim">or</span>
              <div className="flex-1 h-px bg-line" />
            </div>
            <GoogleSignInButton onError={setError} />

            <p className="text-center text-sm text-paper-dim mt-4">
              Already have an account? <Link to="/login" className="text-gold hover:underline">Sign in</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
