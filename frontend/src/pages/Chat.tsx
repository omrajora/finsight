import { useState, useRef, useEffect } from 'react';
import { api } from '../api/client';
import { SectionTitle, formatMoney } from '../components/ui';
import { Send, Bot, User } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid } from 'recharts';

interface ChartData { type: 'bar' | 'pie' | 'list'; data: Array<{ label: string; value: number; date?: string }>; }
interface Message { role: 'user' | 'assistant'; text: string; chart?: ChartData | null; }

const SUGGESTIONS = [
  'Where did I spend most money?',
  'How much did I save?',
  'Suggest a budget',
  'Predict next month',
  'Can I afford ₹40000?',
];

const COLORS = ['#d4a657', '#7fb894', '#c1666b', '#6b8a9e', '#a3853f', '#9b7fb8'];

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', text: "Hi! I'm your FinSight assistant. Ask me about your spending, savings, or forecasts — I answer using your real transaction data." },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  async function send(text: string) {
    if (!text.trim()) return;
    setMessages((m) => [...m, { role: 'user', text }]);
    setInput('');
    setBusy(true);
    try {
      const res = await api.post('/chat', { message: text });
      setMessages((m) => [...m, { role: 'assistant', text: res.reply, chart: res.chart }]);
    } catch (err) {
      setMessages((m) => [...m, { role: 'assistant', text: err instanceof Error ? err.message : 'Something went wrong.' }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      <SectionTitle sub="A data-driven assistant that queries your transactions directly.">Ask FinSight</SectionTitle>

      <div className="flex-1 overflow-y-auto space-y-4 pr-1">
        {messages.map((m, i) => (
          <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${m.role === 'user' ? 'bg-gold text-ink' : 'bg-panel border border-line text-gold'}`}>
              {m.role === 'user' ? <User size={14} /> : <Bot size={14} />}
            </div>
            <div className={`max-w-lg ${m.role === 'user' ? 'text-right' : ''}`}>
              <div className={`inline-block px-4 py-2.5 rounded-lg text-sm ${m.role === 'user' ? 'bg-gold text-ink' : 'bg-panel border border-line text-paper'}`}>
                {m.text}
              </div>
              {m.chart && <div className="mt-2 bg-panel border border-line rounded-lg p-3"><ChartRenderer chart={m.chart} /></div>}
            </div>
          </div>
        ))}
        {busy && <p className="text-xs text-paper-dim pl-11">Thinking…</p>}
        <div ref={endRef} />
      </div>

      <div className="flex gap-2 flex-wrap mt-3 mb-3">
        {SUGGESTIONS.map((s) => (
          <button key={s} onClick={() => send(s)} className="text-xs px-3 py-1.5 rounded-full border border-line text-paper-dim hover:border-gold hover:text-gold transition-colors">
            {s}
          </button>
        ))}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2">
        <input
          value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about your finances…"
          className="flex-1 bg-panel border border-line rounded-md px-4 py-2.5 text-sm focus:outline-none focus:border-gold"
        />
        <button type="submit" disabled={busy} className="bg-gold text-ink px-4 rounded-md hover:bg-gold-dim transition-colors disabled:opacity-50">
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}

function ChartRenderer({ chart }: { chart: ChartData }) {
  if (chart.type === 'pie') {
    return (
      <ResponsiveContainer width="100%" height={180}>
        <PieChart>
          <Pie data={chart.data} dataKey="value" nameKey="label" innerRadius={40} outerRadius={70}>
            {chart.data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
          </Pie>
          <Tooltip contentStyle={{ background: '#141d18', border: '1px solid #263229', borderRadius: 8, fontSize: 12 }} formatter={(v) => formatMoney(Number(v))} />
        </PieChart>
      </ResponsiveContainer>
    );
  }
  if (chart.type === 'list') {
    return (
      <div className="space-y-1 max-h-40 overflow-y-auto">
        {chart.data.map((d, i) => (
          <div key={i} className="flex justify-between text-xs">
            <span className="text-paper-dim">{d.label}{d.date ? ` · ${new Date(d.date).toLocaleDateString()}` : ''}</span>
            <span className="font-mono-num">{formatMoney(d.value)}</span>
          </div>
        ))}
      </div>
    );
  }
  return (
    <ResponsiveContainer width="100%" height={160}>
      <BarChart data={chart.data}>
        <CartesianGrid stroke="#263229" vertical={false} />
        <XAxis dataKey="label" tick={{ fill: '#b8c2b7', fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: '#b8c2b7', fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
        <Tooltip contentStyle={{ background: '#141d18', border: '1px solid #263229', borderRadius: 8, fontSize: 12 }} formatter={(v) => formatMoney(Number(v))} />
        <Bar dataKey="value" fill="#d4a657" radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
