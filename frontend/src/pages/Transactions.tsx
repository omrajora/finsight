import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { Card, SectionTitle, formatMoney, Badge, EmptyState, PageLoader, Spinner } from '../components/ui';
import { Plus, X, Trash2 } from 'lucide-react';

interface Tx {
  id: string; amount: number; type: string; category: string; subcategory?: string;
  merchant?: string; location?: string; payment_method?: string; occurred_at: string; tags: string[];
}

const CATEGORIES = ['Food', 'Shopping', 'Transport', 'Travel', 'Bills', 'Healthcare', 'Entertainment', 'Salary', 'Other'];
const PAYMENT_METHODS = ['UPI', 'Credit Card', 'Debit Card', 'Cash', 'Bank Transfer'];

export default function Transactions() {
  const [txs, setTxs] = useState<Tx[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [filterCategory, setFilterCategory] = useState('');
  const [loading, setLoading] = useState(true);

  function load() {
    setLoading(true);
    const q = filterCategory ? `?category=${encodeURIComponent(filterCategory)}` : '';
    api.get(`/transactions${q}`).then((res) => setTxs(res.transactions)).finally(() => setLoading(false));
  }

  useEffect(load, [filterCategory]);

  async function handleDelete(id: string) {
    await api.del(`/transactions/${id}`);
    load();
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <SectionTitle sub="Every rupee, categorized and searchable.">Transactions</SectionTitle>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-1.5 bg-gold text-ink text-sm font-medium px-4 py-2 rounded-md hover:bg-gold-dim transition-colors h-fit"
        >
          <Plus size={15} /> Add transaction
        </button>
      </div>

      <div className="flex gap-2 mb-4 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
        <button onClick={() => setFilterCategory('')} className={`text-xs px-3 py-1.5 rounded-full border ${!filterCategory ? 'border-gold text-gold' : 'border-line text-paper-dim'}`}>All</button>
        {CATEGORIES.map((c) => (
          <button key={c} onClick={() => setFilterCategory(c)} className={`text-xs px-3 py-1.5 rounded-full border ${filterCategory === c ? 'border-gold text-gold' : 'border-line text-paper-dim'}`}>{c}</button>
        ))}
      </div>

      <Card>
        {loading ? (
          <PageLoader label="Loading transactions…" />
        ) : txs.length === 0 ? (
          <EmptyState title="No transactions yet" hint="Add your first transaction to start tracking." />
        ) : (
          <div>
            {txs.map((t) => (
              <div key={t.id} className="flex items-center justify-between py-3 ledger-rule group">
                <div className="flex items-center gap-3">
                  <div>
                    <p className="text-sm text-paper">{t.merchant || t.category}</p>
                    <p className="text-xs text-paper-dim">{new Date(t.occurred_at).toLocaleDateString()} · {t.payment_method || '—'}</p>
                  </div>
                  <Badge>{t.category}{t.subcategory ? ` / ${t.subcategory}` : ''}</Badge>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`font-mono-num text-sm ${t.type === 'income' ? 'text-sage' : 'text-paper'}`}>
                    {t.type === 'income' ? '+' : '-'}{formatMoney(t.amount)}
                  </span>
                  <button onClick={() => handleDelete(t.id)} className="opacity-0 group-hover:opacity-100 text-paper-dim hover:text-rust transition-opacity">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {showForm && <TransactionForm onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load(); }} />}
    </div>
  );
}

function TransactionForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [merchant, setMerchant] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [notes, setNotes] = useState('');
  const [occurredAt, setOccurredAt] = useState(new Date().toISOString().slice(0, 16));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api.post('/transactions', {
        amount: Number(amount), type, category, merchant, paymentMethod, notes,
        occurredAt: new Date(occurredAt).toISOString(),
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 px-4" onClick={onClose}>
      <div className="bg-panel border border-line rounded-lg p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg">Add transaction</h2>
          <button onClick={onClose}><X size={18} className="text-paper-dim" /></button>
        </div>
        <form onSubmit={onSubmit} className="space-y-3">
          <div className="flex gap-2">
            {['expense', 'income'].map((t) => (
              <button type="button" key={t} onClick={() => setType(t)}
                className={`flex-1 text-sm py-1.5 rounded-md border ${type === t ? 'border-gold text-gold' : 'border-line text-paper-dim'}`}>
                {t === 'expense' ? 'Expense' : 'Income'}
              </button>
            ))}
          </div>
          <input required type="number" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)}
            className="w-full bg-ink border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-gold" />
          <select value={category} onChange={(e) => setCategory(e.target.value)}
            className="w-full bg-ink border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-gold">
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <input placeholder="Merchant (optional)" value={merchant} onChange={(e) => setMerchant(e.target.value)}
            className="w-full bg-ink border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-gold" />
          <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}
            className="w-full bg-ink border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-gold">
            {PAYMENT_METHODS.map((p) => <option key={p}>{p}</option>)}
          </select>
          <input type="datetime-local" value={occurredAt} onChange={(e) => setOccurredAt(e.target.value)}
            className="w-full bg-ink border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-gold" />
          <input placeholder="Notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)}
            className="w-full bg-ink border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-gold" />
          {error && <p className="text-sm text-rust">{error}</p>}
          <button type="submit" disabled={busy}
            className="w-full bg-gold text-ink font-medium py-2 rounded-md text-sm hover:bg-gold-dim transition-colors disabled:opacity-50">
            {busy ? <span className="flex items-center justify-center gap-2"><Spinner size={14} /> Saving…</span> : 'Save transaction'}
          </button>
        </form>
      </div>
    </div>
  );
}
