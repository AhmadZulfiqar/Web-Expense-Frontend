import { useEffect, useState } from 'react';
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
import { ChartNoAxesCombined, TrendingUp, Shapes, Vault } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import { useExpense } from '../context/ExpenseContext';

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

const formatCompactAxis = (val) => {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `${Math.round(val / 1_000)}k`;
  return String(val);
};

export default function Analytics() {
  const { fetchAnalyticsSummary, formatCurrency } = useExpense();
  const [period, setPeriod] = useState('monthly');
  const [loadedPeriod, setLoadedPeriod] = useState(null);
  const [summary, setSummary] = useState({
    netTotal: 0,
    totalSpent: 0,
    totalDeposited: 0,
    trend: [],
    byCategory: [],
  });
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    fetchAnalyticsSummary(period)
      .then((data) => {
        if (!active) return;
        setError('');
        setSummary(data);
        setLoadedPeriod(period);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Failed to load analytics');
        setLoadedPeriod(period);
      });

    return () => {
      active = false;
    };
  }, [period, fetchAnalyticsSummary]);

  const loading = loadedPeriod !== period;
  const topCategory = summary.byCategory[0]?.category || '—';

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Analytics
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Spending & deposit summary across your accounts.
          </p>
        </div>

        <div className="grid grid-cols-3 sm:inline-flex rounded-xl bg-white border border-slate-200 p-1 w-full sm:w-auto">
          {[
            { id: 'daily', label: 'Daily' },
            { id: 'weekly', label: 'Weekly' },
            { id: 'monthly', label: 'Monthly' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPeriod(opt.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                period === opt.id
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">
              Net Total
            </span>
            <Vault className="w-4 h-4 text-indigo-600 shrink-0" />
          </div>
          <p className="text-base sm:text-2xl font-bold text-slate-900 tabular-nums mt-2 truncate">
            {formatCurrency(summary.netTotal)}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">
              Total Spent
            </span>
            <ChartNoAxesCombined className="w-4 h-4 text-rose-500 shrink-0" />
          </div>
          <p className="text-base sm:text-2xl font-bold text-slate-900 tabular-nums mt-2 truncate">
            {formatCurrency(summary.totalSpent)}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">
              Deposited
            </span>
            <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <p className="text-base sm:text-2xl font-bold text-slate-900 tabular-nums mt-2 truncate">
            {formatCurrency(summary.totalDeposited)}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">
              Top Category
            </span>
            <Shapes className="w-4 h-4 text-amber-500 shrink-0" />
          </div>
          <p className="text-base sm:text-xl font-bold text-slate-900 mt-2 truncate">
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
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <p className="text-sm font-medium text-slate-700">
            No expenses recorded in this period.
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Add expenses or switch the time period to inspect charts.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="min-w-0 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
            <h2 className="text-base font-semibold text-slate-900 mb-4">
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
                        fill={CHART_COLORS[idx % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => formatCurrency(val)} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {summary.byCategory.map((item, idx) => (
                <div
                  key={item.category}
                  className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-slate-50"
                >
                  <span className="flex items-center gap-2 truncate text-slate-700">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                      }}
                    />
                    <span className="truncate">{item.category}</span>
                  </span>
                  <span className="font-semibold text-slate-900 ml-2 tabular-nums">
                    {formatCurrency(item.total)} ({item.percentage}%)
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="min-w-0 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
            <h2 className="text-base font-semibold text-slate-900 mb-4">
              Spending Trend ({period})
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={summary.trend}
                  margin={{ top: 10, right: 10, left: 0, bottom: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis
                    width={46}
                    tickFormatter={formatCompactAxis}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />
                  <Tooltip formatter={(val) => formatCurrency(val)} />
                  <Bar dataKey="totalSpent" fill="#4f46e5" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
