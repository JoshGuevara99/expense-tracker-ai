'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Expense, Category } from '@/lib/types';
import { CATEGORIES, CATEGORY_ICONS, CATEGORY_COLORS } from '@/lib/utils';
import { format } from 'date-fns';
import { CheckCircle2 } from 'lucide-react';

interface Props {
  onSubmit: (data: Omit<Expense, 'id' | 'createdAt'>) => void;
  initialData?: Expense;
  isEdit?: boolean;
}

interface FormState {
  date: string;
  amount: string;
  category: Category;
  description: string;
}

interface Errors {
  date?: string;
  amount?: string;
  category?: string;
  description?: string;
}

export default function ExpenseForm({ onSubmit, initialData, isEdit = false }: Props) {
  const router = useRouter();
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState<FormState>({
    date: initialData?.date ?? format(new Date(), 'yyyy-MM-dd'),
    amount: initialData?.amount.toFixed(2) ?? '',
    category: initialData?.category ?? 'Food',
    description: initialData?.description ?? '',
  });

  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState<Record<keyof FormState, boolean>>({
    date: false,
    amount: false,
    category: false,
    description: false,
  });

  const validate = (): Errors => {
    const errs: Errors = {};
    if (!form.date) errs.date = 'Date is required';
    const amt = parseFloat(form.amount);
    if (!form.amount) errs.amount = 'Amount is required';
    else if (isNaN(amt) || amt <= 0) errs.amount = 'Enter a valid positive amount';
    else if (amt > 1_000_000) errs.amount = 'Amount seems too large';
    if (!form.description.trim()) errs.description = 'Description is required';
    else if (form.description.trim().length < 2) errs.description = 'Description is too short';
    return errs;
  };

  const handleBlur = (field: keyof FormState) => {
    setTouched((t) => ({ ...t, [field]: true }));
    setErrors(validate());
  };

  const handleChange = (field: keyof FormState, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (touched[field]) {
      setErrors(validate());
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const allTouched = { date: true, amount: true, category: true, description: true };
    setTouched(allTouched);
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    onSubmit({
      date: form.date,
      amount: parseFloat(parseFloat(form.amount).toFixed(2)),
      category: form.category,
      description: form.description.trim(),
    });

    setSuccess(true);
    setTimeout(() => {
      router.push('/expenses');
    }, 1200);
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-4">
        <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center">
          <CheckCircle2 className="w-9 h-9 text-emerald-600" />
        </div>
        <p className="text-lg font-semibold text-slate-800">
          {isEdit ? 'Expense updated!' : 'Expense added!'}
        </p>
        <p className="text-sm text-slate-500">Redirecting to expenses list…</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {/* Date */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Date <span className="text-red-500">*</span>
        </label>
        <input
          type="date"
          value={form.date}
          max={format(new Date(), 'yyyy-MM-dd')}
          onChange={(e) => handleChange('date', e.target.value)}
          onBlur={() => handleBlur('date')}
          className={`w-full px-4 py-2.5 rounded-xl border text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition ${
            touched.date && errors.date
              ? 'border-red-400 focus:ring-red-400'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        />
        {touched.date && errors.date && (
          <p className="text-xs text-red-500 mt-1">{errors.date}</p>
        )}
      </div>

      {/* Amount */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Amount (USD) <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-medium text-sm">
            $
          </span>
          <input
            type="number"
            min="0.01"
            step="0.01"
            placeholder="0.00"
            value={form.amount}
            onChange={(e) => handleChange('amount', e.target.value)}
            onBlur={() => handleBlur('amount')}
            className={`w-full pl-8 pr-4 py-2.5 rounded-xl border text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition ${
              touched.amount && errors.amount
                ? 'border-red-400 focus:ring-red-400'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          />
        </div>
        {touched.amount && errors.amount && (
          <p className="text-xs text-red-500 mt-1">{errors.amount}</p>
        )}
      </div>

      {/* Category */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Category <span className="text-red-500">*</span>
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {CATEGORIES.map((cat) => {
            const selected = form.category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleChange('category', cat)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                  selected
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-sm'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    background: selected ? CATEGORY_COLORS[cat] : '#cbd5e1',
                  }}
                />
                <span>{CATEGORY_ICONS[cat]}</span>
                <span>{cat}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Description <span className="text-red-500">*</span>
        </label>
        <textarea
          placeholder="What was this expense for?"
          rows={3}
          value={form.description}
          onChange={(e) => handleChange('description', e.target.value)}
          onBlur={() => handleBlur('description')}
          className={`w-full px-4 py-2.5 rounded-xl border text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition resize-none ${
            touched.description && errors.description
              ? 'border-red-400 focus:ring-red-400'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        />
        {touched.description && errors.description && (
          <p className="text-xs text-red-500 mt-1">{errors.description}</p>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-1">
        <button
          type="button"
          onClick={() => router.back()}
          className="flex-1 px-4 py-3 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="flex-1 px-4 py-3 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-sm"
        >
          {isEdit ? 'Save Changes' : 'Add Expense'}
        </button>
      </div>
    </form>
  );
}
