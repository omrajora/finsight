import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { Card, SectionTitle, Badge } from '../components/ui';
import { ShieldCheck, MailWarning, KeyRound } from 'lucide-react';

export default function Settings() {
  const { user, refreshUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Profile form state
  const [name, setName] = useState(user?.name || '');
  const [income, setIncome] = useState(String(user?.monthlyIncome || ''));
  const [profileMsg, setProfileMsg] = useState('');

  // 2FA setup flow state
  const [setupData, setSetupData] = useState<{ secret: string; qrCode: string } | null>(null);
  const [code, setCode] = useState('');

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setProfileMsg(''); setError('');
    try {
      await api.put('/auth/me', { name, monthlyIncome: Number(income) || 0 });
      await refreshUser();
      setProfileMsg('Profile updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setBusy(false);
    }
  }

  async function resendVerification() {
    setBusy(true); setError(''); setMessage('');
    try {
      const res = await api.post('/auth/resend-verification');
      setMessage(res.devVerifyLink ? `Verification link: ${res.devVerifyLink}` : 'Verification email sent — check your inbox.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to resend');
    } finally {
      setBusy(false);
    }
  }

  async function start2faSetup() {
    setBusy(true); setError('');
    try {
      const res = await api.post('/auth/2fa/setup');
      setSetupData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start 2FA setup');
    } finally {
      setBusy(false);
    }
  }

  async function enable2fa(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api.post('/auth/2fa/enable', { code });
      setSetupData(null);
      setCode('');
      await refreshUser();
      setMessage('Two-factor authentication enabled.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid code');
    } finally {
      setBusy(false);
    }
  }

  async function disable2fa() {
    setBusy(true); setError('');
    try {
      await api.post('/auth/2fa/disable');
      await refreshUser();
      setMessage('Two-factor authentication disabled.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to disable');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <SectionTitle sub="Manage your account security.">Settings</SectionTitle>

      {message && <p className="text-sm text-sage mb-4 break-all">{message}</p>}
      {error && <p className="text-sm text-rust mb-4">{error}</p>}

      <Card className="mb-4">
        <p className="text-xs uppercase tracking-wider text-paper-dim mb-3">Profile</p>
        <form onSubmit={saveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-paper-dim">Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)}
              className="w-full mt-1 bg-ink border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-gold" />
          </div>
          <div>
            <label className="text-xs text-paper-dim">Monthly Income</label>
            <input type="number" value={income} onChange={(e) => setIncome(e.target.value)} placeholder="60000"
              className="w-full mt-1 bg-ink border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-gold" />
          </div>
          <div className="sm:col-span-2">
            {profileMsg && <p className="text-xs text-sage mb-2">{profileMsg}</p>}
            <button type="submit" disabled={busy} className="bg-gold text-ink text-sm font-medium px-4 py-2 rounded-md hover:bg-gold-dim transition-colors disabled:opacity-50">
              Save profile
            </button>
          </div>
        </form>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card>
          <div className="flex items-center gap-2 mb-3">
            <MailWarning size={16} className="text-gold" />
            <p className="text-xs uppercase tracking-wider text-paper-dim">Email Verification</p>
          </div>
          <p className="text-sm text-paper mb-1">{user?.email}</p>
          {user?.emailVerified ? (
            <Badge tone="positive">Verified</Badge>
          ) : (
            <>
              <Badge tone="warning">Not verified</Badge>
              <button onClick={resendVerification} disabled={busy} className="block mt-3 text-sm text-gold hover:underline disabled:opacity-50">
                Resend verification email
              </button>
            </>
          )}
        </Card>

        <Card>
          <div className="flex items-center gap-2 mb-3">
            <ShieldCheck size={16} className="text-gold" />
            <p className="text-xs uppercase tracking-wider text-paper-dim">Two-Factor Authentication</p>
          </div>
          {user?.twofaEnabled ? (
            <>
              <Badge tone="positive">Enabled</Badge>
              <button onClick={disable2fa} disabled={busy} className="block mt-3 text-sm text-rust hover:underline disabled:opacity-50">
                Disable 2FA
              </button>
            </>
          ) : setupData ? (
            <form onSubmit={enable2fa} className="space-y-3">
              <p className="text-xs text-paper-dim">Scan this QR code with Google Authenticator, Authy, or any TOTP app.</p>
              <img src={setupData.qrCode} alt="2FA QR code" className="w-40 h-40 mx-auto rounded-md" />
              <p className="text-xs text-paper-dim text-center break-all">Or enter manually: <span className="font-mono-num text-gold">{setupData.secret}</span></p>
              <input
                autoFocus inputMode="numeric" maxLength={6} placeholder="Enter 6-digit code" value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full bg-ink border border-line rounded-md px-3 py-2 text-center tracking-[0.4em] focus:outline-none focus:border-gold"
              />
              <button type="submit" disabled={busy} className="w-full bg-gold text-ink font-medium py-2 rounded-md text-sm hover:bg-gold-dim transition-colors disabled:opacity-50">
                {busy ? 'Verifying…' : 'Confirm & enable'}
              </button>
            </form>
          ) : (
            <>
              <Badge>Disabled</Badge>
              <button onClick={start2faSetup} disabled={busy} className="flex items-center gap-1.5 mt-3 text-sm text-gold hover:underline disabled:opacity-50">
                <KeyRound size={13} /> Set up 2FA
              </button>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
