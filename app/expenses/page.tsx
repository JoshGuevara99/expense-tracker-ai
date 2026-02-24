'use client';

import Link from 'next/link';
import { useExpenses } from '@/lib/hooks';
import ExpenseList from '@/components/ExpenseList';
import { PlusCircle } from 'lucide-react';

export default function ExpensesPage() {
  const { expenses, loading, remove } = useExpenses();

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
          <h1 className="text-2xl font-bold text-slate-800">All Expenses</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {expenses.length} expense{expenses.length !== 1 ? 's' : ''} total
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

      <ExpenseList expenses={expenses} onDelete={remove} showFilters />
    </div>
  );
}
