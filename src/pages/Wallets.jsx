import { useState } from 'react';
import {
  Banknote,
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
import FundSourceBadge from '../components/FundSourceBadge';
import FundSourceSelector from '../components/FundSourceSelector';
import LoadingSpinner from '../components/LoadingSpinner';
import { useExpense } from '../context/ExpenseContext';

const TYPE_META = {
  BANK: { label: 'Bank Account', icon: Landmark, defaultColor: '#4f46e5' },
  WALLET: { label: 'Digital Wallet', icon: Smartphone, defaultColor: '#0ea5e9' },
  CASH: { label: 'Physical Cash', icon: Banknote, defaultColor: '#10b981' },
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
    budgetSummary,
    formatCurrency,
  } = useExpense();

  const cashAccounts = accounts.filter((acc) => acc.type === 'CASH');
  const primaryCashAccount = cashAccounts[0] || null;
  const extraCashAccounts = cashAccounts.slice(1);
  const walletCards = [...wallets, ...extraCashAccounts];

  const [cashTopUp, setCashTopUp] = useState('');
  const [cashFundSource, setCashFundSource] = useState('allowance');
  const [cashBusy, setCashBusy] = useState(false);

  const [showAddAccount, setShowAddAccount] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState(accountTypes[0].value);
  const [balance, setBalance] = useState('');
  const [color, setColor] = useState(accountColors[0].value);
  const [addError, setAddError] = useState('');

  const [txModal, setTxModal] = useState(null);
  const [txAmount, setTxAmount] = useState('');
  const [txDescription, setTxDescription] = useState('');
  const [txFundSource, setTxFundSource] = useState('allowance');
  const [txError, setTxError] = useState('');

  const [showTransfer, setShowTransfer] = useState(false);
  const [fromAccountId, setFromAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferError, setTransferError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [pageError, setPageError] = useState('');
  const [selectedTransaction, setSelectedTransaction] = useState(null);

  const handleQuickAddCash = async (e) => {
    e.preventDefault();
    if (!primaryCashAccount) return;
    const val = Number(cashTopUp);
    if (!val || val <= 0) return;

    setPageError('');
    setCashBusy(true);
    const res = await depositToAccount(primaryCashAccount._id, {
      amount: val,
      description: 'Cash top-up',
      fundSource: cashFundSource,
    });
    setCashBusy(false);

    if (!res.ok) {
      setPageError(res.error);
      return;
    }
    setCashTopUp('');
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    setAddError('');
    if (!name.trim()) {
      setAddError('Account name is required.');
      return;
    }

    setSubmitting(true);
    const res = await createAccount({
      name,
      type,
      balance: balance || 0,
      color,
    });
    setSubmitting(false);

    if (!res.ok) {
      setAddError(res.error);
      return;
    }

    setName('');
    setBalance('');
    setType(accountTypes[0].value);
    setColor(accountColors[0].value);
    setShowAddAccount(false);
  };

  const openTxModal = (mode, account) => {
    setTxError('');
    setTxAmount('');
    setTxDescription('');
    setTxFundSource('allowance');
    setTxModal({ mode, account });
  };

  const handleAccountTx = async (e) => {
    e.preventDefault();
    if (!txModal) return;
    setTxError('');
    setSubmitting(true);

    const payload = {
      amount: txAmount,
      description: txDescription,
      fundSource: txFundSource,
    };
    const res =
      txModal.mode === 'deposit'
        ? await depositToAccount(txModal.account._id, payload)
        : await withdrawFromAccount(txModal.account._id, payload);

    setSubmitting(false);
    if (!res.ok) {
      setTxError(res.error);
      return;
    }
    setTxModal(null);
  };

  const openTransferModal = () => {
    setTransferError('');
    setTransferAmount('');
    setFromAccountId(accounts[0]?._id || '');
    setToAccountId(accounts[1]?._id || accounts[0]?._id || '');
    setShowTransfer(true);
  };

  const handleTransfer = async (e) => {
    e.preventDefault();
    setTransferError('');
    setSubmitting(true);

    const res = await transferFunds({
      fromAccountId,
      toAccountId,
      amount: transferAmount,
    });

    setSubmitting(false);
    if (!res.ok) {
      setTransferError(res.error);
      return;
    }
    setShowTransfer(false);
  };

  const handleDelete = async (id) => {
    setPageError('');
    setDeletingId(id);
    const res = await deleteAccount(id);
    setDeletingId(null);
    if (!res.ok) setPageError(res.error);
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

            <div className="flex flex-col gap-2.5 w-full md:w-auto">
              <FundSourceSelector
                compact
                value={cashFundSource}
                onChange={setCashFundSource}
                monthlyAllowance={budgetSummary.monthlyAllowance}
              />
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <form
                  onSubmit={handleQuickAddCash}
                  className="flex items-center gap-2 flex-1 sm:flex-initial"
                >
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={cashTopUp}
                    onChange={(e) => setCashTopUp(e.target.value)}
                    placeholder="Add cash (PKR)"
                    className="flex-1 min-w-0 sm:w-36 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={cashBusy}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer shrink-0"
                  >
                    {cashBusy && <LoadingSpinner variant="inline" />}
                    <span>{cashBusy ? 'Adding...' : 'Add Cash'}</span>
                  </button>
                </form>

                <button
                  type="button"
                  onClick={() => openTxModal('withdraw', primaryCashAccount)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-950 text-rose-700 dark:text-rose-300 text-sm font-medium transition-colors cursor-pointer shrink-0"
                >
                  <ArrowUpRight className="w-4 h-4" />
                  <span>Withdraw</span>
                </button>
              </div>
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
                            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {account.name}
                            </h3>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              {meta.label}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDelete(account._id)}
                          disabled={deletingId === account._id}
                          title="Delete account"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-60 cursor-pointer shrink-0"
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
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-950 text-emerald-700 dark:text-emerald-400 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <ArrowDownLeft className="w-3.5 h-3.5" />
                        <span>Deposit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openTxModal('withdraw', account)}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950 text-rose-700 dark:text-rose-400 text-xs font-semibold transition-colors cursor-pointer"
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
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs transition-colors duration-200">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3.5">
          Recent Wallet Activity
        </h2>

        {accountTransactions.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
            No deposits, withdrawals, or transfers yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {accountTransactions.map((tx) => {
              const isDeposit = tx.type === 'DEPOSIT';
              const isTransfer = tx.type === 'TRANSFER';
              const fromName = tx.accountId?.name || 'Account';
              const toName = tx.toAccountId?.name || 'Account';
              const dateStr = tx.date ? String(tx.date).split('T')[0] : '';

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
                      <div className="flex items-center gap-2 min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {isTransfer ? `${fromName} → ${toName}` : fromName}
                        </p>
                        {!isTransfer && <FundSourceBadge fundSource={tx.fundSource} />}
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                        {tx.description || tx.type} &middot; {dateStr}
                        {tx.time ? ` · ${tx.time}` : ''}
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
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Note (optional)
                </label>
                <input
                  type="text"
                  value={txDescription}
                  onChange={(e) => setTxDescription(e.target.value)}
                  placeholder="e.g., Salary or ATM withdrawal"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Fund Source
                </label>
                <FundSourceSelector
                  value={txFundSource}
                  onChange={setTxFundSource}
                  monthlyAllowance={budgetSummary.monthlyAllowance}
                />
              </div>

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

              {selectedTransaction.totalBalanceBefore !== null &&
              selectedTransaction.totalBalanceBefore !== undefined &&
              selectedTransaction.totalBalanceAfter !== null &&
              selectedTransaction.totalBalanceAfter !== undefined && (
                <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 space-y-1.5 text-sm">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Total Money (All Resources)
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Before</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatCurrency(selectedTransaction.totalBalanceBefore)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-slate-200/80 dark:border-slate-700">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      After
                    </span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                      {formatCurrency(selectedTransaction.totalBalanceAfter)}
                    </span>
                  </div>
                </div>
              )}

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
