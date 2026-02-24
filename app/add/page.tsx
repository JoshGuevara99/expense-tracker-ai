'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { useExpenses } from '@/lib/hooks';
import { getExpenseById } from '@/lib/storage';
import ExpenseForm from '@/components/ExpenseForm';
import { Expense } from '@/lib/types';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

function AddExpenseContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const { add, update } = useExpenses();

  const existing = id ? getExpenseById(id) : undefined;
  const isEdit = !!existing;

  const handleSubmit = (data: Omit<Expense, 'id' | 'createdAt'>) => {
    if (isEdit && id) {
      update(id, data);
    } else {
      add(data);
    }
  };

  return (
    <div className="space-y-6 max-w-lg">
      {/* Header */}
      <div>
        <Link
          href="/expenses"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 mb-4 transition-colors"
        >
          <ArrowLeft size={14} />
          Back to Expenses
        </Link>
        <h1 className="text-2xl font-bold text-slate-800">
          {isEdit ? 'Edit Expense' : 'Add Expense'}
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {isEdit
            ? 'Update the details of this expense'
            : 'Record a new expense to track your spending'}
        </p>
      </div>

      {/* Form card */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <ExpenseForm
          onSubmit={handleSubmit}
          initialData={existing}
          isEdit={isEdit}
        />
      </div>
    </div>
  );
}

export default function AddExpensePage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <AddExpenseContent />
    </Suspense>
  );
}
