export default function FundSourceSelector({
  value = 'allowance',
  onChange,
  monthlyAllowance = 4000,
  compact = false,
}) {
  const options = [
    {
      id: 'allowance',
      label: `Monthly (${Number(monthlyAllowance ?? 4000).toLocaleString()})`,
    },
    { id: 'savings', label: 'Savings' },
  ];

  return (
    <div
      role="group"
      aria-label="Fund Source"
      className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 p-1"
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`${
              compact ? 'py-1.5 px-2 text-[11px]' : 'py-2 px-2.5 text-xs'
            } rounded-lg font-medium transition-all text-center truncate cursor-pointer ${
              active
                ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-900 dark:text-indigo-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
