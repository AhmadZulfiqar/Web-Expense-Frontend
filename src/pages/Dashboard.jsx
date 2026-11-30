import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Banknote,
  TrendingDown,
  Plus,
  ArrowRight,
  Landmark,
  Smartphone,
  X,
  Vault,
  HandCoins,
  Shapes,
  SquarePen,
  ShieldCheck,
  CalendarClock,
} from 'lucide-react';
import CategoryIcon from '../components/CategoryIcon';
import FundSourceBadge from '../components/FundSourceBadge';
import FundSourceSelector from '../components/FundSourceSelector';
import LoadingSpinner from '../components/LoadingSpinner';
import { useExpense } from '../context/ExpenseContext';

const BAR_COLORS = ['bg-indigo-600', 'bg-emerald-500', 'bg-sky-500', 'bg-amber-500'];

const formatDateShort = (dateVal) => {
  if (!dateVal) return '';
  return String(dateVal).split('T')[0];
};

export default function Dashboard() {
  const {
    user,
    dataLoading,
    accounts,
    cash,
    expenses,
    loanSummary,
    totalBalance,
    totalWalletBalance,
    thisMonthSpent,
    totalSpent,
    categoryTotals,
    getSourceName,
    addExpense,
    budgetSummary,
    saveBudgetSetup,
    categories,
    formatCurrency,
  } = useExpense();

  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(categories[0]);
  const [accountId, setAccountId] = useState('');
  const [fundSource, setFundSource] = useState('allowance');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [showBudgetSetup, setShowBudgetSetup] = useState(false);
  const [prevSavingsInput, setPrevSavingsInput] = useState('0');
  const [openingAllowanceInput, setOpeningAllowanceInput] = useState('0');
  const [allowanceTargetInput, setAllowanceTargetInput] = useState('4000');
  const [setupError, setSetupError] = useState('');
  const [savingSetup, setSavingSetup] = useState(false);

  const recentExpenses = expenses.slice(0, 5);
  const topCategories = categoryTotals.slice(0, 4);

  const thisMonthTopCategory = useMemo(() => {
    const now = new Date();
    const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const map = {};
    for (const exp of expenses) {
      if (!String(exp.date || '').startsWith(prefix)) continue;
      const cat = exp.category || 'General';
      map[cat] = (map[cat] || 0) + Number(exp.amount || 0);
    }
    const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
    if (entries.length === 0) return null;
    return { name: entries[0][0], value: entries[0][1] };
  }, [expenses]);

  const openQuickAdd = () => {
    setFormError('');
    setAccountId(accounts[0]?._id || '');
    setFundSource('allowance');
    setShowQuickAdd(true);
  };

  const openBudgetSetup = () => {
    setSetupError('');
    setPrevSavingsInput(String(budgetSummary.previousSavings ?? 0));
    setOpeningAllowanceInput(
      String(budgetSummary.currentMonthOpeningAllowance ?? 0)
    );
    setAllowanceTargetInput(String(budgetSummary.monthlyAllowance ?? 4000));
    setShowBudgetSetup(true);
  };

  const handleSaveBudgetSetup = async (e) => {
    e.preventDefault();
    setSetupError('');
    setSavingSetup(true);
    const res = await saveBudgetSetup({
      previousSavings: prevSavingsInput || 0,
      currentMonthOpeningAllowance: openingAllowanceInput || 0,
      monthlyAllowance: allowanceTargetInput || 0,
    });
    setSavingSetup(false);
    if (!res.ok) {
      setSetupError(res.error);
      return;
    }
    setShowBudgetSetup(false);
  };

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    setFormError('');

    const selectedAccountId = accountId || accounts[0]?._id;
    if (!selectedAccountId) {
      setFormError('Please create an account first in Wallets.');
      return;
    }

    setSubmitting(true);
    const result = await addExpense({
      accountId: selectedAccountId,
      amount,
      category,
      description,
      date,
      fundSource,
    });
    setSubmitting(false);

    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setDescription('');
    setAmount('');
    setShowQuickAdd(false);
  };

  if (dataLoading && accounts.length === 0 && expenses.length === 0) {
    return (
      <LoadingSpinner
        label="Loading your dashboard..."
        sublabel="Fetching your accounts and recent expenses"
      />
    );
  }

  const cashSharePct =
    totalBalance > 0
      ? Math.min(100, Math.max(0, Math.round((cash / totalBalance) * 100)))
      : 0;

  const allowance = Number(budgetSummary.monthlyAllowance ?? 4000);
  const monthlyTotal = Number(budgetSummary.monthlyTotal || 0);
  const monthlySpent = Number(budgetSummary.monthlySpent || 0);
  const monthlyLeft = Number(budgetSummary.monthlyLeft || 0);
  const isOver = monthlyLeft < 0;
  const monthlyPct =
    monthlyTotal > 0
      ? Math.min(100, Math.round((monthlySpent / monthlyTotal) * 100))
      : isOver
        ? 100
        : 0;

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight truncate">
            {user?.name ? `Hello, ${user.name.split(' ')[0]}` : 'Dashboard'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Your cash, wallets & spending at a glance.
          </p>
        </div>

        <button
          type="button"
          onClick={openQuickAdd}
          className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-medium shadow-sm transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Quick Expense</span>
        </button>
      </div>

      {/* Top Financial Overview Hero Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Total Net Balance Hero Card */}
        <div className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 p-5 sm:p-6 text-white shadow-md shadow-indigo-600/15 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-100">
                Total Net Balance
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-[11px] font-medium text-white">
                <Vault className="w-3.5 h-3.5" />
                <span>{accounts.length} active accounts</span>
              </span>
            </div>

            <p className="text-3xl sm:text-4xl font-bold tracking-tight tabular-nums mt-3">
              {formatCurrency(totalBalance)}
            </p>
          </div>

          <div className="mt-5 bg-white/10 backdrop-blur-xs rounded-xl p-3.5 space-y-2.5">
            <div className="h-1.5 w-full rounded-full bg-white/20 overflow-hidden flex">
              <div
                className="h-full bg-emerald-300 transition-all"
                style={{ width: `${cashSharePct}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-indigo-100/90 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-300 shrink-0" />
                  <span>Physical Cash</span>
                </span>
                <p className="font-bold text-sm text-white tabular-nums mt-0.5">
                  {formatCurrency(cash)}
                </p>
              </div>
              <div className="text-right">
                <span className="text-indigo-100/90 inline-flex items-center justify-end gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-white/50 shrink-0" />
                  <span>Banks & Wallets</span>
                </span>
                <p className="font-bold text-sm text-white tabular-nums mt-0.5">
                  {formatCurrency(totalWalletBalance)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Your Money Breakdown Card */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4 transition-colors duration-200">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Your Money Breakdown
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Net balance split into spendable monthly budget & protected savings
              </p>
            </div>

            <button
              type="button"
              onClick={openBudgetSetup}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-950 text-xs font-semibold text-indigo-700 dark:text-indigo-400 transition-colors cursor-pointer shrink-0"
            >
              <SquarePen className="w-3.5 h-3.5" />
              <span>Allowance: {formatCurrency(allowance)}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Monthly Left */}
            <div
              className={`rounded-xl border p-4 transition-colors duration-200 ${
                isOver
                  ? 'border-rose-200 bg-rose-50/70 dark:bg-rose-950/35 dark:border-rose-800/50'
                  : 'border-indigo-100 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <CalendarClock
                    className={`w-4 h-4 ${
                      isOver ? 'text-rose-600 dark:text-rose-400' : 'text-indigo-600 dark:text-indigo-400'
                    }`}
                  />
                  <span>Monthly Left</span>
                </span>
                {isOver && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300">
                    Over Budget
                  </span>
                )}
              </div>
              <p
                className={`text-2xl font-bold tabular-nums mt-2 ${
                  isOver ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {formatCurrency(monthlyLeft)}
              </p>
              <div className="mt-2.5 h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-700 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    isOver ? 'bg-rose-500' : 'bg-indigo-600'
                  }`}
                  style={{ width: `${monthlyPct}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 tabular-nums">
                {monthlyTotal === 0
                  ? 'No allowance set or deposited yet'
                  : `${formatCurrency(monthlySpent)} spent of ${formatCurrency(monthlyTotal)}`}
              </p>
            </div>

            {/* Real Savings */}
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 dark:bg-emerald-950/35 dark:border-emerald-800/50 p-4 flex flex-col justify-between transition-colors duration-200">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Real Savings</span>
                </div>
                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-2">
                  {formatCurrency(budgetSummary.realSavings)}
                </p>
              </div>
              <p className="text-[11px] text-emerald-700/85 dark:text-emerald-400/80 mt-3">
                Protected savings (auto-rolls on 1st)
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Compact 3-Card Monthly Pulse Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          to="/expenses"
          className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs hover:border-indigo-200 dark:hover:border-indigo-800 hover:shadow-sm transition-all duration-200 flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Spent This Month
            </span>
            <p className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1.5 truncate">
              {formatCurrency(thisMonthSpent)}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              All-time: {formatCurrency(totalSpent)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <TrendingDown className="w-5 h-5" />
          </div>
        </Link>

        <Link
          to="/loans"
          className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs hover:border-indigo-200 dark:hover:border-indigo-800 hover:shadow-sm transition-all duration-200 flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Loans (Udhaar)
            </span>
            <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1.5 truncate">
              To Receive: {formatCurrency(loanSummary.totalToReceive)}
            </p>
            <p className="text-sm font-semibold text-rose-600 dark:text-rose-400 tabular-nums mt-0.5 truncate">
              To Pay: {formatCurrency(loanSummary.totalToPay)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <HandCoins className="w-5 h-5" />
          </div>
        </Link>

        <Link
          to="/analytics"
          className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs hover:border-indigo-200 dark:hover:border-indigo-800 hover:shadow-sm transition-all duration-200 flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Top Category
            </span>
            <p className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-1.5 truncate">
              {thisMonthTopCategory ? thisMonthTopCategory.name : 'None'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
              {thisMonthTopCategory
                ? formatCurrency(thisMonthTopCategory.value)
                : formatCurrency(0)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Shapes className="w-5 h-5" />
          </div>
        </Link>
      </div>

      {/* Accounts Row */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs transition-colors duration-200">
        <div className="flex items-center justify-between mb-3.5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Accounts
            </h2>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 sm:hidden">
              Swipe to view accounts
            </p>
          </div>
          <Link
            to="/wallets"
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 inline-flex items-center gap-1"
          >
            <span>Manage</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {accounts.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
            No accounts yet. Go to Wallets to add one.
          </p>
        ) : (
          <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible sm:pb-0">
            {accounts.map((account) => {
              const isCash = account.type === 'CASH';
              const accent = account.color || (isCash ? '#10b981' : '#4f46e5');
              return (
                <div
                  key={account._id}
                  className={`min-w-[175px] sm:min-w-0 snap-start rounded-xl border overflow-hidden shrink-0 transition-colors duration-200 ${
                    isCash
                      ? 'border-emerald-200 bg-emerald-50/70 dark:bg-emerald-950/35 dark:border-emerald-800/50'
                      : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/60'
                  }`}
                >
                  <div className="h-1 w-full" style={{ backgroundColor: accent }} />
                  <div className="p-3.5 sm:p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {account.name}
                      </span>
                      {isCash ? (
                        <Banknote className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : account.type === 'WALLET' ? (
                        <Smartphone className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                      ) : (
                        <Landmark className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                      )}
                    </div>
                    <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-2">
                      {formatCurrency(account.balance)}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {account.type}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Activity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs transition-colors duration-200">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Recent Expenses
            </h2>
            <Link
              to="/expenses"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 inline-flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentExpenses.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
              No expenses recorded yet. Tap &ldquo;Quick Expense&rdquo; to log one.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentExpenses.map((expense) => (
                <div
                  key={expense._id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CategoryIcon category={expense.category} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {expense.description || expense.category}
                        </p>
                        <FundSourceBadge fundSource={expense.fundSource} />
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                        {getSourceName(expense.accountId)} &middot;{' '}
                        {formatDateShort(expense.date)}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-sm font-semibold text-rose-600 dark:text-rose-400 tabular-nums block">
                      -{formatCurrency(expense.amount)}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 sm:hidden">
                      {expense.category}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs transition-colors duration-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Top Categories
            </h2>
            <Link
              to="/analytics"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 inline-flex items-center gap-1"
            >
              <span>Analytics</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {topCategories.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
              Add expenses to see category breakdowns.
            </p>
          ) : (
            <div className="space-y-4">
              {topCategories.map((cat, idx) => {
                const pct =
                  totalSpent > 0 ? Math.round((cat.value / totalSpent) * 100) : 0;
                const barColor = BAR_COLORS[idx % BAR_COLORS.length];
                return (
                  <div key={cat.name}>
                    <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                      <span className="font-medium text-slate-700 dark:text-slate-300 truncate">
                        {cat.name}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                        {formatCurrency(cat.value)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Budget & Savings Setup Modal */}
      {showBudgetSetup && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
            <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-3 sm:hidden" />

            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Budget & Savings Setup
              </h3>
              <button
                type="button"
                onClick={() => setShowBudgetSetup(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {setupError && (
              <div className="mb-3 px-3 py-2 rounded-xl bg-rose-50/70 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-300 text-xs">
                {setupError}
              </div>
            )}

            <form onSubmit={handleSaveBudgetSetup} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Previous Month Savings (PKR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={prevSavingsInput}
                  onChange={(e) => setPrevSavingsInput(e.target.value)}
                  placeholder="5000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Current Month Money (PKR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={openingAllowanceInput}
                  onChange={(e) => setOpeningAllowanceInput(e.target.value)}
                  placeholder="295"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Monthly Allowance Target (PKR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={allowanceTargetInput}
                  onChange={(e) => setAllowanceTargetInput(e.target.value)}
                  placeholder="4000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 rounded-xl px-3 py-2">
                On the 1st of every month, your remaining monthly money will automatically combine into Real Savings.
              </p>

              <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBudgetSetup(false)}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSetup}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white cursor-pointer"
                >
                  {savingSetup && <LoadingSpinner variant="inline" />}
                  <span>{savingSetup ? 'Saving...' : 'Save Setup'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Add Modal */}
      {showQuickAdd && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
            <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-3 sm:hidden" />

            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Add Quick Expense
              </h3>
              <button
                type="button"
                onClick={() => setShowQuickAdd(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-3 px-3 py-2 rounded-xl bg-rose-50/70 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-300 text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleQuickAdd} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g., Lunch"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Amount (PKR)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 dark:[color-scheme:dark] text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Pay From
                  </label>
                  <select
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {accounts.map((acc) => (
                      <option key={acc._id} value={acc._id}>
                        {acc.name} ({formatCurrency(acc.balance)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Fund Source
                </label>
                <FundSourceSelector
                  value={fundSource}
                  onChange={setFundSource}
                  monthlyAllowance={budgetSummary.monthlyAllowance}
                />
              </div>

              <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowQuickAdd(false)}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white cursor-pointer"
                >
                  {submitting && <LoadingSpinner variant="inline" />}
                  <span>{submitting ? 'Saving...' : 'Save Expense'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
