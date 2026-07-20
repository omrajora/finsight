import type { ReactNode } from 'react';

export function formatMoney(amount: number, currency = 'INR') {
  const symbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : currency;
  const sign = amount < 0 ? '-' : '';
  return `${sign}${symbol}${Math.abs(Math.round(amount)).toLocaleString('en-IN')}`;
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`bg-panel border border-line rounded-lg p-5 ${className}`}>
      {children}
    </div>
  );
}

export function SectionTitle({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div className="mb-5">
      <h1 className="font-display text-2xl text-paper">{children}</h1>
      {sub && <p className="text-sm text-paper-dim mt-1">{sub}</p>}
    </div>
  );
}

export function StatCard({
  label, value, accent = 'gold', sub,
}: { label: string; value: string; accent?: 'gold' | 'sage' | 'rust' | 'mist'; sub?: string }) {
  const accentColor = { gold: 'text-gold', sage: 'text-sage', rust: 'text-rust', mist: 'text-mist' }[accent];
  return (
    <Card>
      <p className="text-xs uppercase tracking-wider text-paper-dim mb-2">{label}</p>
      <p className={`font-mono-num text-2xl ${accentColor}`}>{value}</p>
      {sub && <p className="text-xs text-paper-dim mt-1">{sub}</p>}
    </Card>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="border border-dashed border-line rounded-lg p-10 text-center">
      <p className="text-paper-dim">{title}</p>
      {hint && <p className="text-xs text-paper-dim/70 mt-1">{hint}</p>}
    </div>
  );
}

export function Badge({ children, tone = 'default' }: { children: ReactNode; tone?: 'default' | 'warning' | 'positive' }) {
  const cls = {
    default: 'bg-line/50 text-paper-dim',
    warning: 'bg-rust/15 text-rust',
    positive: 'bg-sage/15 text-sage',
  }[tone];
  return <span className={`text-xs px-2 py-0.5 rounded-full ${cls}`}>{children}</span>;
}
