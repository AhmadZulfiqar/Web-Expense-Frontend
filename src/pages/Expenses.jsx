import { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Trash2,
  SquarePen,
  ReceiptText,
  X,
  SlidersHorizontal,
  Download,
  ChevronLeft,
  ChevronRight,
  Calendar,
  RotateCcw,
} from 'lucide-react';
import BalanceSnapshotCard from '../components/BalanceSnapshotCard';
import CategoryIcon from '../components/CategoryIcon';
import FundSourceBadge from '../components/FundSourceBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import { useExpense } from '../context/ExpenseContext';

const formatDateShort = (val) => (val ? String(val).split('T')[0] : '');

const formatDateReadable = (val) => {
  const ymd = formatDateShort(val);
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const formatLocalTime12h = (d = new Date()) => {
  const hours24 = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 || 12;
  return `${hours12}:${minutes} ${period}`;
};

const formatLocalYMD = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;

export default function Expenses() {
  const {
    dataLoading,
    accounts,
    expenses,
    addExpense,
    updateExpense,
    deleteExpense,
    refreshExpenses,
    getSourceName,
    categories,
    formatCurrency,
  } = useExpense();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [accountFilter, setAccountFilter] = useState('ALL');
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [allTime, setAllTime] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedDate, setSelectedDate] = useState(null);
  const [detailExpense, setDetailExpense] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(categories[0]);
  const [accountId, setAccountId] = useState('');
  const [fundSource, setFundSource] = useState('allowance');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [formError, setFormError] = useState('');
  const submitting = false;
  const deletingId = null;

  const hasCustomDates = Boolean(startDate || endDate);

  const monthRange = useMemo(() => {
    const first = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), 1);
    const last = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 0);
    return {
      start: formatLocalYMD(first),
      end: formatLocalYMD(last),
      label: selectedMonth.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      }),
      shortRange: `${first.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })} – ${last.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })}`,
    };
  }, [selectedMonth]);

  const effectiveStartDate = selectedDate
    ? selectedDate
    : hasCustomDates
      ? startDate
      : allTime
        ? ''
        : monthRange.start;
  const effectiveEndDate = selectedDate
    ? selectedDate
    : hasCustomDates
      ? endDate
      : allTime
        ? ''
        : monthRange.end;

  const filterKey = `${effectiveStartDate}|${effectiveEndDate}|${accountFilter}|${categoryFilter}`;
  const [loadedKey, setLoadedKey] = useState(null);

  useEffect(() => {
    let active = true;
    refreshExpenses({
      startDate: effectiveStartDate,
      endDate: effectiveEndDate,
      accountId: accountFilter,
      category: categoryFilter,
    })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadedKey(filterKey);
      });
    return () => {
      active = false;
    };
  }, [
    effectiveStartDate,
    effectiveEndDate,
    accountFilter,
    categoryFilter,
    filterKey,
    refreshExpenses,
  ]);

  const shiftMonth = (delta) => {
    setStartDate('');
    setEndDate('');
    setAllTime(false);
    setSelectedDate(null);
    setSelectedMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1)
    );
  };

  const toggleAllTime = () => {
    setStartDate('');
    setEndDate('');
    setSelectedDate(null);
    setAllTime((prev) => !prev);
  };

  const hasActiveFilters =
    selectedDate !== null ||
    categoryFilter !== 'ALL' ||
    accountFilter !== 'ALL' ||
    search.trim() !== '' ||
    allTime === true ||
    hasCustomDates;

  const handleResetFilters = () => {
    setSelectedDate(null);
    setCategoryFilter('ALL');
    setAccountFilter('ALL');
    setSearch('');
    setAllTime(false);
    setStartDate('');
    setEndDate('');
  };

  const listLoading = dataLoading || loadedKey !== filterKey;

  const visibleExpenses = useMemo(() => {
    const query = search.trim().toLowerCase();
    return expenses
      .filter((exp) => {
        if (selectedDate && formatDateShort(exp.date) !== selectedDate) {
          return false;
        }
        if (!query) return true;
        return (
          (exp.description || '').toLowerCase().includes(query) ||
          (exp.category || '').toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        const dateA = formatDateShort(a.date);
        const dateB = formatDateShort(b.date);
        if (dateA !== dateB) return dateB.localeCompare(dateA);
        const createdA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const createdB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return createdB - createdA;
      });
  }, [expenses, search, selectedDate]);

  const filteredTotal = useMemo(
    () => visibleExpenses.reduce((sum, exp) => sum + Number(exp.amount || 0), 0),
    [visibleExpenses]
  );

  const openAddModal = () => {
    setEditingId(null);
    setDescription('');
    setAmount('');
    setCategory(categories[0]);
    setAccountId(accounts[0]?._id || '');
    setFundSource('allowance');
    setDate(new Date().toISOString().split('T')[0]);
    setFormError('');
    setShowModal(true);
  };

  const openEditModal = (exp) => {
    setEditingId(exp._id);
    setDescription(exp.description || '');
    setAmount(String(exp.amount));
    setCategory(exp.category || categories[0]);
    setAccountId(
      typeof exp.accountId === 'object' ? exp.accountId?._id : exp.accountId || ''
    );
    setFundSource(exp.fundSource || 'allowance');
    setDate(formatDateShort(exp.date));
    setFormError('');
    setShowModal(true);
  };

  const handleSaveExpense = (e) => {
    e.preventDefault();
    setFormError('');

    const chosenAccountId = accountId || accounts[0]?._id;
    if (!chosenAccountId) {
      setFormError('Please create an account first.');
      return;
    }
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      setFormError('Please enter a valid amount.');
      return;
    }

    const selectedAcc = accounts.find(
      (a) => String(a._id) === String(chosenAccountId)
    );
    if (selectedAcc) {
      const existingExp = editingId
        ? expenses.find((item) => String(item._id) === String(editingId))
        : null;
      const prevAccId =
        typeof existingExp?.accountId === 'object'
          ? existingExp.accountId?._id
          : existingExp?.accountId;
      const prevAmount = Number(existingExp?.amount || 0);
      const requiredDelta =
        existingExp && String(prevAccId) === String(chosenAccountId)
          ? numAmount - prevAmount
          : numAmount;
      if (requiredDelta > 0 && Number(selectedAcc.balance || 0) < requiredDelta) {
        setFormError('Insufficient balance in selected account.');
        return;
      }
    }

    const payload = {
      accountId: chosenAccountId,
      amount: numAmount,
      category,
      description,
      date,
      fundSource,
      ...(editingId ? {} : { time: formatLocalTime12h() }),
    };

    setShowModal(false);
    if (editingId) {
      void updateExpense(editingId, payload);
    } else {
      void addExpense(payload);
    }
  };

  const handleDeleteExpense = (id) => {
    void deleteExpense(id);
  };

  const handleExportCsv = () => {
    if (visibleExpenses.length === 0) return;
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['Date', 'Description', 'Category', 'Account', 'Amount (PKR)'],
      ...visibleExpenses.map((exp) => [
        formatDateShort(exp.date),
        exp.description || exp.category,
        exp.category,
        getSourceName(exp.accountId),
        exp.amount,
      ]),
    ];
    const csv = rows.map((row) => row.map(escapeCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `expenses-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Expenses
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Log, edit, and filter expenses synced with your accounts.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={visibleExpenses.length === 0}
            className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-medium shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 sm:p-4 space-y-3 transition-colors duration-200">
        {/* Month Navigator Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="w-full sm:w-auto flex items-center justify-between gap-3 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="shrink-0 p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-100 hover:shadow-xs transition-all cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2.5 sm:px-3 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 min-w-[130px] text-center whitespace-nowrap">
              {hasCustomDates
                ? 'Custom Range'
                : allTime
                  ? 'All Time'
                  : monthRange.label}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="shrink-0 p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-100 hover:shadow-xs transition-all cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2.5 w-full sm:w-auto">
            {!hasCustomDates && !allTime && (
              <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                {monthRange.shortRange}
              </span>
            )}
            <button
              type="button"
              onClick={toggleAllTime}
              className={`ml-auto sm:ml-0 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                allTime && !hasCustomDates
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              All Time
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-3">
          <div className="relative col-span-2 lg:col-span-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search description..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full min-w-0 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="ALL">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            className="w-full min-w-0 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="ALL">All Accounts</option>
            {accounts.map((acc) => (
              <option key={acc._id} value={acc._id}>
                {acc.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Start date"
            className="w-full min-w-0 px-2.5 sm:px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 dark:[color-scheme:dark] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />

          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="End date"
            className="w-full min-w-0 px-2.5 sm:px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 dark:[color-scheme:dark] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Pick Date + Reset Row */}
        <div className="flex items-center gap-2">
          <div
            className={`relative flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
              selectedDate
                ? 'bg-indigo-600 border-indigo-600 text-white'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            <Calendar className="w-4 h-4 shrink-0" />
            <span>
              {selectedDate ? formatDateReadable(selectedDate) : 'Pick Date'}
            </span>
            <input
              type="date"
              value={selectedDate || ''}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedDate(val || null);
                setStartDate('');
                setEndDate('');
                setAllTime(false);
              }}
              aria-label="Pick specific date"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer dark:[color-scheme:dark]"
            />
          </div>

          <button
            type="button"
            onClick={handleResetFilters}
            disabled={!hasActiveFilters}
            className={`inline-flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
              hasActiveFilters
                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60 cursor-pointer'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 opacity-50 cursor-not-allowed'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Showing {visibleExpenses.length} expenses
          </span>
          <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
            Filtered Total: {formatCurrency(filteredTotal)}
          </span>
        </div>
      </div>

      {/* Expense List */}
      {listLoading ? (
        <LoadingSpinner
          label="Loading expenses..."
          sublabel="Fetching transactions from server"
        />
      ) : visibleExpenses.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center">
          <ReceiptText className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {categoryFilter !== 'ALL'
              ? `No ${categoryFilter} expenses in this period`
              : !hasCustomDates &&
                  !allTime &&
                  !search.trim() &&
                  accountFilter === 'ALL'
                ? `No expenses logged for ${monthRange.label}`
                : 'No expenses found'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {categoryFilter !== 'ALL'
              ? 'Clear the category filter to view all categories.'
              : !hasCustomDates && !allTime
                ? 'Use the month switcher above or log a new expense.'
                : 'Try clearing your filters or log a new expense.'}
          </p>
          {categoryFilter !== 'ALL' && (
            <button
              type="button"
              onClick={() => setCategoryFilter('ALL')}
              className="mt-3 px-3.5 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-950 text-xs font-medium text-indigo-700 dark:text-indigo-300 transition-colors cursor-pointer"
            >
              Clear Category Filter
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs transition-colors duration-200">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-5">Description</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Account</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-right">Amount</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {visibleExpenses.map((exp) => (
                  <tr
                    key={exp._id}
                    onClick={() => setDetailExpense(exp)}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-5 font-medium text-slate-900 dark:text-slate-100">
                      <div className="flex items-center gap-3">
                        <CategoryIcon category={exp.category} size="sm" />
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="truncate">{exp.description || exp.category}</span>
                          <FundSourceBadge fundSource={exp.fundSource} />
                          {exp.isPendingSync && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 shrink-0">
                              Syncing...
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                        {exp.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                      {getSourceName(exp.accountId)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                      <span>{formatDateShort(exp.date)}</span>
                      {exp.time && (
                        <span className="block text-[11px] text-slate-400 dark:text-slate-500">
                          {exp.time}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                      -{formatCurrency(exp.amount)}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditModal(exp);
                          }}
                          disabled={deletingId === exp._id || Boolean(exp.isPendingSync)}
                          title="Edit expense"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 disabled:opacity-40 transition-colors cursor-pointer"
                        >
                          <SquarePen className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteExpense(exp._id);
                          }}
                          disabled={deletingId === exp._id || Boolean(exp.isPendingSync)}
                          title="Delete & refund balance"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-40 transition-colors cursor-pointer"
                        >
                          {deletingId === exp._id ? (
                            <LoadingSpinner variant="inline" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
            {visibleExpenses.map((exp) => (
              <div
                key={exp._id}
                onClick={() => setDetailExpense(exp)}
                className="p-4 flex items-start justify-between gap-3 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <CategoryIcon category={exp.category} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {exp.description || exp.category}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                        {exp.category}
                      </span>
                      <FundSourceBadge fundSource={exp.fundSource} />
                      {exp.isPendingSync && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
                          Syncing...
                        </span>
                      )}
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {getSourceName(exp.accountId)} &middot; {formatDateShort(exp.date)}
                        {exp.time ? ` · ${exp.time}` : ''}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-sm font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    -{formatCurrency(exp.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditModal(exp);
                    }}
                    disabled={deletingId === exp._id || Boolean(exp.isPendingSync)}
                    aria-label="Edit expense"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 disabled:opacity-40 cursor-pointer"
                  >
                    <SquarePen className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteExpense(exp._id);
                    }}
                    disabled={deletingId === exp._id || Boolean(exp.isPendingSync)}
                    aria-label="Delete expense"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-40 cursor-pointer"
                  >
                    {deletingId === exp._id ? (
                      <LoadingSpinner variant="inline" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add / Edit Expense Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
            <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {editingId ? 'Edit Expense' : 'New Expense'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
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

            <form onSubmit={handleSaveExpense} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g., Supermarket"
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
                    Account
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

              <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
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
                  <span>
                    {submitting
                      ? 'Saving...'
                      : editingId
                        ? 'Save Changes'
                        : 'Add Expense'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Expense Details Modal */}
      {detailExpense && (
        <div
          onClick={() => setDetailExpense(null)}
          className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4"
          >
            <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto sm:hidden" />
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Expense Details
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {detailExpense.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailExpense(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-rose-50/80 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/60 p-4 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Amount Spent
              </p>
              <p className="text-2xl font-bold text-rose-600 dark:text-rose-400 tabular-nums mt-1">
                -{formatCurrency(detailExpense.amount)}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5">
              <p className="text-[11px] font-semibold uppercase text-slate-400 dark:text-slate-500">
                Description
              </p>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1 break-words">
                {detailExpense.description || detailExpense.category}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-500 dark:text-slate-400">Category</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {detailExpense.category}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-500 dark:text-slate-400">Account</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {getSourceName(detailExpense.accountId)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-500 dark:text-slate-400">Fund Source</span>
                <FundSourceBadge fundSource={detailExpense.fundSource} />
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-500 dark:text-slate-400">Date</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {formatDateReadable(detailExpense.date)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-500 dark:text-slate-400">Time Added</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {detailExpense.time || 'Not recorded'}
                </span>
              </div>
              {(detailExpense.frequency || detailExpense.recurring) && (
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400">Frequency</span>
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                    {detailExpense.frequency || 'Recurring'}
                  </span>
                </div>
              )}
            </div>

            {/* Balance Snapshot (Individual Wallets Before & After) */}
            <BalanceSnapshotCard
              item={detailExpense}
              formatCurrency={formatCurrency}
              accountName={getSourceName(detailExpense.accountId)}
              mode="expense"
            />

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDetailExpense(null)}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailExpense;
                  setDetailExpense(null);
                  openEditModal(target);
                }}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
              >
                Edit Expense
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
