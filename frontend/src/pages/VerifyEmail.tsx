import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { api } from '../api/client';
import { Wallet, CheckCircle2, XCircle } from 'lucide-react';

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [status, setStatus] = useState<'checking' | 'ok' | 'error'>('checking');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) { setStatus('error'); setMessage('Missing verification token.'); return; }
    api.get(`/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then((res) => { setStatus('ok'); setMessage(res.message); })
      .catch((err) => { setStatus('error'); setMessage(err.message); });
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-ink px-4">
      <div className="w-full max-w-sm text-center">
        <div className="flex items-center gap-2 justify-center mb-8">
          <Wallet size={22} className="text-gold" />
          <span className="font-display text-2xl text-paper">FinSight</span>
        </div>
        <div className="bg-panel border border-line rounded-lg p-8">
          {status === 'checking' && <p className="text-paper-dim text-sm">Verifying…</p>}
          {status === 'ok' && (
            <>
              <CheckCircle2 size={32} className="text-sage mx-auto mb-3" />
              <p className="text-sm text-paper">{message}</p>
            </>
          )}
          {status === 'error' && (
            <>
              <XCircle size={32} className="text-rust mx-auto mb-3" />
              <p className="text-sm text-rust">{message}</p>
            </>
          )}
        </div>
        <p className="text-center text-sm text-paper-dim mt-4">
          <Link to="/login" className="text-gold hover:underline">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
