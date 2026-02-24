'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Expense, ExpenseFilters, SortField, SortDirection } from '@/lib/types';
import { CATEGORIES, formatCurrency, formatDate, exportToCSV } from '@/lib/utils';
import CategoryBadge from './CategoryBadge';
import DeleteModal from './DeleteModal';
import {
  Search,
  SlidersHorizontal,
  Download,
  Pencil,
  Trash2,
  ChevronUp,
  ChevronDown,
  X,
  Receipt,
} from 'lucide-react';

interface Props {
  expenses: Expense[];
  onDelete: (id: string) => void;
  showFilters?: boolean;
  limit?: number;
}

const DEFAULT_FILTERS: ExpenseFilters = {
  search: '',
  category: 'All',
  dateFrom: '',
  dateTo: '',
};

export default function ExpenseList({ expenses, onDelete, showFilters = true, limit }: Props) {
  const [filters, setFilters] = useState<ExpenseFilters>(DEFAULT_FILTERS);
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);
  const [showFilterPanel, setShowFilterPanel] = useState(false);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const filtered = useMemo(() => {
    let result = [...expenses];

    if (filters.search.trim()) {
      const q = filters.search.toLowerCase();
      result = result.filter(
        (e) =>
          e.description.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q)
      );
    }

    if (filters.category !== 'All') {
      result = result.filter((e) => e.category === filters.category);
    }

    if (filters.dateFrom) {
      result = result.filter((e) => e.date >= filters.dateFrom);
    }

    if (filters.dateTo) {
      result = result.filter((e) => e.date <= filters.dateTo);
    }

    result.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'date') cmp = a.date.localeCompare(b.date);
      else if (sortField === 'amount') cmp = a.amount - b.amount;
      else if (sortField === 'category') cmp = a.category.localeCompare(b.category);
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return limit ? result.slice(0, limit) : result;
  }, [expenses, filters, sortField, sortDir, limit]);

  const activeFilterCount = [
    filters.category !== 'All',
    !!filters.dateFrom,
    !!filters.dateTo,
  ].filter(Boolean).length;

  const SortIcon = ({ field }: { field: SortField }) =>
    sortField !== field ? null : sortDir === 'asc' ? (
      <ChevronUp size={12} />
    ) : (
      <ChevronDown size={12} />
    );

  return (
    <div className="space-y-4">
      {showFilters && (
        <div className="space-y-3">
          {/* Search + controls row */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search expenses…"
                value={filters.search}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, search: e.target.value }))
                }
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder:text-slate-400"
              />
              {filters.search && (
                <button
                  onClick={() => setFilters((f) => ({ ...f, search: '' }))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <button
              onClick={() => setShowFilterPanel((v) => !v)}
              className={`relative flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                showFilterPanel || activeFilterCount > 0
                  ? 'border-indigo-400 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal size={15} />
              <span className="hidden sm:inline">Filters</span>
              {activeFilterCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] flex items-center justify-center font-bold">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <button
              onClick={() => exportToCSV(filtered)}
              disabled={filtered.length === 0}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 text-sm font-medium hover:bg-slate-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Download size={15} />
              <span className="hidden sm:inline">Export CSV</span>
            </button>
          </div>

          {/* Expandable filter panel */}
          {showFilterPanel && (
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
              {/* Category pills */}
              <div>
                <p className="text-xs font-medium text-slate-500 mb-2 uppercase tracking-wide">
                  Category
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(['All', ...CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setFilters((f) => ({ ...f, category: cat }))}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                        filters.category === cat
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Date range */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-1.5 uppercase tracking-wide">
                    From
                  </p>
                  <input
                    type="date"
                    value={filters.dateFrom}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, dateFrom: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-1.5 uppercase tracking-wide">
                    To
                  </p>
                  <input
                    type="date"
                    value={filters.dateTo}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, dateTo: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Clear filters */}
              {activeFilterCount > 0 && (
                <button
                  onClick={() =>
                    setFilters((f) => ({
                      ...DEFAULT_FILTERS,
                      search: f.search,
                    }))
                  }
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                >
                  Clear filters
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Table header – desktop */}
      {filtered.length > 0 && (
        <div className="hidden sm:grid grid-cols-[1fr_auto_auto_auto] gap-4 px-4 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">
          <button
            onClick={() => handleSort('date')}
            className="flex items-center gap-1 text-left hover:text-slate-600"
          >
            Date & Description <SortIcon field="date" />
          </button>
          <button
            onClick={() => handleSort('category')}
            className="flex items-center gap-1 hover:text-slate-600"
          >
            Category <SortIcon field="category" />
          </button>
          <button
            onClick={() => handleSort('amount')}
            className="flex items-center gap-1 text-right hover:text-slate-600 justify-end"
          >
            Amount <SortIcon field="amount" />
          </button>
          <span>Actions</span>
        </div>
      )}

      {/* Expense rows */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <Receipt className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p className="text-sm font-medium">No expenses found</p>
            <p className="text-xs mt-1">
              {expenses.length === 0
                ? 'Add your first expense to get started'
                : 'Try adjusting your search or filters'}
            </p>
          </div>
        ) : (
          filtered.map((expense) => (
            <div
              key={expense.id}
              className="bg-white border border-slate-100 rounded-xl px-4 py-3.5 hover:border-slate-200 hover:shadow-sm transition-all group"
            >
              {/* Mobile layout */}
              <div className="sm:hidden flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">
                    {expense.description}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <CategoryBadge category={expense.category} size="sm" />
                    <span className="text-xs text-slate-400">
                      {formatDate(expense.date)}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <p className="text-sm font-bold text-slate-800">
                    {formatCurrency(expense.amount)}
                  </p>
                  <div className="flex gap-1">
                    <Link
                      href={`/add?id=${expense.id}`}
                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                    >
                      <Pencil size={13} />
                    </Link>
                    <button
                      onClick={() => setDeleteTarget(expense)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Desktop layout */}
              <div className="hidden sm:grid grid-cols-[1fr_auto_auto_auto] gap-4 items-center">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">
                    {expense.description}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {formatDate(expense.date)}
                  </p>
                </div>
                <CategoryBadge category={expense.category} size="sm" />
                <p className="text-sm font-bold text-slate-800 text-right tabular-nums">
                  {formatCurrency(expense.amount)}
                </p>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Link
                    href={`/add?id=${expense.id}`}
                    className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                  >
                    <Pencil size={14} />
                  </Link>
                  <button
                    onClick={() => setDeleteTarget(expense)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Result count */}
      {filtered.length > 0 && showFilters && (
        <p className="text-xs text-slate-400 text-right">
          Showing {filtered.length} of {expenses.length} expense{expenses.length !== 1 ? 's' : ''}
        </p>
      )}

      <DeleteModal
        open={!!deleteTarget}
        description={deleteTarget?.description ?? ''}
        onConfirm={() => {
          if (deleteTarget) onDelete(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
