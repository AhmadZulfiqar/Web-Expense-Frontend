import { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  ChartNoAxesCombined,
  TrendingUp,
  Shapes,
  Vault,
  ChevronLeft,
  ChevronRight,
  Flame,
} from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import { useExpense } from '../context/ExpenseContext';
import { useTheme } from '../context/ThemeContext';

const CATEGORY_COLORS = {
  'Food & Dining': '#f59e0b',
  'Personal Dining': '#f97316',
  'Social Dining': '#ec4899',
  'Office Meals (Self)': '#2563eb',
  'Office Meals (Family)': '#10b981',
  Fuel: '#06b6d4',
  Bills: '#4f46e5',
  Shopping: '#c026d3',
  Transport: '#0ea5e9',
  Entertainment: '#7c3aed',
  Health: '#f43f5e',
  Personal: '#14b8a6',
  General: '#64748b',
};

const CHART_COLORS = [
  '#4f46e5',
  '#10b981',
  '#0ea5e9',
  '#f59e0b',
  '#f43f5e',
  '#8b5cf6',
  '#ec4899',
  '#64748b',
];

const getCategoryColor = (category, idx) =>
  CATEGORY_COLORS[category] || CHART_COLORS[idx % CHART_COLORS.length];

const formatCompactAxis = (val) => {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `${Math.round(val / 1_000)}k`;
  return String(val);
};

export default function Analytics() {
  const { fetchAnalyticsSummary, formatCurrency } = useExpense();
  const { isDark } = useTheme();
  const [period, setPeriod] = useState('monthly');
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [loadedKey, setLoadedKey] = useState(null);
  const [summary, setSummary] = useState({
    netTotal: 0,
    totalSpent: 0,
    totalDeposited: 0,
    topCategory: 'None',
    trend: [],
    byCategory: [],
  });
  const [error, setError] = useState('');

  const monthParam = `${selectedMonth.getFullYear()}-${String(
    selectedMonth.getMonth() + 1
  ).padStart(2, '0')}`;
  const monthLabel = selectedMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const activeMonthParam = period === 'monthly' ? monthParam : '';
  const requestKey = `${period}|${activeMonthParam}`;

  useEffect(() => {
    let active = true;

    fetchAnalyticsSummary(period, activeMonthParam)
      .then((data) => {
        if (!active) return;
        setError('');
        setSummary(data);
        setLoadedKey(requestKey);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Failed to load analytics');
        setLoadedKey(requestKey);
      });

    return () => {
      active = false;
    };
  }, [period, activeMonthParam, requestKey, fetchAnalyticsSummary]);

  const shiftMonth = (delta) => {
    setPeriod('monthly');
    setSelectedMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1)
    );
  };

  const loading = loadedKey !== requestKey;
  const topCategory =
    summary.topCategory || summary.byCategory[0]?.category || 'None';

  const trendStats = useMemo(() => {
    const items = (summary.trend || []).map((d) => ({
      label: d.label || d.date || '',
      value: Number(d.totalSpent ?? d.spent ?? d.amount ?? d.total ?? 0),
    }));
    const activeItems = items.filter((i) => i.value > 0);
    const activeDaysCount = activeItems.length;
    const peakItem = activeItems.reduce(
      (best, cur) => (cur.value > (best?.value || 0) ? cur : best),
      null
    );
    const totalFromTrend = activeItems.reduce((s, i) => s + i.value, 0);
    const dailyAverage =
      activeDaysCount > 0
        ? Math.round((Number(summary.totalSpent || 0) || totalFromTrend) / activeDaysCount)
        : 0;
    return { peakItem, dailyAverage, activeDaysCount };
  }, [summary.trend, summary.totalSpent]);

  const axisTickColor = isDark ? '#94a3b8' : '#64748b';
  const gridStroke = isDark ? '#1e293b' : '#e2e8f0';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0f172a' : '#ffffff',
    borderColor: isDark ? '#1e293b' : '#e2e8f0',
    color: isDark ? '#f1f5f9' : '#0f172a',
    borderRadius: '0.75rem',
    fontSize: '12px',
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Analytics
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Spending & deposit summary across your accounts.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full sm:w-auto">
          {/* Month Switcher */}
          <div className="flex sm:inline-flex items-center justify-between gap-1 w-full sm:w-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-1">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="shrink-0 p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 min-w-[120px] text-center whitespace-nowrap">
              {monthLabel}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="shrink-0 p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Period Toggle */}
          <div className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {[
              { id: 'daily', label: 'Daily' },
              { id: 'weekly', label: 'Weekly' },
              { id: 'monthly', label: 'Monthly' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriod(opt.id)}
                className={`px-2.5 sm:px-3.5 py-1.5 text-xs sm:text-sm font-medium text-center whitespace-nowrap rounded-lg transition-colors cursor-pointer ${
                  period === opt.id
                    ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-900 dark:text-indigo-400'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-300 text-sm">
          {error}
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 transition-colors duration-200">
          <div className="flex items-center justify-between text-slate-400 dark:text-slate-500">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">
              Net Total
            </span>
            <Vault className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          </div>
          <p className="text-base sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-2 truncate">
            {formatCurrency(summary.netTotal)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 transition-colors duration-200">
          <div className="flex items-center justify-between text-slate-400 dark:text-slate-500">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">
              Total Spent
            </span>
            <ChartNoAxesCombined className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0" />
          </div>
          <p className="text-base sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-2 truncate">
            {formatCurrency(summary.totalSpent)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 transition-colors duration-200">
          <div className="flex items-center justify-between text-slate-400 dark:text-slate-500">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">
              Deposited
            </span>
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          </div>
          <p className="text-base sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-2 truncate">
            {formatCurrency(summary.totalDeposited)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 transition-colors duration-200">
          <div className="flex items-center justify-between text-slate-400 dark:text-slate-500">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">
              Top Category
            </span>
            <Shapes className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" />
          </div>
          <p className="text-base sm:text-xl font-bold text-slate-900 dark:text-slate-100 mt-2 truncate">
            {topCategory}
          </p>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner
          label="Crunching your analytics..."
          sublabel="Preparing category and trend charts"
        />
      ) : summary.totalSpent === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {period === 'monthly'
              ? `No expenses recorded for ${monthLabel}.`
              : 'No expenses recorded in this period.'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Add expenses or switch the month/period to inspect charts.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="min-w-0 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 transition-colors duration-200">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
              Spending by Category
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={summary.byCategory}
                    dataKey="total"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={3}
                  >
                    {summary.byCategory.map((entry, idx) => (
                      <Cell
                        key={entry.category}
                        fill={getCategoryColor(entry.category, idx)}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => formatCurrency(val)}
                    contentStyle={tooltipStyle}
                    itemStyle={{ color: isDark ? '#f1f5f9' : '#0f172a' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {summary.byCategory.map((item, idx) => (
                <div
                  key={item.category}
                  className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/70"
                >
                  <span className="flex items-center gap-2 truncate text-slate-700 dark:text-slate-300">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: getCategoryColor(item.category, idx),
                      }}
                    />
                    <span className="truncate">{item.category}</span>
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100 ml-2 tabular-nums">
                    {formatCurrency(item.total)} ({item.percentage}%)
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="min-w-0 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 transition-colors duration-200 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Spending Trend ({period})
              </h2>
              {trendStats.peakItem && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-600 border border-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-900/60 tabular-nums">
                  <Flame className="w-3.5 h-3.5 shrink-0" />
                  Peak: {formatCurrency(trendStats.peakItem.value)}
                </span>
              )}
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={summary.trend}
                  margin={{ top: 10, right: 10, left: 0, bottom: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: axisTickColor }} />
                  <YAxis
                    width={46}
                    tickFormatter={formatCompactAxis}
                    tick={{ fontSize: 11, fill: axisTickColor }}
                  />
                  <Tooltip
                    formatter={(val) => formatCurrency(val)}
                    contentStyle={tooltipStyle}
                    itemStyle={{ color: isDark ? '#f1f5f9' : '#0f172a' }}
                    cursor={{ fill: isDark ? '#1e293b' : '#f1f5f9' }}
                  />
                  <Bar dataKey="totalSpent" fill="#4f46e5" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Daily Average
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                  {formatCurrency(trendStats.dailyAverage)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Active Spend Days
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                  {trendStats.activeDaysCount}{' '}
                  {trendStats.activeDaysCount === 1 ? 'day' : 'days'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
