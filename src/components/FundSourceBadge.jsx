const BADGE_STYLES = {
  allowance: {
    label: 'Monthly',
    className: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  },
  savings: {
    label: 'Savings',
    className: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400',
  },
};

export default function FundSourceBadge({ fundSource }) {
  const badge = BADGE_STYLES[fundSource] || BADGE_STYLES.allowance;

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${badge.className}`}
    >
      {badge.label}
    </span>
  );
}
