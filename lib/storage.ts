import { Expense } from './types';

const STORAGE_KEY = 'expense-tracker-v1';

export function getExpenses(): Expense[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Expense[]) : [];
  } catch {
    return [];
  }
}

export function saveExpenses(expenses: Expense[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

export function addExpense(expense: Expense): void {
  const expenses = getExpenses();
  saveExpenses([expense, ...expenses]);
}

export function updateExpense(id: string, updates: Partial<Omit<Expense, 'id' | 'createdAt'>>): void {
  const expenses = getExpenses();
  saveExpenses(expenses.map((e) => (e.id === id ? { ...e, ...updates } : e)));
}

export function deleteExpense(id: string): void {
  saveExpenses(getExpenses().filter((e) => e.id !== id));
}

export function getExpenseById(id: string): Expense | undefined {
  return getExpenses().find((e) => e.id === id);
}
