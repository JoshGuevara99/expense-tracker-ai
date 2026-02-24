import { format, parseISO, startOfMonth, endOfMonth, isWithinInterval, subMonths } from 'date-fns';
import { Expense, Category } from './types';

export const CATEGORIES: Category[] = [
  'Food',
  'Transportation',
  'Entertainment',
  'Shopping',
  'Bills',
  'Other',
];

export const CATEGORY_COLORS: Record<Category, string> = {
  Food: '#f97316',
  Transportation: '#3b82f6',
  Entertainment: '#8b5cf6',
  Shopping: '#ec4899',
  Bills: '#ef4444',
  Other: '#6b7280',
};

export const CATEGORY_LIGHT_COLORS: Record<Category, string> = {
  Food: '#fff7ed',
  Transportation: '#eff6ff',
  Entertainment: '#f5f3ff',
  Shopping: '#fdf2f8',
  Bills: '#fef2f2',
  Other: '#f9fafb',
};

export const CATEGORY_TEXT_CLASSES: Record<Category, string> = {
  Food: 'text-orange-700 bg-orange-100',
  Transportation: 'text-blue-700 bg-blue-100',
  Entertainment: 'text-violet-700 bg-violet-100',
  Shopping: 'text-pink-700 bg-pink-100',
  Bills: 'text-red-700 bg-red-100',
  Other: 'text-gray-600 bg-gray-100',
};

export const CATEGORY_ICONS: Record<Category, string> = {
  Food: '🍽️',
  Transportation: '🚗',
  Entertainment: '🎬',
  Shopping: '🛍️',
  Bills: '💡',
  Other: '📦',
};

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  try {
    return format(parseISO(dateStr), 'MMM d, yyyy');
  } catch {
    return dateStr;
  }
}

export function formatShortDate(dateStr: string): string {
  try {
    return format(parseISO(dateStr), 'MMM d');
  } catch {
    return dateStr;
  }
}

export function getTotalSpending(expenses: Expense[]): number {
  return expenses.reduce((sum, e) => sum + e.amount, 0);
}

export function getMonthlySpending(expenses: Expense[], date: Date = new Date()): number {
  const start = startOfMonth(date);
  const end = endOfMonth(date);
  return expenses
    .filter((e) => {
      try {
        return isWithinInterval(parseISO(e.date), { start, end });
      } catch {
        return false;
      }
    })
    .reduce((sum, e) => sum + e.amount, 0);
}

export function getSpendingByCategory(expenses: Expense[]): { category: string; amount: number; color: string }[] {
  const map: Record<string, number> = {};
  expenses.forEach((e) => {
    map[e.category] = (map[e.category] || 0) + e.amount;
  });
  return Object.entries(map)
    .map(([category, amount]) => ({
      category,
      amount,
      color: CATEGORY_COLORS[category as Category] ?? '#6b7280',
    }))
    .sort((a, b) => b.amount - a.amount);
}

export function getMonthlyTrend(expenses: Expense[], monthCount = 6): { month: string; amount: number }[] {
  const now = new Date();
  return Array.from({ length: monthCount }, (_, i) => {
    const d = subMonths(now, monthCount - 1 - i);
    return {
      month: format(d, 'MMM yy'),
      amount: getMonthlySpending(expenses, d),
    };
  });
}

export function getTopCategory(expenses: Expense[]): Category | null {
  if (!expenses.length) return null;
  const map: Record<string, number> = {};
  expenses.forEach((e) => {
    map[e.category] = (map[e.category] || 0) + e.amount;
  });
  return Object.entries(map).sort((a, b) => b[1] - a[1])[0][0] as Category;
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function exportToCSV(expenses: Expense[]): void {
  const headers = ['Date', 'Description', 'Category', 'Amount (USD)'];
  const rows = expenses.map((e) => [
    e.date,
    `"${e.description.replace(/"/g, '""')}"`,
    e.category,
    e.amount.toFixed(2),
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `expenses-${format(new Date(), 'yyyy-MM-dd')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function getSampleExpenses(): Omit<Expense, 'id' | 'createdAt'>[] {
  const today = new Date();
  const d = (offset: number) =>
    format(
      new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset),
      'yyyy-MM-dd'
    );

  return [
    { date: d(0), amount: 12.50, category: 'Food', description: 'Coffee and breakfast' },
    { date: d(1), amount: 45.00, category: 'Transportation', description: 'Uber rides this week' },
    { date: d(1), amount: 28.75, category: 'Food', description: 'Grocery run' },
    { date: d(2), amount: 15.99, category: 'Entertainment', description: 'Netflix subscription' },
    { date: d(3), amount: 89.99, category: 'Shopping', description: 'New shoes' },
    { date: d(4), amount: 120.00, category: 'Bills', description: 'Electric bill' },
    { date: d(5), amount: 32.00, category: 'Food', description: 'Dinner with friends' },
    { date: d(7), amount: 25.00, category: 'Transportation', description: 'Gas station fill-up' },
    { date: d(8), amount: 9.99, category: 'Entertainment', description: 'Spotify premium' },
    { date: d(10), amount: 55.20, category: 'Shopping', description: 'Clothing store' },
    { date: d(12), amount: 18.50, category: 'Food', description: 'Lunch at cafe' },
    { date: d(14), amount: 200.00, category: 'Bills', description: 'Internet + phone bill' },
    { date: d(15), amount: 40.00, category: 'Food', description: 'Weekly groceries' },
    { date: d(16), amount: 60.00, category: 'Entertainment', description: 'Movie night + popcorn' },
    { date: d(18), amount: 15.00, category: 'Transportation', description: 'Parking fees' },
    { date: d(20), amount: 135.00, category: 'Shopping', description: 'Home goods' },
    { date: d(22), amount: 22.00, category: 'Food', description: 'Fast food and drinks' },
    { date: d(25), amount: 75.00, category: 'Bills', description: 'Water and gas bill' },
    { date: d(28), amount: 50.00, category: 'Other', description: 'Birthday gift' },
    { date: d(30), amount: 38.00, category: 'Food', description: 'Restaurant dinner' },
  ];
}
