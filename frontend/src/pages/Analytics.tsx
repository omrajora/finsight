import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { Card, SectionTitle, formatMoney } from '../components/ui';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

const COLORS = ['#d4a657', '#7fb894', '#c1666b', '#6b8a9e', '#a3853f', '#9b7fb8', '#b8c2b7'];

export default function Analytics() {
  const [categories, setCategories] = useState<Array<{ category: string; amount: number; percent: number }>>([]);
  const [comparison, setComparison] = useState<Array<{ category: string; current: number; previous: number; growthPercent: number }>>([]);
  const [heatmap, setHeatmap] = useState<{ byDay: Record<string, number>; highestSpendingDay: string } | null>(null);
  const [timeOfDay, setTimeOfDay] = useState<Record<string, number>>({});
  const [merchants, setMerchants] = useState<Array<{ merchant: string; amount: number }>>([]);
  const [payments, setPayments] = useState<Array<{ method: string; amount: number }>>([]);

  useEffect(() => {
    api.get('/analytics/category').then((r) => setCategories(r.categories));
    api.get('/analytics/monthly-comparison').then((r) => setComparison(r.comparison));
    api.get('/analytics/heatmap').then(setHeatmap);
    api.get('/analytics/time-of-day').then((r) => setTimeOfDay(r.buckets));
    api.get('/analytics/merchants').then((r) => setMerchants(r.merchants));
    api.get('/analytics/payment-methods').then((r) => setPayments(r.methods));
  }, []);

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const maxDayVal = heatmap ? Math.max(1, ...Object.values(heatmap.byDay)) : 1;

  return (
    <div>
      <SectionTitle sub="Where your money goes, broken down every way that matters.">Analytics</SectionTitle>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <Card>
          <p className="text-xs uppercase tracking-wider text-paper-dim mb-3">Spending by Category</p>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={categories} dataKey="amount" nameKey="category" innerRadius={55} outerRadius={85} paddingAngle={2}>
                {categories.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: '#141d18', border: '1px solid #263229', borderRadius: 8, fontSize: 12 }} formatter={(v) => formatMoney(Number(v))} />
            </PieChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 mt-2">
            {categories.map((c, i) => (
              <div key={c.category} className="flex items-center gap-2 text-xs">
                <span className="w-2 h-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                <span className="text-paper-dim">{c.category}</span>
                <span className="font-mono-num ml-auto">{c.percent}%</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <p className="text-xs uppercase tracking-wider text-paper-dim mb-3">This Month vs Last Month</p>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={comparison} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid stroke="#263229" horizontal={false} />
              <XAxis type="number" tick={{ fill: '#b8c2b7', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="category" tick={{ fill: '#f4f1e8', fontSize: 11 }} axisLine={false} tickLine={false} width={80} />
              <Tooltip contentStyle={{ background: '#141d18', border: '1px solid #263229', borderRadius: 8, fontSize: 12 }} formatter={(v) => formatMoney(Number(v))} />
              <Bar dataKey="previous" fill="#263229" radius={[0, 3, 3, 0]} name="Last month" />
              <Bar dataKey="current" fill="#d4a657" radius={[0, 3, 3, 0]} name="This month" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
        <Card>
          <p className="text-xs uppercase tracking-wider text-paper-dim mb-3">Spending Heatmap</p>
          <div className="space-y-2">
            {days.map((d) => (
              <div key={d} className="flex items-center gap-2">
                <span className="text-xs text-paper-dim w-20">{d}</span>
                <div className="flex-1 h-2.5 bg-line rounded-full overflow-hidden">
                  <div className="h-full bg-gold" style={{ width: `${((heatmap?.byDay[d] || 0) / maxDayVal) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
          {heatmap && <p className="text-xs text-paper-dim mt-3">Highest: <span className="text-gold">{heatmap.highestSpendingDay}</span></p>}
        </Card>

        <Card>
          <p className="text-xs uppercase tracking-wider text-paper-dim mb-3">Time of Day</p>
          <div className="space-y-3">
            {Object.entries(timeOfDay).map(([label, val]) => (
              <div key={label} className="flex justify-between text-sm ledger-rule pb-2">
                <span className="text-paper-dim">{label}</span>
                <span className="font-mono-num">{formatMoney(val)}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <p className="text-xs uppercase tracking-wider text-paper-dim mb-3">Payment Methods</p>
          <div className="space-y-3">
            {payments.map((p) => (
              <div key={p.method} className="flex justify-between text-sm ledger-rule pb-2">
                <span className="text-paper-dim">{p.method}</span>
                <span className="font-mono-num">{formatMoney(p.amount)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <p className="text-xs uppercase tracking-wider text-paper-dim mb-3">Top Merchants</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6">
          {merchants.map((m) => (
            <div key={m.merchant} className="flex justify-between text-sm ledger-rule py-2">
              <span>{m.merchant}</span>
              <span className="font-mono-num text-gold">{formatMoney(m.amount)}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
