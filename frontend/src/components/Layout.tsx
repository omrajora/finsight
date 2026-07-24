import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, Receipt, PiggyBank, BarChart3, Sparkles, Target,
  RefreshCw, CalendarClock, FileText, MessageCircle, Award, LogOut, Wallet,
  Settings as SettingsIcon, Menu, X,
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
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-ink text-paper">
      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-30 flex items-center justify-between px-4 py-3 bg-ink border-b border-line">
        <div className="flex items-center gap-2">
          <Wallet size={18} className="text-gold" />
          <span className="font-display text-lg tracking-tight">FinSight</span>
        </div>
        <button onClick={() => setMobileOpen(true)} className="text-paper-dim p-1">
          <Menu size={22} />
        </button>
      </div>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-40 bg-black/60" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar: fixed drawer on mobile, static column on desktop */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-50 w-64 md:w-60 shrink-0 border-r border-line flex flex-col bg-ink
          transform transition-transform duration-200 md:transform-none
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
      >
        <div className="px-5 py-6 ledger-rule flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Wallet size={20} className="text-gold" />
              <span className="font-display text-xl tracking-tight">FinSight</span>
            </div>
            <p className="text-xs text-paper-dim mt-1">Track. Analyze. Predict. Save Smarter.</p>
          </div>
          <button onClick={() => setMobileOpen(false)} className="md:hidden text-paper-dim p-1">
            <X size={20} />
          </button>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setMobileOpen(false)}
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
            <p className="text-paper truncate">{user?.name}</p>
            <p className="text-xs text-paper-dim truncate">{user?.email}</p>
          </div>
          <button
            onClick={() => { logout(); navigate('/login'); }}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-paper-dim hover:text-rust transition-colors"
          >
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto pt-14 md:pt-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-8 py-6 md:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
