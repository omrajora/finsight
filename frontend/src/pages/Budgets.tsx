import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { Card, SectionTitle, formatMoney, EmptyState, Spinner } from '../components/ui';
import { Plus, X, Sparkles } from 'lucide-react';

interface BudgetRow { id: string; category: string; amount: number; spent: number; remaining: number; percentUsed: number; }
interface Rec { category: string; recommended: number; }

export default function Budgets() {
  const [budgets, setBudgets] = useState<BudgetRow[]>([]);
  const [recs, setRecs] = useState<Rec[]>([]);
  const [showForm, setShowForm] = useState(false);

  function load() {
    api.get('/budgets').then((res) => setBudgets(res.budgets));
    api.get('/budgets/recommendations').then((res) => setRecs(res.recommendations));
  }
  useEffect(load, []);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <SectionTitle sub="Set limits, and watch how close you're running to them.">Budgets</SectionTitle>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-1.5 bg-gold text-ink text-sm font-medium px-4 py-2 rounded-md hover:bg-gold-dim transition-colors h-fit">
          <Plus size={15} /> New budget
        </button>
      </div>

      {budgets.length === 0 ? (
        <EmptyState title="No budgets set for this month" hint="Add one, or use a recommendation below." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          {budgets.map((b) => (
            <Card key={b.id}>
              <div className="flex justify-between items-baseline mb-2">
                <span className="text-sm">{b.category}</span>
                <span className="font-mono-num text-xs text-paper-dim">{formatMoney(b.spent)} / {formatMoney(b.amount)}</span>
              </div>
              <div className="w-full h-2 bg-line rounded-full overflow-hidden">
                <div className={`h-full ${b.percentUsed > 100 ? 'bg-rust' : b.percentUsed > 85 ? 'bg-gold' : 'bg-sage'}`} style={{ width: `${Math.min(100, b.percentUsed)}%` }} />
              </div>
              <p className={`text-xs mt-1 ${b.remaining < 0 ? 'text-rust' : 'text-paper-dim'}`}>
                {b.remaining < 0 ? `Over by ${formatMoney(Math.abs(b.remaining))}` : `${formatMoney(b.remaining)} remaining`}
              </p>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <div className="flex items-center gap-2 mb-3">
          <Sparkles size={14} className="text-gold" />
          <p className="text-xs uppercase tracking-wider text-paper-dim">Smart Budget Recommendations</p>
        </div>
        <p className="text-xs text-paper-dim mb-3">Based on your trailing spending average, plus a 10% buffer.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {recs.map((r) => (
            <div key={r.category} className="flex justify-between text-sm ledger-rule pb-2">
              <span>{r.category}</span>
              <span className="font-mono-num text-gold">{formatMoney(r.recommended)}</span>
            </div>
          ))}
          {recs.length === 0 && <p className="text-sm text-paper-dim">Log a few expenses to unlock recommendations.</p>}
        </div>
      </Card>

      {showForm && <BudgetForm onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load(); }} />}
    </div>
  );
}

const CATEGORIES = ['Food', 'Shopping', 'Transport', 'Travel', 'Bills', 'Healthcare', 'Entertainment'];

function BudgetForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [category, setCategory] = useState('Food');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/budgets', { category, amount: Number(amount), period: 'monthly' });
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
          <h2 className="font-display text-lg">New budget</h2>
          <button onClick={onClose}><X size={18} className="text-paper-dim" /></button>
        </div>
        <form onSubmit={onSubmit} className="space-y-3">
          <select value={category} onChange={(e) => setCategory(e.target.value)}
            className="w-full bg-ink border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-gold">
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <input required type="number" placeholder="Monthly limit" value={amount} onChange={(e) => setAmount(e.target.value)}
            className="w-full bg-ink border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-gold" />
          {error && <p className="text-sm text-rust">{error}</p>}
          <button type="submit" disabled={busy} className="w-full bg-gold text-ink font-medium py-2 rounded-md text-sm hover:bg-gold-dim transition-colors disabled:opacity-50">
            {busy ? <span className="flex items-center justify-center gap-2"><Spinner size={14} /> Saving…</span> : 'Save budget'}
          </button>
        </form>
      </div>
    </div>
  );
}
