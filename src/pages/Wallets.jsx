import { useMemo, useState } from 'react';
import {
  Banknote,
  ChevronLeft,
  ChevronRight,
  Info,
  Plus,
  ArrowLeftRight,
  Trash2,
  Wallet as WalletIcon,
  X,
  ArrowDownLeft,
  ArrowUpRight,
  Landmark,
  Smartphone,
} from 'lucide-react';
import BalanceSnapshotCard from '../components/BalanceSnapshotCard';
import FundSourceBadge from '../components/FundSourceBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import { useExpense } from '../context/ExpenseContext';

const TYPE_META = {
  BANK: { label: 'Bank Account', icon: Landmark, defaultColor: '#4f46e5' },
  WALLET: { label: 'Digital Wallet', icon: Smartphone, defaultColor: '#0ea5e9' },
  CASH: { label: 'Physical Cash', icon: Banknote, defaultColor: '#10b981' },
};

const DEPOSIT_KINDS = [
  'Allowance / Family',
  'Salary',
  'Freelance',
  'Gift / Bonus',
  'Loan Received',
  'Refund',
  'Cash Top-Up',
  'Other',
];

const WITHDRAW_KINDS = [
  'ATM / Cash Out',
  'Personal Use',
  'Family / Support',
  'Bill / Payment',
  'Emergency',
  'Shopping',
  'Other',
];

const NON_OTHER_PRESETS_LOWER = new Set(
  [...DEPOSIT_KINDS, ...WITHDRAW_KINDS]
    .filter((k) => k !== 'Other')
    .map((k) => k.toLowerCase())
);

const TYPE_FILTER_OPTIONS = [
  { value: 'ALL', label: 'All' },
  { value: 'DEPOSIT', label: 'Deposits' },
  { value: 'WITHDRAWAL', label: 'Withdrawals' },
  { value: 'TRANSFER', label: 'Transfers' },
];

const getLocalMonthKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

const getTxMonthKey = (tx) => {
  if (tx?.date) {
    const raw = String(tx.date);
    if (/^\d{4}-\d{2}/.test(raw)) {
      return raw.slice(0, 7);
    }
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      return getLocalMonthKey(parsed);
    }
  }
  if (tx?.createdAt) {
    const created = new Date(tx.createdAt);
    if (!Number.isNaN(created.getTime())) {
      return getLocalMonthKey(created);
    }
  }
  return '';
};

const formatMonthLabel = (monthKey) => {
  const [y, m] = String(monthKey).split('-').map(Number);
  if (!y || !m) return monthKey;
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
};

const shiftMonthKey = (monthKey, delta) => {
  const [y, m] = String(monthKey).split('-').map(Number);
  return getLocalMonthKey(new Date(y, m - 1 + delta, 1));
};

const formatDateReadable = (val) => {
  const ymd = val ? String(val).split('T')[0] : '';
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const formatTxTime = (tx) => {
  if (tx?.time) return tx.time;
  if (!tx?.createdAt) return 'Not recorded';
  const d = new Date(tx.createdAt);
  if (Number.isNaN(d.getTime())) return 'Not recorded';
  const h24 = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${h12}:${m} ${period}`;
};

export default function Wallets() {
  const {
    dataLoading,
    accounts,
    accountTransactions,
    cash,
    wallets,
    totalBalance,
    totalWalletBalance,
    accountTypes,
    accountColors,
    createAccount,
    depositToAccount,
    withdrawFromAccount,
    transferFunds,
    deleteAccount,
    formatCurrency,
  } = useExpense();

  const cashAccounts = accounts.filter((acc) => acc.type === 'CASH');
  const primaryCashAccount = cashAccounts[0] || null;
  const extraCashAccounts = cashAccounts.slice(1);
  const walletCards = [...wallets, ...extraCashAccounts];

  const [showAddAccount, setShowAddAccount] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState(accountTypes[0].value);
  const [balance, setBalance] = useState('');
  const [color, setColor] = useState(accountColors[0].value);
  const [addError, setAddError] = useState('');

  const [txModal, setTxModal] = useState(null);
  const [txAmount, setTxAmount] = useState('');
  const [txKindPreset, setTxKindPreset] = useState('');
  const [txCustomKind, setTxCustomKind] = useState('');
  const [txNote, setTxNote] = useState('');
  const [txError, setTxError] = useState('');

  const currentMonthKey = getLocalMonthKey();
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);
  const [allMonths, setAllMonths] = useState(false);
  const [txTypeFilter, setTxTypeFilter] = useState('ALL');
  const [kindFilter, setKindFilter] = useState('ALL');

  const [showTransfer, setShowTransfer] = useState(false);
  const [fromAccountId, setFromAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferError, setTransferError] = useState('');

  const submitting = false;
  const deletingId = null;
  const [pageError, setPageError] = useState('');
  const [selectedTransaction, setSelectedTransaction] = useState(null);

  const monthAndTypeScoped = useMemo(() => {
    return (accountTransactions || []).filter((tx) => {
      if (!allMonths && getTxMonthKey(tx) !== selectedMonth) {
        return false;
      }
      if (
        txTypeFilter !== 'ALL' &&
        String(tx.type || '').toUpperCase() !== txTypeFilter
      ) {
        return false;
      }
      return true;
    });
  }, [accountTransactions, allMonths, selectedMonth, txTypeFilter]);

  const kindChips = useMemo(() => {
    if (txTypeFilter === 'TRANSFER') return [];

    const customKinds = [];
    const seenCustom = new Set();
    let hasUnspecified = false;

    for (const tx of monthAndTypeScoped) {
      const k = typeof tx.kind === 'string' ? tx.kind.trim() : '';
      if (!k) {
        hasUnspecified = true;
        continue;
      }
      const lower = k.toLowerCase();
      if (lower !== 'other' && !NON_OTHER_PRESETS_LOWER.has(lower) && !seenCustom.has(lower)) {
        seenCustom.add(lower);
        customKinds.push({
          value: k,
          label: k,
          tone:
            String(tx.type || '').toUpperCase() === 'DEPOSIT'
              ? 'deposit'
              : String(tx.type || '').toUpperCase() === 'WITHDRAWAL'
                ? 'withdraw'
                : 'neutral',
        });
      }
    }

    const chips = [{ value: 'ALL', label: 'All Kinds', tone: 'neutral' }];
    if (txTypeFilter === 'DEPOSIT') {
      DEPOSIT_KINDS.filter((k) => k !== 'Other').forEach((k) =>
        chips.push({ value: k, label: k, tone: 'deposit' })
      );
      customKinds.forEach((c) => chips.push(c));
      chips.push({ value: 'Other', label: 'Other', tone: 'deposit' });
    } else if (txTypeFilter === 'WITHDRAWAL') {
      WITHDRAW_KINDS.filter((k) => k !== 'Other').forEach((k) =>
        chips.push({ value: k, label: k, tone: 'withdraw' })
      );
      customKinds.forEach((c) => chips.push(c));
      chips.push({ value: 'Other', label: 'Other', tone: 'withdraw' });
    } else {
      DEPOSIT_KINDS.filter((k) => k !== 'Other').forEach((k) =>
        chips.push({ value: k, label: k, tone: 'deposit' })
      );
      WITHDRAW_KINDS.filter((k) => k !== 'Other').forEach((k) =>
        chips.push({ value: k, label: k, tone: 'withdraw' })
      );
      customKinds.forEach((c) => chips.push(c));
      chips.push({ value: 'Other', label: 'Other', tone: 'neutral' });
    }

    if (hasUnspecified) {
      chips.push({ value: 'UNSPECIFIED', label: 'Unspecified', tone: 'neutral' });
    }

    return chips;
  }, [monthAndTypeScoped, txTypeFilter]);

  const handleTypeFilterChange = (nextType) => {
    setTxTypeFilter(nextType);
    if (nextType === 'TRANSFER') {
      setKindFilter('ALL');
      return;
    }
    if (kindFilter === 'ALL' || kindFilter === 'UNSPECIFIED' || kindFilter === 'Other') {
      return;
    }
    const lower = kindFilter.trim().toLowerCase();
    const validForDeposit = DEPOSIT_KINDS.some((k) => k.toLowerCase() === lower);
    const validForWithdraw = WITHDRAW_KINDS.some((k) => k.toLowerCase() === lower);
    const hasCustomInNext = (accountTransactions || []).some((tx) => {
      if (!allMonths && getTxMonthKey(tx) !== selectedMonth) return false;
      if (nextType !== 'ALL' && String(tx.type || '').toUpperCase() !== nextType) return false;
      return (tx.kind || '').trim().toLowerCase() === lower;
    });
    if (
      (nextType === 'DEPOSIT' && !validForDeposit && !hasCustomInNext) ||
      (nextType === 'WITHDRAWAL' && !validForWithdraw && !hasCustomInNext)
    ) {
      setKindFilter('ALL');
    }
  };

  const filteredTransactions = useMemo(() => {
    if (kindFilter === 'ALL') return monthAndTypeScoped;
    return monthAndTypeScoped.filter((tx) => {
      const k = typeof tx.kind === 'string' ? tx.kind.trim() : '';
      if (kindFilter === 'UNSPECIFIED') {
        return !k;
      }
      if (kindFilter === 'Other') {
        const lower = k.toLowerCase();
        return lower === 'other' || (k !== '' && !NON_OTHER_PRESETS_LOWER.has(lower));
      }
      return k.toLowerCase() === kindFilter.trim().toLowerCase();
    });
  }, [monthAndTypeScoped, kindFilter]);

  const filteredSummary = useMemo(() => {
    let inTotal = 0;
    let outTotal = 0;
    let transferCount = 0;
    for (const tx of filteredTransactions) {
      const t = String(tx.type || '').toUpperCase();
      if (t === 'DEPOSIT') inTotal += Number(tx.amount || 0);
      else if (t === 'WITHDRAWAL') outTotal += Number(tx.amount || 0);
      else if (t === 'TRANSFER') transferCount += 1;
    }
    return {
      count: filteredTransactions.length,
      inTotal,
      outTotal,
      transferCount,
    };
  }, [filteredTransactions]);

  const handleCreateAccount = (e) => {
    e.preventDefault();
    setAddError('');
    if (!name.trim()) {
      setAddError('Account name is required.');
      return;
    }
    const numBal = Number(balance || 0);
    if (Number.isNaN(numBal) || numBal < 0) {
      setAddError('Starting balance cannot be negative.');
      return;
    }

    const payload = {
      name: name.trim(),
      type,
      balance: numBal,
      color,
    };
    setName('');
    setBalance('');
    setType(accountTypes[0].value);
    setColor(accountColors[0].value);
    setShowAddAccount(false);
    void createAccount(payload);
  };

  const openTxModal = (mode, account) => {
    setTxError('');
    setTxAmount('');
    setTxKindPreset('');
    setTxCustomKind('');
    setTxNote('');
    setTxModal({ mode, account });
  };

  const handleAccountTx = (e) => {
    e.preventDefault();
    if (!txModal) return;
    setTxError('');
    const val = Number(txAmount);
    if (!val || val <= 0) {
      setTxError('Please enter a valid amount.');
      return;
    }
    if (
      txModal.mode === 'withdraw' &&
      Number(txModal.account?.balance || 0) < val
    ) {
      setTxError('Insufficient funds in this account.');
      return;
    }

    const resolvedKind =
      txKindPreset === 'Other' ? txCustomKind.trim() : txKindPreset;
    const payload = {
      amount: val,
      kind: resolvedKind,
      note: txNote.trim(),
      fundSource: 'allowance',
    };
    const targetId = txModal.account._id;
    const isDepositMode = txModal.mode === 'deposit';

    setTxAmount('');
    setTxKindPreset('');
    setTxCustomKind('');
    setTxNote('');
    setTxModal(null);
    if (isDepositMode) {
      void depositToAccount(targetId, payload);
    } else {
      void withdrawFromAccount(targetId, payload);
    }
  };

  const openTransferModal = () => {
    setTransferError('');
    setTransferAmount('');
    setFromAccountId(accounts[0]?._id || '');
    setToAccountId(accounts[1]?._id || accounts[0]?._id || '');
    setShowTransfer(true);
  };

  const handleTransfer = (e) => {
    e.preventDefault();
    setTransferError('');
    const val = Number(transferAmount);
    if (!fromAccountId || !toAccountId) {
      setTransferError('Please select both source and destination accounts.');
      return;
    }
    if (fromAccountId === toAccountId) {
      setTransferError('Source and destination accounts must be different.');
      return;
    }
    if (!val || val <= 0) {
      setTransferError('Please enter a valid transfer amount.');
      return;
    }
    const sourceAcc = accounts.find(
      (a) => String(a._id) === String(fromAccountId)
    );
    if (sourceAcc && Number(sourceAcc.balance || 0) < val) {
      setTransferError('Insufficient funds in source account.');
      return;
    }

    setShowTransfer(false);
    void transferFunds({
      fromAccountId,
      toAccountId,
      amount: val,
    });
  };

  const handleDelete = (id) => {
    setPageError('');
    void deleteAccount(id);
  };

  if (dataLoading && accounts.length === 0) {
    return (
      <LoadingSpinner
        label="Loading cash & wallets..."
        sublabel="Syncing your bank and wallet balances"
      />
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Cash & Wallets
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            Net Balance:{' '}
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {formatCurrency(totalBalance)}
            </span>{' '}
            <span className="hidden sm:inline">
              (Cash {formatCurrency(cash)} + Banks & Wallets{' '}
              {formatCurrency(totalWalletBalance)})
            </span>
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2.5">
          <button
            type="button"
            onClick={openTransferModal}
            disabled={accounts.length < 2}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4" />
            <span>Transfer</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAddError('');
              setShowAddAccount(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Wallet</span>
          </button>
        </div>
      </div>

      {pageError && (
        <div className="px-4 py-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-300 text-sm">
          {pageError}
        </div>
      )}

      {/* Featured Cash in Hand Card */}
      {primaryCashAccount && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200 dark:border-emerald-800/50 p-4 sm:p-6 shadow-xs transition-colors duration-200">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-start gap-3.5 sm:gap-4">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Banknote className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Cash in Hand
                </span>
                <p className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                  {formatCurrency(primaryCashAccount.balance)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {primaryCashAccount.name} &middot; Automatically deducted on cash expenses.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
              <button
                type="button"
                onClick={() => openTxModal('deposit', primaryCashAccount)}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                <ArrowDownLeft className="w-4 h-4" />
                <span>Add Cash</span>
              </button>

              <button
                type="button"
                onClick={() => openTxModal('withdraw', primaryCashAccount)}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-950 text-rose-700 dark:text-rose-300 text-sm font-medium transition-colors cursor-pointer"
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>Withdraw</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Banks & Digital Wallets Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Banks & Wallets ({walletCards.length})
          </h2>
        </div>

        {walletCards.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center">
            <WalletIcon className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No bank or digital wallets yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Add UBL Bank, Meezan, EasyPaisa, or JazzCash to track balances.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {walletCards.map((account) => {
              const meta = TYPE_META[account.type] || TYPE_META.WALLET;
              const Icon = meta.icon;
              const accentColor = account.color || meta.defaultColor;

              return (
                <div
                  key={account._id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs flex flex-col justify-between transition-colors duration-200"
                >
                  <div className="h-1.5 w-full" style={{ backgroundColor: accentColor }} />

                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white shadow-xs"
                            style={{ backgroundColor: accentColor }}
                          >
                            <Icon className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                                {account.name}
                              </h3>
                              {account.isPendingSync && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 shrink-0">
                                  Syncing...
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              {meta.label}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDelete(account._id)}
                          disabled={deletingId === account._id || Boolean(account.isPendingSync)}
                          title="Delete account"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-40 cursor-pointer shrink-0"
                        >
                          {deletingId === account._id ? (
                            <LoadingSpinner variant="inline" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>

                      <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-4">
                        {formatCurrency(account.balance)}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => openTxModal('deposit', account)}
                        disabled={Boolean(account.isPendingSync)}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-950 text-emerald-700 dark:text-emerald-400 disabled:opacity-40 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <ArrowDownLeft className="w-3.5 h-3.5" />
                        <span>Deposit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openTxModal('withdraw', account)}
                        disabled={Boolean(account.isPendingSync)}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950 text-rose-700 dark:text-rose-400 disabled:opacity-40 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        <span>Withdraw</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Wallet Activity */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs transition-colors duration-200 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Recent Wallet Activity
          </h2>

          {/* Month Switcher + All Months */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-1">
              <button
                type="button"
                onClick={() => {
                  setAllMonths(false);
                  setSelectedMonth((prev) => shiftMonthKey(prev, -1));
                }}
                aria-label="Previous month"
                className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                {allMonths ? 'All Months' : formatMonthLabel(selectedMonth)}
              </span>
              <button
                type="button"
                disabled={allMonths || selectedMonth >= currentMonthKey}
                onClick={() => {
                  setAllMonths(false);
                  setSelectedMonth((prev) => {
                    const next = shiftMonthKey(prev, 1);
                    return next > currentMonthKey ? currentMonthKey : next;
                  });
                }}
                aria-label="Next month"
                className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setAllMonths((prev) => !prev)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                allMonths
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              All Months
            </button>
          </div>
        </div>

        {/* Type Filter Chips & Compact Summary */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {TYPE_FILTER_OPTIONS.map((opt) => {
              const active = txTypeFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleTypeFilterChange(opt.value)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
            <span className="text-slate-500 dark:text-slate-400">
              {filteredSummary.count}{' '}
              {filteredSummary.count === 1 ? 'entry' : 'entries'}
            </span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              +{formatCurrency(filteredSummary.inTotal)}
            </span>
            <span className="font-semibold text-rose-600 dark:text-rose-400">
              -{formatCurrency(filteredSummary.outTotal)}
            </span>
            {filteredSummary.transferCount > 0 && (
              <span className="text-indigo-600 dark:text-indigo-400 font-medium">
                {filteredSummary.transferCount}{' '}
                {filteredSummary.transferCount === 1 ? 'transfer' : 'transfers'}
              </span>
            )}
          </div>
        </div>

        {/* Kind / Tag Filter Row */}
        {txTypeFilter !== 'TRANSFER' && kindChips.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {kindChips.map((chip) => {
              const active =
                kindFilter.toLowerCase() === chip.value.toLowerCase();
              const activeClass =
                chip.tone === 'deposit'
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : chip.tone === 'withdraw'
                    ? 'bg-rose-600 border-rose-600 text-white'
                    : 'bg-indigo-600 border-indigo-600 text-white';
              return (
                <button
                  key={chip.value}
                  type="button"
                  onClick={() =>
                    setKindFilter((prev) =>
                      prev.toLowerCase() === chip.value.toLowerCase() &&
                      chip.value !== 'ALL'
                        ? 'ALL'
                        : chip.value
                    )
                  }
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? activeClass
                      : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        )}

        {filteredTransactions.length === 0 ? (
          <div className="py-8 text-center space-y-2.5">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {kindFilter !== 'ALL'
                ? `No "${
                    kindFilter === 'UNSPECIFIED' ? 'Unspecified' : kindFilter
                  }" transactions${
                    allMonths ? '' : ` in ${formatMonthLabel(selectedMonth)}`
                  }.`
                : allMonths
                  ? 'No matching wallet transactions found.'
                  : `No transactions in ${formatMonthLabel(selectedMonth)}.`}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {kindFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setKindFilter('ALL')}
                  className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-950 text-xs font-medium text-indigo-700 dark:text-indigo-300 transition-colors cursor-pointer"
                >
                  Clear Kind Filter
                </button>
              )}
              {!allMonths && (
                <button
                  type="button"
                  onClick={() => setAllMonths(true)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  View All Months
                </button>
              )}
              {txTypeFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => handleTypeFilterChange('ALL')}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  Clear Type Filter
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredTransactions.map((tx) => {
              const txType = String(tx.type || '').toUpperCase();
              const isDeposit = txType === 'DEPOSIT';
              const isTransfer = txType === 'TRANSFER';
              const fromName = tx.accountId?.name || 'Account';
              const toName = tx.toAccountId?.name || 'Account';
              const dateStr = formatDateReadable(tx.date);
              const kindText = typeof tx.kind === 'string' ? tx.kind.trim() : '';
              const noteText = typeof tx.note === 'string' ? tx.note.trim() : '';
              const defaultLabel = isDeposit
                ? 'Deposit'
                : isTransfer
                  ? 'Transfer'
                  : 'Withdrawal';
              const subtitleText = [
                noteText || (!kindText ? defaultLabel : ''),
                dateStr,
                tx.time || '',
              ]
                .filter(Boolean)
                .join(' · ');

              return (
                <div
                  key={tx._id}
                  onClick={() => setSelectedTransaction(tx)}
                  className="py-3 px-2 -mx-2 rounded-xl flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isDeposit
                          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400'
                          : isTransfer
                            ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400'
                            : 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400'
                      }`}
                    >
                      {isDeposit ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : isTransfer ? (
                        <ArrowLeftRight className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 min-w-0 flex-wrap">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {isTransfer ? `${fromName} → ${toName}` : fromName}
                        </p>
                        {kindText && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setKindFilter((prev) =>
                                prev.toLowerCase() === kindText.toLowerCase()
                                  ? 'ALL'
                                  : kindText
                              );
                            }}
                            title="Filter by this kind"
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium shrink-0 cursor-pointer transition-opacity hover:opacity-80 ${
                              isDeposit
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : isTransfer
                                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                                  : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                            }`}
                          >
                            {kindText}
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                        {subtitleText}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`text-sm font-semibold tabular-nums shrink-0 ${
                      isDeposit
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : isTransfer
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {isDeposit ? '+' : isTransfer ? '' : '-'}
                    {formatCurrency(tx.amount)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Account Modal */}
      {showAddAccount && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
            <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Add New Wallet
              </h3>
              <button
                type="button"
                onClick={() => setShowAddAccount(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {addError && (
              <div className="mb-3 px-3 py-2 rounded-xl bg-rose-50/70 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-300 text-xs">
                {addError}
              </div>
            )}

            <form onSubmit={handleCreateAccount} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Account Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., UBL Bank or EasyPaisa"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Type
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {accountTypes.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Starting Balance (PKR)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={balance}
                    onChange={(e) => setBalance(e.target.value)}
                    placeholder="0"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Accent Color
                </label>
                <div className="flex items-center gap-2.5">
                  {accountColors.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setColor(c.value)}
                      title={c.name}
                      className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                        color === c.value
                          ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-slate-100 dark:ring-offset-slate-900 scale-110'
                          : ''
                      }`}
                      style={{ backgroundColor: c.value }}
                    />
                  ))}
                </div>
              </div>

              <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddAccount(false)}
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
                  <span>{submitting ? 'Creating...' : 'Create Wallet'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Deposit / Withdraw Modal */}
      {txModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
            <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {txModal.mode === 'deposit' ? 'Deposit to' : 'Withdraw from'}{' '}
                {txModal.account.name}
              </h3>
              <button
                type="button"
                onClick={() => setTxModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {txError && (
              <div className="mb-3 px-3 py-2 rounded-xl bg-rose-50/70 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-300 text-xs">
                {txError}
              </div>
            )}

            <form onSubmit={handleAccountTx} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Amount (PKR)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                  placeholder="0"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {txModal.mode === 'deposit'
                    ? 'Deposit Type (optional)'
                    : 'Withdraw Type (optional)'}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(txModal.mode === 'deposit'
                    ? DEPOSIT_KINDS
                    : WITHDRAW_KINDS
                  ).map((preset) => {
                    const active = txKindPreset === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          setTxKindPreset((prev) => (prev === preset ? '' : preset))
                        }
                        className={`px-2.5 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? txModal.mode === 'deposit'
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'bg-rose-600 border-rose-600 text-white'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                        }`}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
                {txKindPreset === 'Other' && (
                  <input
                    type="text"
                    value={txCustomKind}
                    onChange={(e) => setTxCustomKind(e.target.value)}
                    placeholder={
                      txModal.mode === 'deposit'
                        ? 'e.g., Bike sale, Side gig'
                        : 'e.g., Hostel fee, Given to brother'
                    }
                    className="mt-2 w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Note (optional)
                </label>
                <input
                  type="text"
                  value={txNote}
                  onChange={(e) => setTxNote(e.target.value)}
                  placeholder={
                    txModal.mode === 'deposit'
                      ? 'e.g., Extra money from papa, client payment'
                      : 'e.g., ATM withdrawal, given to home'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {txModal.mode === 'withdraw' && (
                <div className="flex items-start gap-2 rounded-xl bg-amber-50/80 dark:bg-amber-950/35 border border-amber-200/80 dark:border-amber-800/50 px-3 py-2.5 text-xs text-amber-800 dark:text-amber-300">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Withdrawing reduces Current Month Money (not counted as You Spent).
                  </span>
                </div>
              )}

              <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTxModal(null)}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white disabled:opacity-60 cursor-pointer ${
                    txModal.mode === 'deposit'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {submitting && <LoadingSpinner variant="inline" />}
                  <span>
                    {submitting
                      ? 'Processing...'
                      : txModal.mode === 'deposit'
                        ? 'Confirm Deposit'
                        : 'Confirm Withdrawal'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transfer Modal */}
      {showTransfer && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
            <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Transfer Funds
              </h3>
              <button
                type="button"
                onClick={() => setShowTransfer(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {transferError && (
              <div className="mb-3 px-3 py-2 rounded-xl bg-rose-50/70 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-300 text-xs">
                {transferError}
              </div>
            )}

            <form onSubmit={handleTransfer} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  From
                </label>
                <select
                  value={fromAccountId}
                  onChange={(e) => setFromAccountId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {accounts.map((acc) => (
                    <option key={acc._id} value={acc._id}>
                      {acc.name} ({formatCurrency(acc.balance)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  To
                </label>
                <select
                  value={toAccountId}
                  onChange={(e) => setToAccountId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {accounts.map((acc) => (
                    <option key={acc._id} value={acc._id}>
                      {acc.name} ({formatCurrency(acc.balance)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Amount (PKR)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                  placeholder="0"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowTransfer(false)}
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
                  <span>{submitting ? 'Transferring...' : 'Transfer Now'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Transaction Details Modal */}
      {selectedTransaction && (() => {
        const isDeposit = selectedTransaction.type === 'DEPOSIT';
        const isTransfer = selectedTransaction.type === 'TRANSFER';
        const fromName = selectedTransaction.accountId?.name || 'Account';
        const fromType = selectedTransaction.accountId?.type || '';
        const toName = selectedTransaction.toAccountId?.name || 'Account';

        return (
          <div
            onClick={() => setSelectedTransaction(null)}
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
                    Transaction Details
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isTransfer
                      ? 'Internal Transfer'
                      : isDeposit
                        ? 'Wallet Deposit'
                        : 'Wallet Withdrawal'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTransaction(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div
                className={`rounded-2xl border p-4 text-center ${
                  isDeposit
                    ? 'bg-emerald-50/80 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/60'
                    : isTransfer
                      ? 'bg-indigo-50/80 dark:bg-indigo-950/35 border-indigo-200 dark:border-indigo-800/60'
                      : 'bg-rose-50/80 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/60'
                }`}
              >
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-1.5 ${
                    isDeposit
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
                      : isTransfer
                        ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300'
                  }`}
                >
                  {isDeposit ? 'Deposit' : isTransfer ? 'Transfer' : 'Withdrawal'}
                </span>
                <p
                  className={`text-2xl font-bold tabular-nums ${
                    isDeposit
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : isTransfer
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {isDeposit ? '+' : isTransfer ? '' : '-'}
                  {formatCurrency(selectedTransaction.amount)}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5">
                <p className="text-[11px] font-semibold uppercase text-slate-400 dark:text-slate-500">
                  Description
                </p>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1 break-words">
                  {selectedTransaction.description?.trim() || 'No description provided'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400">
                    {isTransfer ? 'Route' : 'Account'}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {isTransfer
                      ? `${fromName} → ${toName}`
                      : fromType
                        ? `${fromName} (${fromType})`
                        : fromName}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400">Fund Source</span>
                  {isTransfer ? (
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                      Internal Transfer
                    </span>
                  ) : (
                    <FundSourceBadge fundSource={selectedTransaction.fundSource} />
                  )}
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400">Category</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {selectedTransaction.category || (isTransfer ? 'Transfer' : 'General')}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400">Date & Time</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatDateReadable(selectedTransaction.date)} &middot;{' '}
                    {formatTxTime(selectedTransaction)}
                  </span>
                </div>
              </div>

              {/* Balance Snapshot (Individual Wallets Before & After) */}
              <BalanceSnapshotCard
                item={selectedTransaction}
                formatCurrency={formatCurrency}
                accountName={isTransfer ? `${fromName} → ${toName}` : fromName}
                mode="transaction"
              />

              <button
                type="button"
                onClick={() => setSelectedTransaction(null)}
                className="w-full px-4 py-2.5 rounded-xl text-sm font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
