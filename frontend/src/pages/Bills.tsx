import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { Card, SectionTitle, formatMoney, EmptyState, Badge, Spinner } from '../components/ui';
import { Plus, X, Check } from 'lucide-react';

interface Bill { id: string; name: string; amount: number; due_date: string; isPaid: boolean; daysUntil: number; isOverdue: boolean; }

export default function Bills() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [showForm, setShowForm] = useState(false);

  function load() { api.get('/bills').then((r) => setBills(r.bills)); }
  useEffect(load, []);

  async function markPaid(id: string) {
    await api.put(`/bills/${id}`, { isPaid: true });
    load();
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <SectionTitle sub="Never miss rent, electricity, or that last internet payment.">Bills</SectionTitle>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-1.5 bg-gold text-ink text-sm font-medium px-4 py-2 rounded-md hover:bg-gold-dim transition-colors h-fit">
          <Plus size={15} /> Add bill
        </button>
      </div>

      {bills.length === 0 ? (
        <EmptyState title="No bills tracked yet" />
      ) : (
        <Card>
          {bills.map((b) => (
            <div key={b.id} className="flex items-center justify-between py-3 ledger-rule">
              <div className="flex items-center gap-3">
                <span className="text-sm">{b.name}</span>
                {b.isPaid ? <Badge tone="positive">Paid</Badge> : b.isOverdue ? <Badge tone="warning">Overdue</Badge> : <Badge>{b.daysUntil}d left</Badge>}
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono-num text-sm">{formatMoney(b.amount)}</span>
                {!b.isPaid && (
                  <button onClick={() => markPaid(b.id)} className="text-xs px-2 py-1 rounded-md border border-line text-paper-dim hover:border-sage hover:text-sage transition-colors flex items-center gap-1">
                    <Check size={12} /> Mark paid
                  </button>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}

      {showForm && <BillForm onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load(); }} />}
    </div>
  );
}

function BillForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/bills', { name, amount: Number(amount), dueDate });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 px-4" onClick={onClose}>
      <div className="bg-panel border border-line rounded-lg p-6 w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg">Add bill</h2>
          <button onClick={onClose}><X size={18} className="text-paper-dim" /></button>
        </div>
        <form onSubmit={onSubmit} className="space-y-3">
          <input required placeholder="Bill name (e.g. Electricity)" value={name} onChange={(e) => setName(e.target.value)}
            className="w-full bg-ink border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-gold" />
          <input required type="number" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)}
            className="w-full bg-ink border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-gold" />
          <input required type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
            className="w-full bg-ink border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-gold" />
          {error && <p className="text-sm text-rust">{error}</p>}
          <button type="submit" disabled={busy} className="w-full bg-gold text-ink font-medium py-2 rounded-md text-sm hover:bg-gold-dim transition-colors disabled:opacity-50">
            {busy ? <span className="flex items-center justify-center gap-2"><Spinner size={14} /> Saving…</span> : 'Save bill'}
          </button>
        </form>
      </div>
    </div>
  );
}
