'use client';

import Link from 'next/link';
import { useExpenses } from '@/lib/hooks';
import SummaryCards from '@/components/SummaryCards';
import ExpenseList from '@/components/ExpenseList';
import { PlusCircle, Sparkles, Trash2, Download } from 'lucide-react';
import { useState } from 'react';

export default function DashboardPage() {
  const { expenses, loading, remove, seedSampleData, clearAll } = useExpenses();
  const [seeded, setSeeded] = useState(false);

  const handleSeed = () => {
    seedSampleData();
    setSeeded(true);
  };

  const handleExport = () => {
    const header = 'Date,Category,Amount,Description';
    const rows = expenses.map(e =>
      `${e.date},${e.category},${e.amount.toFixed(2)},"${e.description.replace(/"/g, '""')}"`
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'expenses.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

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
          <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            })}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {expenses.length > 0 && (
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-xl shadow-sm border border-slate-200 transition-colors"
            >
              <Download size={16} />
              <span className="hidden sm:inline">Export CSV</span>
            </button>
          )}
          <Link
            href="/add"
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-colors"
          >
            <PlusCircle size={16} />
            <span className="hidden sm:inline">Add Expense</span>
            <span className="sm:hidden">Add</span>
          </Link>
        </div>
      </div>

      {/* Summary Cards */}
      <SummaryCards expenses={expenses} />

      {/* Empty state CTA */}
      {expenses.length === 0 && (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-4">
          <div className="text-4xl">💰</div>
          <div>
            <h3 className="text-base font-semibold text-slate-800">No expenses yet</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-xs mx-auto">
              Start tracking your spending by adding your first expense, or load sample data to explore the app.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/add"
              className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              <PlusCircle size={15} />
              Add First Expense
            </Link>
            <button
              onClick={handleSeed}
              className="flex items-center gap-2 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-xl transition-colors"
            >
              <Sparkles size={15} />
              Load Sample Data
            </button>
          </div>
        </div>
      )}

      {/* Recent expenses */}
      {expenses.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-800">Recent Expenses</h2>
            <div className="flex items-center gap-3">
              {!seeded && (
                <button
                  onClick={handleSeed}
                  className="text-xs text-slate-400 hover:text-indigo-600 font-medium flex items-center gap-1 transition-colors"
                >
                  <Sparkles size={12} />
                  Reload sample
                </button>
              )}
              <Link
                href="/expenses"
                className="text-xs text-indigo-600 hover:text-indigo-800 font-medium transition-colors"
              >
                View all →
              </Link>
            </div>
          </div>
          <ExpenseList
            expenses={expenses}
            onDelete={remove}
            showFilters={false}
            limit={5}
          />
          {expenses.length > 5 && (
            <Link
              href="/expenses"
              className="block text-center text-sm text-indigo-600 hover:text-indigo-800 font-medium py-3 bg-white rounded-xl border border-slate-100 hover:border-indigo-200 transition-all"
            >
              View all {expenses.length} expenses →
            </Link>
          )}
        </div>
      )}

      {/* Danger zone */}
      {expenses.length > 0 && (
        <div className="pt-4 border-t border-slate-100">
          <button
            onClick={() => {
              if (confirm('Clear all expenses? This cannot be undone.')) clearAll();
            }}
            className="flex items-center gap-2 text-xs text-slate-400 hover:text-red-500 font-medium transition-colors"
          >
            <Trash2 size={12} />
            Clear all data
          </button>
        </div>
      )}
    </div>
  );
}
