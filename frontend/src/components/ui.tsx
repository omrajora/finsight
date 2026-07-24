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

export function Spinner({ size = 18 }: { size?: number }) {
  return (
    <svg
      className="animate-spin text-gold"
      style={{ width: size, height: size }}
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.2" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function PageLoader({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-paper-dim">
      <Spinner size={28} />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="border border-rust/30 bg-rust/10 rounded-lg p-4 flex items-start justify-between gap-4">
      <div>
        <p className="text-sm text-rust font-medium">Something went wrong</p>
        <p className="text-sm text-paper-dim mt-0.5">{message}</p>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="shrink-0 text-xs px-3 py-1.5 rounded-md border border-rust/40 text-rust hover:bg-rust/10 transition-colors whitespace-nowrap"
        >
          Try again
        </button>
      )}
    </div>
  );
}
