import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { Card, SectionTitle, formatMoney, EmptyState } from '../components/ui';
import { RefreshCw, X } from 'lucide-react';

interface Sub { id: string; merchant: string; amount: number; cycle_days: number; next_renewal: string; detected: number; }

export default function Subscriptions() {
  const [subs, setSubs] = useState<Sub[]>([]);
  const [detecting, setDetecting] = useState(false);

  function load() { api.get('/subscriptions').then((r) => setSubs(r.subscriptions)); }
  useEffect(load, []);

  async function detect() {
    setDetecting(true);
    try {
      await api.post('/subscriptions/detect');
      load();
    } finally {
      setDetecting(false);
    }
  }

  async function remove(id: string) {
    await api.del(`/subscriptions/${id}`);
    load();
  }

  const totalMonthly = subs.reduce((s, sub) => s + sub.amount, 0);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <SectionTitle sub="Recurring merchants, detected automatically from your transaction history.">Subscriptions</SectionTitle>
        <button onClick={detect} disabled={detecting} className="flex items-center gap-1.5 bg-gold text-ink text-sm font-medium px-4 py-2 rounded-md hover:bg-gold-dim transition-colors h-fit disabled:opacity-50">
          <RefreshCw size={15} className={detecting ? 'animate-spin' : ''} /> {detecting ? 'Scanning…' : 'Scan for subscriptions'}
        </button>
      </div>

      {subs.length > 0 && (
        <Card className="mb-4">
          <p className="text-xs uppercase tracking-wider text-paper-dim">Total Monthly Recurring Cost</p>
          <p className="font-mono-num text-2xl text-gold mt-1">{formatMoney(totalMonthly)}</p>
        </Card>
      )}

      {subs.length === 0 ? (
        <EmptyState title="No subscriptions detected yet" hint="Click 'Scan for subscriptions' to find recurring merchants in your transactions." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {subs.map((s) => (
            <Card key={s.id} className="flex items-center justify-between">
              <div>
                <p className="text-sm text-paper">{s.merchant}</p>
                <p className="text-xs text-paper-dim mt-0.5">Renews {new Date(s.next_renewal).toLocaleDateString()} · every ~{s.cycle_days}d</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono-num text-gold">{formatMoney(s.amount)}</span>
                <button onClick={() => remove(s.id)} className="text-paper-dim hover:text-rust transition-colors"><X size={14} /></button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
