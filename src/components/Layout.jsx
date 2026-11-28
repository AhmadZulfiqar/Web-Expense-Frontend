import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  Wallet,
  ReceiptText,
  HandCoins,
  ChartNoAxesCombined,
  LogOut,
  WalletCards,
} from 'lucide-react';
import { useExpense } from '../context/ExpenseContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutGrid, end: true },
  { to: '/wallets', label: 'Wallets', icon: Wallet },
  { to: '/expenses', label: 'Expenses', icon: ReceiptText },
  { to: '/loans', label: 'Loans', icon: HandCoins },
  { to: '/analytics', label: 'Analytics', icon: ChartNoAxesCombined },
];

export default function Layout({ children }) {
  const { user, totalBalance, cash, totalWalletBalance, logout, formatCurrency } =
    useExpense();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="flex items-center gap-2.5 px-6 h-16 border-b border-slate-100">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
            <WalletCards className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-slate-900 tracking-tight block leading-none">
              SpendWise
            </span>
            <span className="text-[11px] text-slate-400 font-medium">
              Expense Tracker
            </span>
          </div>
        </div>

        {/* Balance Summary Card */}
        <div className="p-4">
          <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 p-4 text-white shadow-sm">
            <p className="text-xs font-medium text-indigo-100">Net Balance</p>
            <p className="text-2xl font-bold tracking-tight mt-0.5 tabular-nums">
              {formatCurrency(totalBalance)}
            </p>
            <div className="mt-3 pt-2.5 border-t border-white/15 flex items-center justify-between text-xs text-indigo-100 tabular-nums">
              <span>Cash: {formatCurrency(cash)}</span>
              <span>Wallets: {formatCurrency(totalWalletBalance)}</span>
            </div>
          </div>
        </div>

        {/* Desktop Nav Links */}
        <nav className="flex-1 px-3 py-2 space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${isActive
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* User & Logout */}
        <div className="p-4 border-t border-slate-100">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-800 truncate">
                {user?.name || 'Guest User'}
              </p>
              <p className="text-xs text-slate-400 truncate">
                {user?.email || 'demo@expensetracker.app'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
            <WalletCards className="w-4 h-4" />
          </div>
          <span className="font-bold text-slate-900 tracking-tight">SpendWise</span>
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 truncate max-w-[165px] tabular-nums">
            {formatCurrency(totalBalance)}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 md:pl-64 pb-28 md:pb-8">
        <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8">
          {children ?? <Outlet />}
        </div>
      </main>

      {/* Mobile Floating Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 pointer-events-none"
      >
        {/* Mobile Floating Bottom Navigation */}
        <div className="md:hidden fixed inset-x-0 bottom-0 z-30 pointer-events-none bg-gradient-to-t from-slate-50 via-slate-50/90 to-transparent pt-6 pb-[max(0.75rem,env(safe-area-inset-bottom))] px-3.5">
          <nav
            aria-label="Mobile navigation"
            className="pointer-events-auto max-w-md mx-auto bg-white/95 backdrop-blur-xl border border-slate-200/80 rounded-3xl shadow-[0_8px_30px_rgb(15,23,42,0.12)] ring-1 ring-slate-900/5 px-2 py-1.5"
          >
            <div className="grid grid-cols-5 gap-1">
              {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `group relative flex flex-col items-center justify-center py-1.5 rounded-2xl transition-all duration-200 active:scale-95 ${isActive
                      ? 'text-indigo-600'
                      : 'text-slate-400 hover:text-slate-700'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {/* Active Icon Pill */}
                      <span
                        className={`flex items-center justify-center w-11 h-8 rounded-full transition-all duration-200 ${isActive
                          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                          : 'bg-transparent group-hover:bg-slate-100'
                          }`}
                      >
                        <Icon
                          className="w-[19px] h-[19px]"
                          strokeWidth={isActive ? 2.3 : 1.9}
                        />
                      </span>

                      {/* Label */}
                      <span
                        className={`mt-1 text-[11px] leading-none tracking-tight transition-colors ${isActive
                          ? 'font-bold text-indigo-700'
                          : 'font-medium text-slate-500'
                          }`}
                      >
                        {label}
                      </span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </nav>
        </div>
      </nav>
    </div>
  );
}
