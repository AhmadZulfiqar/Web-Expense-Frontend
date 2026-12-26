const sumWallets = (list = []) =>
  list.reduce((sum, w) => sum + Number(w?.balance || 0), 0);

export default function BalanceSnapshotCard({
  item,
  formatCurrency,
  accountName = '',
  mode = 'expense',
}) {
  if (!item) return null;

  const beforeWallets = item.walletSnapshots?.before || [];
  const afterWallets = item.walletSnapshots?.after || [];
  const hasWalletSnapshots = beforeWallets.length > 0 && afterWallets.length > 0;

  const hasLegacyTotals =
    item.totalBalanceBefore !== null &&
    item.totalBalanceBefore !== undefined &&
    item.totalBalanceAfter !== null &&
    item.totalBalanceAfter !== undefined;

  const isDeposit = mode === 'transaction' && item.type === 'DEPOSIT';
  const isTransfer = mode === 'transaction' && item.type === 'TRANSFER';

  const middleLabel =
    mode === 'expense'
      ? `Deducted${accountName ? ` (${accountName})` : ''}`
      : isDeposit
        ? `Deposit${accountName ? ` (${accountName})` : ''}`
        : isTransfer
          ? `Transfer${accountName ? ` (${accountName})` : ''}`
          : `Withdrawal${accountName ? ` (${accountName})` : ''}`;

  const middleAmountText = `${isDeposit ? '+' : isTransfer ? '' : '-'}${formatCurrency(item.amount)}`;
  const middleColorClass = isDeposit
    ? 'text-emerald-600 dark:text-emerald-400'
    : isTransfer
      ? 'text-indigo-600 dark:text-indigo-400'
      : 'text-rose-600 dark:text-rose-400';

  const middleBoxClass = isDeposit
    ? 'bg-emerald-50/90 dark:bg-emerald-950/35 border-emerald-200/80 dark:border-emerald-800/60'
    : isTransfer
      ? 'bg-indigo-50/90 dark:bg-indigo-950/35 border-indigo-200/80 dark:border-indigo-800/60'
      : 'bg-rose-50/90 dark:bg-rose-950/35 border-rose-200/80 dark:border-rose-800/60';

  const beforeLabel = mode === 'expense' ? 'Before Expense' : 'Before Transaction';
  const afterLabel = mode === 'expense' ? 'After Expense' : 'After Transaction';

  if (!hasWalletSnapshots && !hasLegacyTotals) {
    return (
      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Balance Snapshot
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Not recorded for older entries
        </p>
      </div>
    );
  }

  if (!hasWalletSnapshots && hasLegacyTotals) {
    return (
      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Balance Snapshot
        </p>
        <div className="space-y-1.5 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">{beforeLabel}</span>
            <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {formatCurrency(item.totalBalanceBefore)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">{middleLabel}</span>
            <span className={`font-semibold tabular-nums ${middleColorClass}`}>
              {middleAmountText}
            </span>
          </div>
          <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/80 dark:border-slate-700">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {afterLabel}
            </span>
            <span className="font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
              {formatCurrency(item.totalBalanceAfter)}
            </span>
          </div>
        </div>
      </div>
    );
  }

  const beforeNet =
    item.totalBalanceBefore !== null && item.totalBalanceBefore !== undefined
      ? item.totalBalanceBefore
      : sumWallets(beforeWallets);
  const afterNet =
    item.totalBalanceAfter !== null && item.totalBalanceAfter !== undefined
      ? item.totalBalanceAfter
      : sumWallets(afterWallets);

  const beforeMap = {};
  for (const w of beforeWallets) {
    beforeMap[String(w.accountId)] = Number(w.balance || 0);
  }

  return (
    <div className="space-y-2.5 text-sm">
      {/* 1. Before */}
      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
          {beforeLabel}
        </p>
        {beforeWallets.map((w) => (
          <div
            key={`before-${String(w.accountId)}`}
            className="flex items-center justify-between text-xs"
          >
            <span className="text-slate-600 dark:text-slate-300 truncate pr-2">{w.name}</span>
            <span className="font-medium text-slate-800 dark:text-slate-200 tabular-nums">
              {formatCurrency(w.balance)}
            </span>
          </div>
        ))}
        <div className="flex items-center justify-between pt-1.5 mt-1 border-t border-slate-200/80 dark:border-slate-700 text-xs">
          <span className="font-bold text-slate-800 dark:text-slate-100">Net Total</span>
          <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatCurrency(beforeNet)}
          </span>
        </div>
      </div>

      {/* 2. Middle Impact Row */}
      <div
        className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between text-xs ${middleBoxClass}`}
      >
        <span className={`font-semibold truncate pr-2 ${middleColorClass}`}>{middleLabel}</span>
        <span className={`font-bold tabular-nums shrink-0 ${middleColorClass}`}>
          {middleAmountText}
        </span>
      </div>

      {/* 3. After */}
      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
          {afterLabel}
        </p>
        {afterWallets.map((w) => {
          const prevBal = beforeMap[String(w.accountId)];
          const changed =
            prevBal !== undefined && Math.abs(Number(w.balance || 0) - prevBal) > 0.001;
          return (
            <div
              key={`after-${String(w.accountId)}`}
              className={`flex items-center justify-between text-xs rounded-lg ${
                changed ? 'bg-indigo-50/80 dark:bg-indigo-950/40 px-2 py-1 -mx-2' : ''
              }`}
            >
              <span
                className={`truncate pr-2 ${
                  changed
                    ? 'font-semibold text-indigo-700 dark:text-indigo-300'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {w.name}
              </span>
              <span
                className={`tabular-nums ${
                  changed
                    ? 'font-bold text-indigo-700 dark:text-indigo-300'
                    : 'font-medium text-slate-800 dark:text-slate-200'
                }`}
              >
                {formatCurrency(w.balance)}
              </span>
            </div>
          );
        })}
        <div className="flex items-center justify-between pt-1.5 mt-1 border-t border-slate-200/80 dark:border-slate-700 text-xs">
          <span className="font-bold text-slate-800 dark:text-slate-100">Net Total</span>
          <span className="font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
            {formatCurrency(afterNet)}
          </span>
        </div>
      </div>
    </div>
  );
}
