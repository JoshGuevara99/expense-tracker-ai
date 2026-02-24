'use client';

import { useExpenses } from '@/lib/hooks';
import SpendingCharts from '@/components/SpendingCharts';
import SummaryCards from '@/components/SummaryCards';
import { formatCurrency, formatDate, getSpendingByCategory, CATEGORY_COLORS } from '@/lib/utils';
import { Expense, Category } from '@/lib/types';
import CategoryBadge from '@/components/CategoryBadge';
import Link from 'next/link';
import { PlusCircle } from 'lucide-react';

function TopExpenses({ expenses }: { expenses: Expense[] }) {
  const top = [...expenses].sort((a, b) => b.amount - a.amount).slice(0, 5);
  if (!top.length) return null;

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-800 mb-1">Largest Expenses</h3>
      <p className="text-xs text-slate-400 mb-5">Top 5 by amount</p>
      <div className="space-y-3">
        {top.map((e, i) => (
          <div key={e.id} className="flex items-center gap-3">
            <span className="text-xs font-bold text-slate-300 w-4 shrink-0">
              {i + 1}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-800 truncate">
                {e.description}
              </p>
              <p className="text-xs text-slate-400">{formatDate(e.date)}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <CategoryBadge category={e.category} size="sm" showIcon={false} />
              <span className="text-sm font-bold text-slate-800 tabular-nums">
                {formatCurrency(e.amount)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function StatsGrid({ expenses }: { expenses: Expense[] }) {
  if (!expenses.length) return null;

  const amounts = expenses.map((e) => e.amount);
  const avg = amounts.reduce((s, a) => s + a, 0) / amounts.length;
  const max = Math.max(...amounts);
  const min = Math.min(...amounts);
  const byCategory = getSpendingByCategory(expenses);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {[
        { label: 'Average', value: formatCurrency(avg), sub: 'per expense' },
        { label: 'Highest', value: formatCurrency(max), sub: 'single expense' },
        { label: 'Lowest', value: formatCurrency(min), sub: 'single expense' },
        {
          label: 'Categories',
          value: byCategory.length.toString(),
          sub: 'used so far',
        },
      ].map(({ label, value, sub }) => (
        <div
          key={label}
          className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm"
        >
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-1">
            {label}
          </p>
          <p className="text-lg font-bold text-slate-800">{value}</p>
          <p className="text-xs text-slate-400">{sub}</p>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const { expenses, loading } = useExpenses();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Analytics</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Insights into your spending patterns
          </p>
        </div>
        <Link
          href="/add"
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-colors shrink-0"
        >
          <PlusCircle size={16} />
          <span className="hidden sm:inline">Add Expense</span>
          <span className="sm:hidden">Add</span>
        </Link>
      </div>

      {expenses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-3">
          <div className="text-4xl">📊</div>
          <h3 className="text-base font-semibold text-slate-800">No data to analyze</h3>
          <p className="text-sm text-slate-500 max-w-xs mx-auto">
            Add some expenses first to see your spending analytics here.
          </p>
          <Link
            href="/add"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-colors"
          >
            <PlusCircle size={15} />
            Add Expense
          </Link>
        </div>
      ) : (
        <>
          <SummaryCards expenses={expenses} />
          <StatsGrid expenses={expenses} />
          <SpendingCharts expenses={expenses} />
          <TopExpenses expenses={expenses} />
        </>
      )}
    </div>
  );
}
