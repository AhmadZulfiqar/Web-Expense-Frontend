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
      className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1"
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
                ? 'bg-white text-indigo-700 shadow-xs ring-1 ring-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
