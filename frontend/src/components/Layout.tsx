import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, Receipt, PiggyBank, BarChart3, Sparkles, Target,
  RefreshCw, CalendarClock, FileText, MessageCircle, Award, LogOut, Wallet, Settings as SettingsIcon,
} from 'lucide-react';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: Receipt },
  { to: '/budgets', label: 'Budgets', icon: PiggyBank },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/insights', label: 'AI Insights', icon: Sparkles },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/subscriptions', label: 'Subscriptions', icon: RefreshCw },
  { to: '/bills', label: 'Bills', icon: CalendarClock },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/chat', label: 'Ask FinSight', icon: MessageCircle },
  { to: '/badges', label: 'Badges', icon: Award },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen bg-ink text-paper">
      <aside className="w-60 shrink-0 border-r border-line flex flex-col">
        <div className="px-5 py-6 ledger-rule">
          <div className="flex items-center gap-2">
            <Wallet size={20} className="text-gold" />
            <span className="font-display text-xl tracking-tight">FinSight</span>
          </div>
          <p className="text-xs text-paper-dim mt-1">Track. Analyze. Predict. Save Smarter.</p>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                  isActive ? 'bg-panel text-gold' : 'text-paper-dim hover:bg-panel hover:text-paper'
                }`
              }
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="px-3 py-4 ledger-rule border-t">
          <div className="px-3 py-2 text-sm">
            <p className="text-paper">{user?.name}</p>
            <p className="text-xs text-paper-dim">{user?.email}</p>
          </div>
          <button
            onClick={() => { logout(); navigate('/login'); }}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-paper-dim hover:text-rust transition-colors"
          >
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto px-8 py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
