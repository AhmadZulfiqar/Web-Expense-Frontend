import { useMemo, useState } from 'react';
import {
  HandCoins,
  Plus,
  Trash2,
  X,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
} from 'lucide-react';
import FundSourceBadge from '../components/FundSourceBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import { useExpense } from '../context/ExpenseContext';

const STATUS_BADGE = {
  pending: {
    label: 'Pending',
    className: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  },
  partial: {
    label: 'Partial',
    className: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
  },
  settled: {
    label: 'Settled',
    className: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  },
};

const formatDateShort = (val) => (val ? String(val).split('T')[0] : '');

export default function Loans() {
  const {
    dataLoading,
    accounts,
    loans,
    loanSummary,
    createLoan,
    repayLoan,
    deleteLoan,
    formatCurrency,
  } = useExpense();

  const [tab, setTab] = useState('all');

  const [showAdd, setShowAdd] = useState(false);
  const [loanType, setLoanType] = useState('given');
  const [personName, setPersonName] = useState('');
  const [amount, setAmount] = useState('');
  const [walletId, setWalletId] = useState('');
  const [fundSource, setFundSource] = useState('allowance');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState('');
  const [addError, setAddError] = useState('');

  const [repayTarget, setRepayTarget] = useState(null);
  const [repayAmount, setRepayAmount] = useState('');
  const [repayWalletId, setRepayWalletId] = useState('');
  const [repayNote, setRepayNote] = useState('');
  const [repayError, setRepayError] = useState('');

  const submitting = false;
  const deletingId = null;

  const filteredLoans = useMemo(() => {
    if (tab === 'given') return loans.filter((l) => l.type === 'given' && l.status !== 'settled');
    if (tab === 'taken') return loans.filter((l) => l.type === 'taken' && l.status !== 'settled');
    if (tab === 'settled') return loans.filter((l) => l.status === 'settled');
    return loans;
  }, [loans, tab]);

  const openAddModal = () => {
    setLoanType('given');
    setPersonName('');
    setAmount('');
    setWalletId(accounts[0]?._id || '');
    setFundSource('allowance');
    setDate(new Date().toISOString().split('T')[0]);
    setNote('');
    setAddError('');
    setShowAdd(true);
  };

  const handleCreateLoan = (e) => {
    e.preventDefault();
    setAddError('');
    if (!personName.trim()) {
      setAddError('Please enter a person name.');
      return;
    }
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      setAddError('Please enter a valid amount.');
      return;
    }
    if (loanType === 'given') {
      const targetAcc =
        accounts.find((a) => String(a._id) === String(walletId)) ||
        accounts.find((a) => a.type === 'CASH');
      if (targetAcc && Number(targetAcc.balance || 0) < numAmount) {
        setAddError('Insufficient balance in selected account.');
        return;
      }
    }

    setShowAdd(false);
    void createLoan({
      type: loanType,
      personName: personName.trim(),
      amount: numAmount,
      walletId: walletId || null,
      fundSource,
      date,
      note,
    });
  };

  const openRepayModal = (loan) => {
    const remaining = Math.max(0, Number(loan.amount || 0) - Number(loan.paidAmount || 0));
    setRepayTarget(loan);
    setRepayAmount(String(remaining));
    const linkedId =
      typeof loan.walletId === 'object' ? loan.walletId?._id : loan.walletId;
    setRepayWalletId(linkedId || accounts[0]?._id || '');
    setRepayNote('');
    setRepayError('');
  };

  const handleRepay = (e) => {
    e.preventDefault();
    if (!repayTarget) return;
    setRepayError('');
    const numAmount = Number(repayAmount);
    if (!numAmount || numAmount <= 0) {
      setRepayError('Please enter a valid payment amount.');
      return;
    }
    const remaining = Math.max(
      0,
      Number(repayTarget.amount || 0) - Number(repayTarget.paidAmount || 0)
    );
    if (numAmount > remaining) {
      setRepayError(`Payment cannot exceed remaining balance (${formatCurrency(remaining)}).`);
      return;
    }
    if (repayTarget.type === 'taken') {
      const resolvedWalletId =
        repayWalletId || repayTarget.walletId?._id || repayTarget.walletId;
      const targetAcc =
        accounts.find((a) => String(a._id) === String(resolvedWalletId)) ||
        accounts.find((a) => a.type === 'CASH');
      if (targetAcc && Number(targetAcc.balance || 0) < numAmount) {
        setRepayError('Insufficient balance in selected account.');
        return;
      }
    }

    const loanId = repayTarget._id;
    const payload = {
      amount: numAmount,
      walletId: repayWalletId || null,
      note: repayNote,
    };
    setRepayTarget(null);
    void repayLoan(loanId, payload);
  };

  const handleDelete = (id) => {
    void deleteLoan(id);
  };

  if (dataLoading && loans.length === 0) {
    return (
      <LoadingSpinner
        label="Loading loans..."
        sublabel="Fetching your lent and borrowed records"
      />
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight truncate">
            Loans & Udhaar
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            Track money lent to or borrowed from people.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-medium shadow-sm transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Loan</span>
        </button>
      </div>

      {/* 2 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        <div className="bg-emerald-50/70 dark:bg-emerald-950/35 rounded-2xl border border-emerald-200 dark:border-emerald-800/50 p-4 sm:p-5 shadow-xs transition-colors duration-200">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              To Receive (Lent)
            </span>
            <div className="w-9 h-9 rounded-xl bg-white/80 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ArrowDownLeft className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-2">
            {formatCurrency(loanSummary.totalToReceive)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Unsettled money owed to you
          </p>
        </div>

        <div className="bg-rose-50/70 dark:bg-rose-950/35 rounded-2xl border border-rose-200 dark:border-rose-800/50 p-4 sm:p-5 shadow-xs transition-colors duration-200">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400">
              To Pay (Borrowed)
            </span>
            <div className="w-9 h-9 rounded-xl bg-white/80 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-2">
            {formatCurrency(loanSummary.totalToPay)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Unsettled money you owe
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex overflow-x-auto gap-2 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {[
          { id: 'all', label: 'All' },
          { id: 'given', label: 'Given (Lent)' },
          { id: 'taken', label: 'Taken (Borrowed)' },
          { id: 'settled', label: 'Settled' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              tab === item.id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Loan List */}
      {filteredLoans.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center">
          <HandCoins className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No loan records found
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Tap &ldquo;Add Loan&rdquo; to record money lent or borrowed.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredLoans.map((loan) => {
            const isGiven = loan.type === 'given';
            const statusMeta = STATUS_BADGE[loan.status] || STATUS_BADGE.pending;
            const remaining = Math.max(
              0,
              Number(loan.amount || 0) - Number(loan.paidAmount || 0)
            );
            const accountName = loan.walletId?.name || 'Physical Cash';

            return (
              <div
                key={loan._id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-4 transition-colors duration-200"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {loan.personName}
                      </h3>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            isGiven
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400'
                          }`}
                        >
                          {isGiven ? 'Given' : 'Taken'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${statusMeta.className}`}
                        >
                          {statusMeta.label}
                        </span>
                        <FundSourceBadge fundSource={loan.fundSource} />
                        {loan.isPendingSync && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
                            Syncing...
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(loan._id)}
                      disabled={deletingId === loan._id || Boolean(loan.isPendingSync)}
                      title="Delete loan"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-40 cursor-pointer shrink-0"
                    >
                      {deletingId === loan._id ? (
                        <LoadingSpinner variant="inline" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-800 p-3">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-semibold block">
                        Original
                      </span>
                      <span className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                        {formatCurrency(loan.amount)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-semibold block">
                        Paid
                      </span>
                      <span className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                        {formatCurrency(loan.paidAmount)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-semibold block">
                        Remaining
                      </span>
                      <span
                        className={`text-xs sm:text-sm font-bold tabular-nums ${
                          remaining === 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : isGiven
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatCurrency(remaining)}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {accountName} &middot; {formatDateShort(loan.date)}
                    </span>
                    {loan.note && (
                      <span className="text-slate-600 dark:text-slate-300 italic truncate max-w-full">
                        &ldquo;{loan.note}&rdquo;
                      </span>
                    )}
                  </div>
                </div>

                {loan.status !== 'settled' ? (
                  <button
                    type="button"
                    onClick={() => openRepayModal(loan)}
                    disabled={deletingId === loan._id || Boolean(loan.isPendingSync)}
                    className="w-full py-2 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-950 text-indigo-700 dark:text-indigo-400 disabled:opacity-40 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Record Payment</span>
                  </button>
                ) : (
                  <div className="text-center text-xs font-medium text-emerald-600 dark:text-emerald-400 py-1.5 bg-emerald-50/70 dark:bg-emerald-950/35 rounded-xl">
                    Fully Settled
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add Loan Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
            <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Add Loan
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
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

            <form onSubmit={handleCreateLoan} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                <button
                  type="button"
                  onClick={() => setLoanType('given')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    loanType === 'given'
                      ? 'bg-white text-emerald-700 shadow-sm dark:bg-slate-900 dark:text-emerald-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  I Gave a Loan
                </button>
                <button
                  type="button"
                  onClick={() => setLoanType('taken')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    loanType === 'taken'
                      ? 'bg-white text-rose-700 shadow-sm dark:bg-slate-900 dark:text-rose-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  I Took a Loan
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Person Name
                </label>
                <input
                  type="text"
                  required
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  placeholder="e.g., Hamza"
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

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Wallet
                </label>
                <select
                  value={walletId}
                  onChange={(e) => setWalletId(e.target.value)}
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
                  Note (optional)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Any details..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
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
                  <span>{submitting ? 'Saving...' : 'Save Loan'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {repayTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
            <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Record Payment &middot; {repayTarget.personName}
              </h3>
              <button
                type="button"
                onClick={() => setRepayTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {repayError && (
              <div className="mb-3 px-3 py-2 rounded-xl bg-rose-50/70 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-300 text-xs">
                {repayError}
              </div>
            )}

            <form onSubmit={handleRepay} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Payment Amount (PKR)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={repayAmount}
                  onChange={(e) => setRepayAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {repayTarget.type === 'given' ? 'Deposit Into' : 'Pay From'}
                </label>
                <select
                  value={repayWalletId}
                  onChange={(e) => setRepayWalletId(e.target.value)}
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
                  Note (optional)
                </label>
                <input
                  type="text"
                  value={repayNote}
                  onChange={(e) => setRepayNote(e.target.value)}
                  placeholder="e.g., Partial return"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRepayTarget(null)}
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
                  <span>{submitting ? 'Recording...' : 'Confirm Payment'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
