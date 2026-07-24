import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { Card, SectionTitle, formatMoney, EmptyState, Spinner } from '../components/ui';
import { Plus, X, Target } from 'lucide-react';

interface Goal { id: string; name: string; target_amount: number; current_amount: number; target_date?: string; progressPercent: number; }

export default function Goals() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [showForm, setShowForm] = useState(false);

  function load() { api.get('/goals').then((r) => setGoals(r.goals)); }
  useEffect(load, []);

  async function addProgress(g: Goal, amount: number) {
    await api.put(`/goals/${g.id}`, { currentAmount: g.current_amount + amount });
    load();
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <SectionTitle sub="Name what you're saving for, and watch it get closer.">Goals</SectionTitle>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-1.5 bg-gold text-ink text-sm font-medium px-4 py-2 rounded-md hover:bg-gold-dim transition-colors h-fit">
          <Plus size={15} /> New goal
        </button>
      </div>

      {goals.length === 0 ? (
        <EmptyState title="No goals yet" hint="Create one — like 'Buy Laptop' or 'Emergency Fund'." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {goals.map((g) => (
            <Card key={g.id}>
              <div className="flex items-center gap-2 mb-1">
                <Target size={15} className="text-gold" />
                <p className="font-display text-lg">{g.name}</p>
              </div>
              <p className="text-xs text-paper-dim mb-3">
                {formatMoney(g.current_amount)} of {formatMoney(g.target_amount)}
                {g.target_date && ` · by ${new Date(g.target_date).toLocaleDateString()}`}
              </p>
              <div className="w-full h-2 bg-line rounded-full overflow-hidden mb-3">
                <div className="h-full bg-sage" style={{ width: `${g.progressPercent}%` }} />
              </div>
              <div className="flex items-center justify-between">
                <span className="font-mono-num text-sage text-sm">{g.progressPercent}% complete</span>
                <div className="flex gap-2">
                  {[1000, 5000].map((amt) => (
                    <button key={amt} onClick={() => addProgress(g, amt)} className="text-xs px-2 py-1 rounded-md border border-line text-paper-dim hover:border-gold hover:text-gold transition-colors">
                      +{formatMoney(amt)}
                    </button>
                  ))}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {showForm && <GoalForm onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load(); }} />}
    </div>
  );
}

function GoalForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/goals', { name, targetAmount: Number(targetAmount), targetDate: targetDate || undefined });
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
          <h2 className="font-display text-lg">New goal</h2>
          <button onClick={onClose}><X size={18} className="text-paper-dim" /></button>
        </div>
        <form onSubmit={onSubmit} className="space-y-3">
          <input required placeholder="Goal name (e.g. Buy Laptop)" value={name} onChange={(e) => setName(e.target.value)}
            className="w-full bg-ink border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-gold" />
          <input required type="number" placeholder="Target amount" value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)}
            className="w-full bg-ink border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-gold" />
          <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)}
            className="w-full bg-ink border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-gold" />
          {error && <p className="text-sm text-rust">{error}</p>}
          <button type="submit" disabled={busy} className="w-full bg-gold text-ink font-medium py-2 rounded-md text-sm hover:bg-gold-dim transition-colors disabled:opacity-50">
            {busy ? <span className="flex items-center justify-center gap-2"><Spinner size={14} /> Saving…</span> : 'Save goal'}
          </button>
        </form>
      </div>
    </div>
  );
}
