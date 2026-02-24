'use client';

import { useState, useMemo } from 'react';
import {
  X, Download, FileSpreadsheet, FileJson, FileText,
  Calendar, ChevronDown, ChevronUp, Loader2, AlertCircle,
} from 'lucide-react';
import { Expense, Category } from '@/lib/types';
import {
  CATEGORIES, CATEGORY_TEXT_CLASSES, CATEGORY_ICONS,
  formatCurrency, formatDate,
} from '@/lib/utils';

type ExportFormat = 'csv' | 'json' | 'pdf';

interface ExportModalProps {
  expenses: Expense[];
  onClose: () => void;
}

// ─── helpers ────────────────────────────────────────────────────────────────

function downloadBlob(content: string, mimeType: string, filename: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function buildPDFHtml(expenses: Expense[], title: string): string {
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const rows = expenses
    .map(
      (e) => `
    <tr>
      <td>${e.date}</td>
      <td>${e.category}</td>
      <td class="num">$${e.amount.toFixed(2)}</td>
      <td>${e.description.replace(/</g, '&lt;')}</td>
    </tr>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html><head>
  <meta charset="utf-8"><title>${title}</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:-apple-system,Arial,sans-serif;color:#1e293b;padding:40px;font-size:13px}
    h1{font-size:20px;font-weight:700;margin-bottom:4px}
    .meta{color:#64748b;font-size:12px;margin-bottom:24px}
    table{width:100%;border-collapse:collapse}
    thead th{background:#4f46e5;color:#fff;padding:9px 12px;text-align:left;font-weight:600}
    thead th.num{text-align:right}
    tbody tr:nth-child(even){background:#f8fafc}
    tbody td{padding:8px 12px;border-bottom:1px solid #e2e8f0}
    td.num{text-align:right;font-variant-numeric:tabular-nums}
    tfoot td{padding:9px 12px;font-weight:700;border-top:2px solid #e2e8f0}
    @media print{body{padding:0}}
  </style>
</head><body>
  <h1>Expense Report</h1>
  <p class="meta">Generated ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })} &bull; ${expenses.length} records</p>
  <table>
    <thead><tr><th>Date</th><th>Category</th><th class="num">Amount</th><th>Description</th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr><td colspan="2">Total</td><td class="num">$${total.toFixed(2)}</td><td></td></tr></tfoot>
  </table>
</body></html>`;
}

// ─── format card config ──────────────────────────────────────────────────────

const FORMATS: {
  id: ExportFormat;
  label: string;
  desc: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'csv',
    label: 'CSV',
    desc: 'Spreadsheet compatible',
    icon: <FileSpreadsheet size={18} />,
  },
  {
    id: 'json',
    label: 'JSON',
    desc: 'Structured data',
    icon: <FileJson size={18} />,
  },
  {
    id: 'pdf',
    label: 'PDF',
    desc: 'Print-ready report',
    icon: <FileText size={18} />,
  },
];

// ─── component ───────────────────────────────────────────────────────────────

export default function ExportModal({ expenses, onClose }: ExportModalProps) {
  const [format, setFormat] = useState<ExportFormat>('csv');
  const [filename, setFilename] = useState('expenses');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<Set<Category>>(
    new Set(CATEGORIES),
  );
  const [isExporting, setIsExporting] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  // ── filtered data ──────────────────────────────────────────────────────────

  const filteredExpenses = useMemo(() => {
    return expenses
      .filter((e) => {
        if (dateFrom && e.date < dateFrom) return false;
        if (dateTo && e.date > dateTo) return false;
        if (!selectedCategories.has(e.category)) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [expenses, dateFrom, dateTo, selectedCategories]);

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((s, e) => s + e.amount, 0),
    [filteredExpenses],
  );

  // ── category helpers ───────────────────────────────────────────────────────

  const toggleCategory = (cat: Category) => {
    setSelectedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  // ── export ─────────────────────────────────────────────────────────────────

  const handleExport = async () => {
    if (!filteredExpenses.length) return;
    setIsExporting(true);
    await new Promise((r) => setTimeout(r, 700));

    const name = filename.trim() || 'expenses';

    if (format === 'csv') {
      const header = 'Date,Category,Amount,Description';
      const rows = filteredExpenses.map(
        (e) =>
          `${e.date},${e.category},${e.amount.toFixed(2)},"${e.description.replace(/"/g, '""')}"`,
      );
      downloadBlob([header, ...rows].join('\n'), 'text/csv', `${name}.csv`);
      onClose();
    } else if (format === 'json') {
      const payload = {
        exportedAt: new Date().toISOString(),
        count: filteredExpenses.length,
        totalAmount: filteredTotal,
        expenses: filteredExpenses.map(
          ({ id, date, category, amount, description, createdAt }) => ({
            id,
            date,
            category,
            amount,
            description,
            createdAt,
          }),
        ),
      };
      downloadBlob(
        JSON.stringify(payload, null, 2),
        'application/json',
        `${name}.json`,
      );
      onClose();
    } else {
      const html = buildPDFHtml(filteredExpenses, name);
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const win = window.open(url, '_blank');
      if (win) {
        win.addEventListener('load', () => {
          win.print();
          URL.revokeObjectURL(url);
        });
      }
      onClose();
    }

    setIsExporting(false);
  };

  // ── render ─────────────────────────────────────────────────────────────────

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Dialog */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">

        {/* ── Header ── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
          <div>
            <h2 className="text-base font-bold text-slate-800">Export Data</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {expenses.length} total records available
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* ── Body (scrollable) ── */}
        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-6">

          {/* Format */}
          <section>
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
              Format
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {FORMATS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFormat(f.id)}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all ${
                    format === f.id
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {f.icon}
                  <span className="text-sm font-semibold">{f.label}</span>
                  <span className="text-[10px] text-center leading-tight opacity-70">
                    {f.desc}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Date Range */}
          <section>
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
              Date Range
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'From', value: dateFrom, onChange: setDateFrom },
                { label: 'To', value: dateTo, onChange: setDateTo },
              ].map(({ label, value, onChange }) => (
                <div key={label}>
                  <label className="block text-xs text-slate-500 mb-1.5">
                    {label}
                  </label>
                  <div className="relative">
                    <Calendar
                      size={13}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <input
                      type="date"
                      value={value}
                      onChange={(e) => onChange(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Categories */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Categories
              </h3>
              <div className="flex items-center gap-2 text-xs font-medium">
                <button
                  onClick={() => setSelectedCategories(new Set(CATEGORIES))}
                  className="text-indigo-600 hover:text-indigo-800 transition-colors"
                >
                  All
                </button>
                <span className="text-slate-300">·</span>
                <button
                  onClick={() => setSelectedCategories(new Set())}
                  className="text-slate-400 hover:text-slate-600 transition-colors"
                >
                  None
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => toggleCategory(cat)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                    selectedCategories.has(cat)
                      ? `${CATEGORY_TEXT_CLASSES[cat]} border-transparent`
                      : 'text-slate-400 bg-transparent border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <span>{CATEGORY_ICONS[cat]}</span>
                  {cat}
                </button>
              ))}
            </div>
          </section>

          {/* Filename */}
          <section>
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
              Filename
            </h3>
            <div className="flex">
              <input
                type="text"
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                placeholder="expenses"
                className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <span className="px-3 py-2 text-sm text-slate-500 bg-slate-100 border border-l-0 border-slate-200 rounded-r-lg font-mono select-none">
                .{format}
              </span>
            </div>
          </section>

          {/* Summary */}
          <section
            className={`rounded-xl p-4 ${
              filteredExpenses.length > 0 ? 'bg-indigo-50' : 'bg-amber-50'
            }`}
          >
            {filteredExpenses.length > 0 ? (
              <div className="flex items-center justify-between text-sm">
                <span className="text-indigo-700 font-medium">
                  {filteredExpenses.length}{' '}
                  {filteredExpenses.length === 1 ? 'record' : 'records'} selected
                </span>
                <span className="text-indigo-600 font-semibold tabular-nums">
                  {formatCurrency(filteredTotal)} total
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-amber-700 text-sm">
                <AlertCircle size={15} />
                <span>No records match the current filters</span>
              </div>
            )}
          </section>

          {/* Preview */}
          {filteredExpenses.length > 0 && (
            <section>
              <button
                onClick={() => setPreviewOpen((p) => !p)}
                className="flex items-center justify-between w-full text-xs font-semibold text-slate-500 uppercase tracking-wide hover:text-slate-700 transition-colors"
              >
                <span>
                  Preview — {Math.min(filteredExpenses.length, 5)} of{' '}
                  {filteredExpenses.length} rows
                </span>
                {previewOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>

              {previewOpen && (
                <div className="mt-3 rounded-xl border border-slate-200 overflow-hidden text-xs">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500">
                        <th className="px-3 py-2 text-left font-medium">Date</th>
                        <th className="px-3 py-2 text-left font-medium">Category</th>
                        <th className="px-3 py-2 text-right font-medium">Amount</th>
                        <th className="px-3 py-2 text-left font-medium">Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredExpenses.slice(0, 5).map((e, i) => (
                        <tr
                          key={e.id}
                          className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}
                        >
                          <td className="px-3 py-2 text-slate-600 whitespace-nowrap">
                            {formatDate(e.date)}
                          </td>
                          <td className="px-3 py-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${CATEGORY_TEXT_CLASSES[e.category]}`}
                            >
                              {e.category}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-right font-medium text-slate-700 tabular-nums">
                            {formatCurrency(e.amount)}
                          </td>
                          <td className="px-3 py-2 text-slate-500 truncate max-w-[130px]">
                            {e.description}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredExpenses.length > 5 && (
                    <div className="px-3 py-2.5 text-center text-slate-400 bg-slate-50 border-t border-slate-200">
                      + {filteredExpenses.length - 5} more rows
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleExport}
            disabled={filteredExpenses.length === 0 || isExporting}
            className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl shadow-sm transition-colors"
          >
            {isExporting ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Exporting…
              </>
            ) : (
              <>
                <Download size={15} />
                {filteredExpenses.length > 0
                  ? `Export ${filteredExpenses.length} ${filteredExpenses.length === 1 ? 'Record' : 'Records'}`
                  : 'Export'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
