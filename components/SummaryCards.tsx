'use client';

import { Expense, Category } from '@/lib/types';
import {
  formatCurrency,
  getTotalSpending,
  getMonthlySpending,
  getTopCategory,
  CATEGORY_ICONS,
} from '@/lib/utils';
import { TrendingUp, Calendar, Tag, Receipt } from 'lucide-react';

interface Props {
  expenses: Expense[];
}

export default function SummaryCards({ expenses }: Props) {
  const total = getTotalSpending(expenses);
  const monthly = getMonthlySpending(expenses);
  const count = expenses.length;
  const topCategory = getTopCategory(expenses);

  const cards = [
    {
      label: 'Total Spending',
      value: formatCurrency(total),
      sub: `across ${count} expense${count !== 1 ? 's' : ''}`,
      icon: Receipt,
      color: 'text-indigo-600',
      bg: 'bg-indigo-50',
    },
    {
      label: 'This Month',
      value: formatCurrency(monthly),
      sub: new Date().toLocaleString('default', { month: 'long', year: 'numeric' }),
      icon: Calendar,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      label: 'Expenses Logged',
      value: count.toString(),
      sub: 'total transactions',
      icon: TrendingUp,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      label: 'Top Category',
      value: topCategory ? `${CATEGORY_ICONS[topCategory]} ${topCategory}` : '—',
      sub: topCategory ? 'highest spending area' : 'no data yet',
      icon: Tag,
      color: 'text-rose-600',
      bg: 'bg-rose-50',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map(({ label, value, sub, icon: Icon, color, bg }) => (
        <div
          key={label}
          className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex items-start gap-4"
        >
          <div className={`${bg} rounded-xl p-2.5 shrink-0`}>
            <Icon className={`w-5 h-5 ${color}`} />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-0.5">
              {label}
            </p>
            <p className="text-xl font-bold text-slate-800 truncate">{value}</p>
            <p className="text-xs text-slate-400 mt-0.5">{sub}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
