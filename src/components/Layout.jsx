import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  Wallet,
  ReceiptText,
  HandCoins,
  ChartNoAxesCombined,
  LogOut,
  WalletCards,
  Sun,
  Moon,
  AlertTriangle,
  X,
} from 'lucide-react';
import LoadingSpinner from './LoadingSpinner';
import { useExpense } from '../context/ExpenseContext';
import { useTheme } from '../context/ThemeContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutGrid, end: true },
  { to: '/wallets', label: 'Wallets', icon: Wallet },
  { to: '/expenses', label: 'Expenses', icon: ReceiptText },
  { to: '/loans', label: 'Loans', icon: HandCoins },
  { to: '/analytics', label: 'Analytics', icon: ChartNoAxesCombined },
];

export default function Layout({ children }) {
  const {
    user,
    totalBalance,
    cash,
    totalWalletBalance,
    logout,
    formatCurrency,
    isSyncing,
    syncError,
    clearSyncError,
  } = useExpense();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isDashboard = pathname === '/';
  const isProfile = pathname === '/profile';
  const [loggingOut, setLoggingOut] = useState(false);

  const userInitial = (
    user?.name?.trim()?.[0] ||
    user?.email?.[0] ||
    'U'
  ).toUpperCase();

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login');
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col md:flex-row transition-colors duration-200">
      {syncError && (
        <div
          role="alert"
          className="fixed top-4 right-4 z-50 max-w-sm rounded-xl bg-rose-600 text-white shadow-lg px-4 py-3 flex items-start gap-2.5 text-xs"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-bold">Sync Failed</p>
            <p className="text-rose-100 mt-0.5">{syncError}</p>
          </div>
          <button
            type="button"
            onClick={clearSyncError}
            aria-label="Dismiss error"
            className="p-0.5 rounded hover:bg-rose-500 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 z-30 transition-colors duration-200">
        <div className="flex items-center gap-2.5 px-6 h-16 border-b border-slate-100 dark:border-slate-800">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
            <WalletCards className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-slate-900 dark:text-slate-100 tracking-tight block leading-none">
              SpendWise
            </span>
            <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
              Expense Tracker
            </span>
          </div>
        </div>

        {/* Balance Summary Card (hidden on Dashboard to avoid duplicate hero) */}
        {!isDashboard && (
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
        )}

        {/* Desktop Nav Links */}
        <nav className={`flex-1 px-3 space-y-1 ${isDashboard ? 'pt-4 pb-2' : 'py-2'}`}>
          {isSyncing && (
            <div className="mx-1 mb-2 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                Syncing changes...
              </span>
            </div>
          )}
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`
              }
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Theme Toggle + User Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 text-xs font-semibold transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-600" />
              )}
              <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
            </span>
            <span className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {isDark ? 'ON' : 'OFF'}
            </span>
          </button>

          <div className="flex items-center justify-between gap-2">
            <Link
              to="/profile"
              className={`flex items-center gap-2.5 min-w-0 flex-1 rounded-xl p-1 -m-1 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800/70 ${
                isProfile ? 'bg-indigo-50/70 dark:bg-indigo-950/40' : ''
              }`}
            >
              <span className="w-9 h-9 rounded-full bg-indigo-600 dark:bg-indigo-500 text-white text-sm font-bold flex items-center justify-center shrink-0 ring-2 ring-indigo-600/20">
                {userInitial}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {user?.name || 'Guest User'}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 truncate">
                  {user?.email || 'demo@expensetracker.app'}
                </p>
              </div>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              title="Sign out"
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loggingOut ? (
                <LoadingSpinner variant="inline" />
              ) : (
                <LogOut className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200/80 dark:border-slate-800 px-4 h-14 flex items-center justify-between transition-colors duration-200">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
            <WalletCards className="w-4 h-4" />
          </div>
          <span className="font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            SpendWise
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 border truncate max-w-[140px] tabular-nums ${
              isSyncing
                ? 'border-indigo-300 dark:border-indigo-700'
                : 'border-transparent'
            }`}
          >
            {isSyncing && (
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-pulse shrink-0" />
            )}
            <span className="truncate">{formatCurrency(totalBalance)}</span>
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-600" />
            )}
          </button>
          <Link
            to="/profile"
            aria-label="Open profile"
            title="Profile"
            className={`w-9 h-9 rounded-full bg-indigo-600 dark:bg-indigo-500 text-white text-[15px] font-bold flex items-center justify-center shrink-0 transition-transform active:scale-95 ${
              isProfile
                ? 'ring-2 ring-indigo-400 ring-offset-2 ring-offset-white dark:ring-offset-slate-900'
                : 'ring-2 ring-indigo-600/25'
            }`}
          >
            {userInitial}
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 md:pl-64 pb-28 md:pb-8">
        <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8">
          {children ?? <Outlet />}
        </div>
      </main>

      {/* Mobile Floating Bottom Navigation */}
      <div className="md:hidden fixed inset-x-0 bottom-0 z-30 pointer-events-none bg-gradient-to-t from-slate-50 via-slate-50/90 dark:from-slate-950 dark:via-slate-950/90 to-transparent pt-6 pb-[max(0.75rem,env(safe-area-inset-bottom))] px-3.5">
        <nav
          aria-label="Mobile navigation"
          className="pointer-events-auto max-w-md mx-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-[0_8px_30px_rgb(15,23,42,0.12)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.45)] ring-1 ring-slate-900/5 dark:ring-white/5 px-2 py-1.5 transition-colors duration-200"
        >
          <div className="grid grid-cols-5 gap-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `group relative flex flex-col items-center justify-center py-1.5 rounded-2xl transition-all duration-200 active:scale-95 ${
                    isActive
                      ? 'text-indigo-600 dark:text-indigo-400'
                      : 'text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`flex items-center justify-center w-11 h-8 rounded-full transition-all duration-200 ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                          : 'bg-transparent group-hover:bg-slate-100 dark:group-hover:bg-slate-800'
                      }`}
                    >
                      <Icon
                        className="w-[18px] h-[18px]"
                        strokeWidth={isActive ? 2.2 : 1.85}
                      />
                    </span>
                    <span
                      className={`mt-1 text-[10px] leading-none tracking-tight truncate max-w-full ${
                        isActive
                          ? 'font-semibold text-indigo-600 dark:text-indigo-400'
                          : 'font-medium text-slate-500 dark:text-slate-400'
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
    </div>
  );
}
