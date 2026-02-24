'use client';

import { useState, useEffect, useCallback } from 'react';
import { Expense } from './types';
import {
  getExpenses,
  addExpense,
  updateExpense,
  deleteExpense,
  saveExpenses,
} from './storage';
import { generateId, getSampleExpenses } from './utils';

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setExpenses(getExpenses());
  }, []);

  useEffect(() => {
    refresh();
    setLoading(false);
  }, [refresh]);

  const add = useCallback(
    (data: Omit<Expense, 'id' | 'createdAt'>) => {
      const expense: Expense = {
        ...data,
        id: generateId(),
        createdAt: new Date().toISOString(),
      };
      addExpense(expense);
      refresh();
      return expense;
    },
    [refresh]
  );

  const update = useCallback(
    (id: string, data: Partial<Omit<Expense, 'id' | 'createdAt'>>) => {
      updateExpense(id, data);
      refresh();
    },
    [refresh]
  );

  const remove = useCallback(
    (id: string) => {
      deleteExpense(id);
      refresh();
    },
    [refresh]
  );

  const seedSampleData = useCallback(() => {
    const samples = getSampleExpenses().map((s) => ({
      ...s,
      id: generateId(),
      createdAt: new Date().toISOString(),
    }));
    saveExpenses(samples);
    refresh();
  }, [refresh]);

  const clearAll = useCallback(() => {
    saveExpenses([]);
    refresh();
  }, [refresh]);

  return { expenses, loading, add, update, remove, seedSampleData, clearAll, refresh };
}
