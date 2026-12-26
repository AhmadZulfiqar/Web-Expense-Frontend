import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  ChevronRight,
  LogOut,
  Mail,
  Moon,
  ReceiptText,
  ShieldCheck,
  Sun,
  Wallet,
} from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import { useExpense } from '../context/ExpenseContext';
import { useTheme } from '../context/ThemeContext';

export default function Profile() {
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const {
    user,
    accounts,
    expenses,
    loanSummary,
    budgetSummary,
    totalBalance,
    formatCurrency,
    logout,
  } = useExpense();

  const [loggingOut, setLoggingOut] = useState(false);

  const initial = (
    user?.name?.trim()?.[0] ||
    user?.email?.[0] ||
    'U'
  ).toUpperCase();

  const netBalance = Number(budgetSummary?.netBalance ?? totalBalance ?? 0);
  const monthlySpent = Number(budgetSummary?.monthlySpent || 0);
  const monthlyLeft = Number(budgetSummary?.monthlyLeft || 0);
  const realSavings = Number(budgetSummary?.realSavings || 0);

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
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          Profile
        </h1>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {isDark ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-indigo-600" />
          )}
        </button>
      </div>

      {/* Hero Identity Card */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 sm:p-7 flex flex-col items-center text-center shadow-xs transition-colors duration-200">
        <div className="p-1.5 rounded-full bg-indigo-500/15 dark:bg-indigo-400/20">
          <div className="relative w-[88px] h-[88px] rounded-full bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center text-white text-[34px] font-extrabold shadow-md shadow-indigo-600/25">
            {initial}
            <span className="absolute -bottom-1 px-2 py-0.5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 text-[9px] font-bold uppercase tracking-wider text-white">
              Active
            </span>
          </div>
        </div>

        <h2 className="text-[22px] font-bold text-slate-900 dark:text-slate-100 mt-4">
          {user?.name || 'SpendWise User'}
        </h2>

        <div className="inline-flex items-center gap-1.5 mt-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300">
          <Mail className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
          <span>{user?.email || 'Not provided'}</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 mt-3.5">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-900/60 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>SpendWise Member</span>
          </span>
          <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            {accounts.length} {accounts.length === 1 ? 'Wallet' : 'Wallets'}
          </span>
        </div>
      </div>

      {/* Your Financial Overview */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4 shadow-xs transition-colors duration-200">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          Your Financial Overview
        </h3>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-100 dark:border-indigo-900/60 p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
              Total Net Balance
            </p>
            <p className="text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
              {formatCurrency(netBalance)}
            </p>
          </div>

          <div className="rounded-xl bg-rose-50/70 dark:bg-rose-950/35 border border-rose-100 dark:border-rose-900/60 p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-300">
              Spent This Month
            </p>
            <p className="text-base font-bold text-rose-600 dark:text-rose-400 tabular-nums mt-1">
              {formatCurrency(monthlySpent)}
            </p>
          </div>

          <div className="rounded-xl bg-sky-50/70 dark:bg-sky-950/35 border border-sky-100 dark:border-sky-900/60 p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-300">
              Current Month Left
            </p>
            <p className="text-base font-bold text-indigo-700 dark:text-indigo-300 tabular-nums mt-1">
              {formatCurrency(Math.max(0, monthlyLeft))}
            </p>
          </div>

          <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-100 dark:border-emerald-900/60 p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              Previous Savings
            </p>
            <p className="text-base font-bold text-emerald-700 dark:text-emerald-300 tabular-nums mt-1">
              {formatCurrency(realSavings)}
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 divide-y divide-slate-200/70 dark:divide-slate-800 text-xs">
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <span className="text-slate-500 dark:text-slate-400">
              Total Expenses Logged
            </span>
            <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {expenses.length} {expenses.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <span className="text-slate-500 dark:text-slate-400">Active Wallets</span>
            <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {accounts.length} {accounts.length === 1 ? 'account' : 'accounts'}
            </span>
          </div>
          <div className="flex items-center justify-between px-3.5 py-2.5 gap-2">
            <span className="text-slate-500 dark:text-slate-400">Loans Summary</span>
            <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums text-right">
              Receive {formatCurrency(loanSummary?.totalToReceive || 0)} &middot; Pay{' '}
              {formatCurrency(loanSummary?.totalToPay || 0)}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Shortcuts & Appearance */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-xs transition-colors duration-200">
        <Link
          to="/wallets"
          className="flex items-center justify-between px-4 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
        >
          <span className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center">
              <Wallet className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            </span>
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Manage Wallets
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </Link>

        <Link
          to="/expenses"
          className="flex items-center justify-between px-4 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
        >
          <span className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center">
              <ReceiptText className="w-4 h-4 text-rose-500 dark:text-rose-400" />
            </span>
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Expense History
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </Link>

        <Link
          to="/analytics"
          className="flex items-center justify-between px-4 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
        >
          <span className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center">
              <BarChart3 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
            </span>
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Spending Analytics
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center">
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-600" />
              )}
            </span>
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Dark Mode
            </span>
          </span>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
              isDark
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-200 text-slate-700'
            }`}
          >
            {isDark ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>

      {/* Prominent Logout Button */}
      <button
        type="button"
        onClick={handleLogout}
        disabled={loggingOut}
        className="w-full rounded-2xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/60 border border-rose-200 dark:border-rose-800/60 py-3.5 px-4 flex items-center justify-center gap-2 text-sm font-bold text-rose-600 dark:text-rose-300 disabled:opacity-60 transition-colors cursor-pointer"
      >
        {loggingOut ? (
          <LoadingSpinner variant="inline" />
        ) : (
          <LogOut className="w-4 h-4" />
        )}
        <span>{loggingOut ? 'Logging Out...' : 'Log Out'}</span>
      </button>
    </div>
  );
}
