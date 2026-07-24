import { useEffect, useState, useCallback } from 'react';
import { api } from '../api/client';
import { Card, SectionTitle, StatCard, formatMoney, Badge, PageLoader, ErrorBanner } from '../components/ui';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Sparkles } from 'lucide-react';

interface DashboardData {
  currentBalance: number;
  monthlyIncome: number;
  monthlyExpense: number;
  savings: number;
  savingsRate: number;
  financialHealthScore: number;
  netWorth: number;
  upcomingBills: Array<{ id: string; name: string; amount: number; due_date: string }>;
  activeBudgets: Array<{ category: string; budget: number; spent: number; percentUsed: number }>;
  recentTransactions: Array<{ id: string; amount: number; category: string; merchant: string; type: string; occurred_at: string }>;
  weeklySpending: Array<{ date: string; amount: number }>;
  aiInsights: Array<{ type: string; message: string }>;
  expenseForecast: { nextMonth: number; confidence: number; trend: string };
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    api.get('/dashboard').then(setData).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (loading || !data) return <PageLoader label="Loading your dashboard…" />;

  const healthTier = data.financialHealthScore >= 70 ? 'good' : data.financialHealthScore >= 40 ? 'fair' : 'poor';
  const healthTextCls = { good: 'text-sage', fair: 'text-gold', poor: 'text-rust' }[healthTier];
  const healthBarCls = { good: 'bg-sage', fair: 'bg-gold', poor: 'bg-rust' }[healthTier];

  return (
    <div>
      <SectionTitle sub="Your complete financial picture, updated in real time.">Dashboard</SectionTitle>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Net Worth" value={formatMoney(data.netWorth)} accent={data.netWorth >= 0 ? 'sage' : 'rust'} />
        <StatCard label="Monthly Income" value={formatMoney(data.monthlyIncome)} accent="mist" />
        <StatCard label="Monthly Expense" value={formatMoney(data.monthlyExpense)} accent="rust" />
        <StatCard label="Savings Rate" value={`${data.savingsRate}%`} accent="sage" sub={formatMoney(data.savings) + ' saved'} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <Card className="sm:col-span-2">
          <p className="text-xs uppercase tracking-wider text-paper-dim mb-3">Weekly Spending</p>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={data.weeklySpending}>
              <defs>
                <linearGradient id="spend" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#d4a657" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#d4a657" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#263229" vertical={false} />
              <XAxis dataKey="date" tick={{ fill: '#b8c2b7', fontSize: 11 }} tickFormatter={(d) => d.slice(5)} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#b8c2b7', fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
              <Tooltip contentStyle={{ background: '#141d18', border: '1px solid #263229', borderRadius: 8, fontSize: 12 }} labelStyle={{ color: '#f4f1e8' }} />
              <Area type="monotone" dataKey="amount" stroke="#d4a657" fill="url(#spend)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <p className="text-xs uppercase tracking-wider text-paper-dim mb-3">Financial Health Score</p>
          <div className="flex items-end gap-2">
            <span className={`font-mono-num text-4xl ${healthTextCls}`}>{data.financialHealthScore}</span>
            <span className="text-paper-dim text-sm mb-1">/ 100</span>
          </div>
          <div className="w-full h-1.5 bg-line rounded-full mt-3 overflow-hidden">
            <div className={`h-full ${healthBarCls}`} style={{ width: `${data.financialHealthScore}%` }} />
          </div>
          <p className="text-xs text-paper-dim mt-4">Expense Forecast (next month)</p>
          <p className="font-mono-num text-lg text-gold mt-1">{formatMoney(data.expenseForecast.nextMonth)}</p>
          <p className="text-xs text-paper-dim">{data.expenseForecast.confidence}% confidence · {data.expenseForecast.trend}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card>
          <p className="text-xs uppercase tracking-wider text-paper-dim mb-3">Active Budgets</p>
          <div className="space-y-3">
            {data.activeBudgets.map((b) => (
              <div key={b.category}>
                <div className="flex justify-between text-sm mb-1">
                  <span>{b.category}</span>
                  <span className="font-mono-num text-paper-dim">{b.percentUsed}%</span>
                </div>
                <div className="w-full h-1.5 bg-line rounded-full overflow-hidden">
                  <div className={`h-full ${b.percentUsed > 100 ? 'bg-rust' : b.percentUsed > 85 ? 'bg-gold' : 'bg-sage'}`} style={{ width: `${Math.min(100, b.percentUsed)}%` }} />
                </div>
              </div>
            ))}
            {data.activeBudgets.length === 0 && <p className="text-sm text-paper-dim">No budgets set for this month.</p>}
          </div>
        </Card>

        <Card>
          <p className="text-xs uppercase tracking-wider text-paper-dim mb-3">Upcoming Bills</p>
          <div className="space-y-2">
            {data.upcomingBills.map((b) => (
              <div key={b.id} className="flex justify-between text-sm ledger-rule pb-2">
                <span>{b.name}</span>
                <span className="font-mono-num text-rust">{formatMoney(b.amount)}</span>
              </div>
            ))}
            {data.upcomingBills.length === 0 && <p className="text-sm text-paper-dim">Nothing due in the next 7 days.</p>}
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={14} className="text-gold" />
            <p className="text-xs uppercase tracking-wider text-paper-dim">AI Insights</p>
          </div>
          <div className="space-y-2">
            {data.aiInsights.slice(0, 4).map((ins, i) => (
              <div key={i} className="text-sm flex items-start gap-2">
                <Badge tone={ins.type === 'warning' ? 'warning' : ins.type === 'positive' ? 'positive' : 'default'}>{ins.type}</Badge>
                <span className="text-paper-dim">{ins.message}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <p className="text-xs uppercase tracking-wider text-paper-dim mb-3">Recent Transactions</p>
        <div>
          {data.recentTransactions.map((t) => (
            <div key={t.id} className="flex items-center justify-between py-2 ledger-rule">
              <div className="flex items-center gap-3">
                <span className="text-sm text-paper">{t.merchant || t.category}</span>
                <Badge>{t.category}</Badge>
              </div>
              <span className={`font-mono-num text-sm ${t.type === 'income' ? 'text-sage' : 'text-paper'}`}>
                {t.type === 'income' ? '+' : '-'}{formatMoney(t.amount)}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
