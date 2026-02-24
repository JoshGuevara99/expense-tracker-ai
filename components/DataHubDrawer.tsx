'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X, Mail, Link2, Calendar, Clock, Check, Copy,
  Cloud, RefreshCw, Share2, Download, FileText, FileJson,
  Loader2, BarChart2, PieChart, Printer, Bell,
  ToggleLeft, ToggleRight, ExternalLink, Zap, Receipt,
  Layers,
} from 'lucide-react';
import {
  format, parseISO, startOfMonth, endOfMonth,
  isWithinInterval, subDays, formatDistanceToNow, nextDay,
} from 'date-fns';
import { Expense } from '@/lib/types';
import { getSpendingByCategory } from '@/lib/utils';

// ─── Types ───────────────────────────────────────────────────────────────────

type TabId = 'templates' | 'share' | 'integrations' | 'schedule' | 'history';
type ExportFormat = 'CSV' | 'JSON' | 'PDF';
type IntegrationId = 'google-sheets' | 'dropbox' | 'onedrive' | 'notion' | 'slack';
type ConnectionStatus = 'disconnected' | 'connecting' | 'connected';
type ScheduleFrequency = 'Daily' | 'Weekly' | 'Monthly';
type ScheduleDelivery = 'Download' | 'Email' | 'Google Sheets';

interface Integration {
  id: IntegrationId;
  name: string;
  letter: string;
  avatarBg: string;
  description: string;
  status: ConnectionStatus;
  lastSynced: string | null;
  syncing: boolean;
}

interface ScheduleConfig {
  enabled: boolean;
  frequency: ScheduleFrequency;
  format: ExportFormat;
  delivery: ScheduleDelivery;
  time: string;
}

interface HistoryEntry {
  id: string;
  templateId: string;
  templateName: string;
  format: ExportFormat;
  recordCount: number;
  fileSizeKb: number;
  destination: string;
  exportedAt: string;
}

interface DataHubDrawerProps {
  expenses: Expense[];
  onClose: () => void;
}

// ─── Static config ────────────────────────────────────────────────────────────

type IconComponent = React.ComponentType<{ size?: number; className?: string }>;

const TABS: { id: TabId; label: string; Icon: IconComponent }[] = [
  { id: 'templates',    label: 'Templates', Icon: Layers   },
  { id: 'share',        label: 'Share',     Icon: Share2   },
  { id: 'integrations', label: 'Connect',   Icon: Cloud    },
  { id: 'schedule',     label: 'Schedule',  Icon: Calendar },
  { id: 'history',      label: 'History',   Icon: Clock    },
];

const TEMPLATE_DEFS = [
  { id: 'tax-report',        name: 'Tax Report',        desc: 'All expenses by date — ready for your accountant', format: 'CSV'  as ExportFormat, badge: 'Popular' as const, Icon: Receipt  as IconComponent, iconColor: 'text-emerald-600', iconBg: 'bg-emerald-50' },
  { id: 'monthly-summary',   name: 'Monthly Summary',   desc: 'Current month with subtotals per category',        format: 'CSV'  as ExportFormat, badge: null,              Icon: BarChart2 as IconComponent, iconColor: 'text-blue-600',    iconBg: 'bg-blue-50'    },
  { id: 'category-analysis', name: 'Category Analysis', desc: 'Grouped by category with % of total spend',        format: 'CSV'  as ExportFormat, badge: null,              Icon: PieChart  as IconComponent, iconColor: 'text-violet-600',  iconBg: 'bg-violet-50'  },
  { id: 'expense-audit',     name: 'Expense Audit',     desc: 'Ranked by amount — surface your biggest spends',   format: 'JSON' as ExportFormat, badge: 'New'     as const, Icon: FileJson  as IconComponent, iconColor: 'text-orange-600',  iconBg: 'bg-orange-50'  },
  { id: 'annual-overview',   name: 'Annual Overview',   desc: 'Last 365 days formatted for printing',             format: 'PDF'  as ExportFormat, badge: null,              Icon: Printer   as IconComponent, iconColor: 'text-rose-600',    iconBg: 'bg-rose-50'    },
];

const INTEGRATIONS_META: Array<{ id: IntegrationId; name: string; letter: string; avatarBg: string; description: string }> = [
  { id: 'google-sheets', name: 'Google Sheets', letter: 'G', avatarBg: 'bg-green-500',  description: 'Auto-sync to a live spreadsheet'   },
  { id: 'dropbox',       name: 'Dropbox',       letter: 'D', avatarBg: 'bg-blue-600',   description: 'Save exports to your Dropbox'      },
  { id: 'onedrive',      name: 'OneDrive',      letter: 'O', avatarBg: 'bg-sky-600',    description: 'Microsoft OneDrive storage'         },
  { id: 'notion',        name: 'Notion',        letter: 'N', avatarBg: 'bg-slate-800',  description: 'Push data to a Notion database'     },
  { id: 'slack',         name: 'Slack',         letter: 'S', avatarBg: 'bg-purple-600', description: 'Weekly digest to a Slack channel'  },
];

// ─── Storage helpers ──────────────────────────────────────────────────────────

function loadStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch { return fallback; }
}

function saveStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota exceeded */ }
}

// ─── Download helper ──────────────────────────────────────────────────────────

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─── Token generator ──────────────────────────────────────────────────────────

function generateToken(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let bytes: Uint8Array;
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    bytes = crypto.getRandomValues(new Uint8Array(6));
  } else {
    bytes = new Uint8Array(Array.from({ length: 6 }, () => Math.floor(Math.random() * 256)));
  }
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

// ─── Relative time ────────────────────────────────────────────────────────────

function relTime(iso: string): string {
  try { return formatDistanceToNow(parseISO(iso), { addSuffix: true }); }
  catch { return 'some time ago'; }
}

// ─── Next run preview ─────────────────────────────────────────────────────────

function computeNextRun(cfg: ScheduleConfig): string {
  const [h, m] = cfg.time.split(':').map(Number);
  const now = new Date();
  let base: Date;
  if (cfg.frequency === 'Daily') {
    base = new Date(now);
    base.setDate(base.getDate() + 1);
  } else if (cfg.frequency === 'Weekly') {
    base = nextDay(now, 1); // next Monday
  } else {
    base = new Date(now.getFullYear(), now.getMonth() + 1, 1); // first of next month
  }
  base.setHours(h, m, 0, 0);
  return format(base, "EEEE, MMM d 'at' h:mm a");
}

// ─── Mock history ─────────────────────────────────────────────────────────────

function getMockHistory(): HistoryEntry[] {
  const now = new Date();
  return [
    { id: 'mock-1', templateId: 'tax-report',        templateName: 'Tax Report',        format: 'CSV',  recordCount: 47,  fileSizeKb: 8,  destination: 'Download',      exportedAt: subDays(now, 3).toISOString()  },
    { id: 'mock-2', templateId: 'monthly-summary',   templateName: 'Monthly Summary',   format: 'CSV',  recordCount: 12,  fileSizeKb: 3,  destination: 'Google Sheets', exportedAt: subDays(now, 7).toISOString()  },
    { id: 'mock-3', templateId: 'expense-audit',     templateName: 'Expense Audit',     format: 'JSON', recordCount: 47,  fileSizeKb: 22, destination: 'Download',      exportedAt: subDays(now, 14).toISOString() },
    { id: 'mock-4', templateId: 'annual-overview',   templateName: 'Annual Overview',   format: 'PDF',  recordCount: 156, fileSizeKb: 45, destination: 'Download',      exportedAt: subDays(now, 30).toISOString() },
  ];
}

// ─── Export functions (pure, no side effects except download/print) ────────────

function runTaxReport(expenses: Expense[]): void {
  const sorted = [...expenses].sort((a, b) => a.date.localeCompare(b.date));
  const rows = sorted.map(e => `${e.date},"${e.description.replace(/"/g, '""')}",${e.category},${e.amount.toFixed(2)}`);
  const csv = ['Date,Description,Category,Amount', ...rows].join('\n');
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `tax-report-${format(new Date(), 'yyyy')}.csv`);
}

function runMonthlySummary(expenses: Expense[]): void {
  const now = new Date();
  const monthExp = expenses
    .filter(e => { try { return isWithinInterval(parseISO(e.date), { start: startOfMonth(now), end: endOfMonth(now) }); } catch { return false; } })
    .sort((a, b) => a.category.localeCompare(b.category) || a.date.localeCompare(b.date));

  const lines: string[] = ['Date,Description,Category,Amount'];
  const totals = new Map<string, number>();
  for (const e of monthExp) {
    lines.push(`${e.date},"${e.description.replace(/"/g, '""')}",${e.category},${e.amount.toFixed(2)}`);
    totals.set(e.category, (totals.get(e.category) ?? 0) + e.amount);
  }
  lines.push('');
  for (const [cat, total] of totals) lines.push(`,"${cat} Subtotal",,${total.toFixed(2)}`);
  lines.push(`,"MONTH TOTAL",,${monthExp.reduce((s, e) => s + e.amount, 0).toFixed(2)}`);

  triggerDownload(new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' }), `monthly-summary-${format(now, 'yyyy-MM')}.csv`);
}

function runCategoryAnalysis(expenses: Expense[]): void {
  const byCategory = getSpendingByCategory(expenses);
  const total = byCategory.reduce((s, c) => s + c.amount, 0);
  const rows = byCategory.map(c => `${c.category},${c.amount.toFixed(2)},${total > 0 ? ((c.amount / total) * 100).toFixed(1) : 0}%`);
  const csv = ['Category,Amount,Percentage', ...rows, `Total,${total.toFixed(2)},100%`].join('\n');
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `category-analysis-${format(new Date(), 'yyyy-MM-dd')}.csv`);
}

function runExpenseAudit(expenses: Expense[]): void {
  const sorted = [...expenses].sort((a, b) => b.amount - a.amount);
  const payload = {
    reportType: 'Expense Audit',
    exportedAt: new Date().toISOString(),
    recordCount: sorted.length,
    totalAmount: sorted.reduce((s, e) => s + e.amount, 0),
    expenses: sorted,
  };
  triggerDownload(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), `expense-audit-${format(new Date(), 'yyyy-MM-dd')}.json`);
}

function runAnnualOverview(expenses: Expense[], pdfWin: Window | null): void {
  if (!pdfWin) return;
  const cutoff = subDays(new Date(), 365);
  const yearExp = expenses
    .filter(e => { try { return parseISO(e.date) >= cutoff; } catch { return false; } })
    .sort((a, b) => a.date.localeCompare(b.date));

  const total = yearExp.reduce((s, e) => s + e.amount, 0);
  const rows = yearExp.map(e => `
    <tr>
      <td>${e.date}</td><td>${e.category}</td>
      <td class="r">$${e.amount.toFixed(2)}</td>
      <td>${e.description.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</td>
    </tr>`).join('');

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Annual Overview ${format(new Date(),'yyyy')}</title>
    <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:-apple-system,Arial,sans-serif;color:#1e293b;padding:32px;font-size:13px}
    h1{font-size:20px;font-weight:700;margin-bottom:4px}.meta{color:#64748b;font-size:12px;margin-bottom:24px}
    table{width:100%;border-collapse:collapse}thead th{background:#4f46e5;color:#fff;padding:8px 12px;text-align:left;font-weight:600}
    thead th.r{text-align:right}tbody tr:nth-child(even){background:#f8fafc}tbody td{padding:7px 12px;border-bottom:1px solid #e2e8f0}
    td.r{text-align:right;font-variant-numeric:tabular-nums}tfoot td{padding:8px 12px;font-weight:700;border-top:2px solid #e2e8f0}
    tfoot td.r{text-align:right}@media print{body{padding:0}}</style>
    </head><body>
    <h1>Annual Overview — ${format(new Date(), 'yyyy')}</h1>
    <p class="meta">Generated ${format(new Date(), "MMMM d, yyyy")} &bull; ${yearExp.length} records &bull; Total: $${total.toFixed(2)}</p>
    <table>
      <thead><tr><th>Date</th><th>Category</th><th class="r">Amount</th><th>Description</th></tr></thead>
      <tbody>${rows}</tbody>
      <tfoot><tr><td colspan="2">Total (${yearExp.length} records)</td><td class="r">$${total.toFixed(2)}</td><td></td></tr></tfoot>
    </table></body></html>`;

  pdfWin.document.write(html);
  pdfWin.document.close();
  pdfWin.focus();
  pdfWin.print();
}

// ─── QR Code SVG ──────────────────────────────────────────────────────────────

function QRCodeSVG({ url, size }: { url: string; size: number }) {
  const G = 21;

  // Seed from url
  let seed = 0;
  for (let i = 0; i < url.length; i++) seed = (Math.imul(seed, 31) + url.charCodeAt(i)) | 0;
  seed = Math.abs(seed) || 1;

  // LCG
  let lcg = seed >>> 0;
  const next = () => { lcg = (Math.imul(1664525, lcg) + 1013904223) >>> 0; return lcg; };

  // Grid
  const grid: boolean[][] = Array.from({ length: G }, () => new Array<boolean>(G).fill(false));

  // Finder zone guard
  const isFZ = (r: number, c: number) => (r <= 7 && c <= 7) || (r <= 7 && c >= 13) || (r >= 13 && c <= 7);

  // Fill data cells (always advance LCG for each cell to keep determinism)
  for (let r = 0; r < G; r++)
    for (let c = 0; c < G; c++) {
      const v = next();
      if (!isFZ(r, c)) grid[r][c] = v % 3 !== 0;
    }

  // Stamp a 7×7 finder pattern
  const stamp = (sr: number, sc: number) => {
    for (let dr = 0; dr < 7; dr++)
      for (let dc = 0; dc < 7; dc++) {
        const edge   = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const center = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        grid[sr + dr][sc + dc] = edge || center;
      }
  };
  stamp(0, 0); stamp(0, 14); stamp(14, 0);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${G} ${G}`} xmlns="http://www.w3.org/2000/svg">
      <rect width={G} height={G} fill="white" />
      {grid.flatMap((row, r) =>
        row.map((on, c) => on ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#1e293b" /> : null)
      )}
    </svg>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function DataHubDrawer({ expenses, onClose }: DataHubDrawerProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [visible,   setVisible]   = useState(false);

  const [activeTab, setActiveTab] = useState<TabId>('templates');
  const [templateLoading, setTemplateLoading] = useState<Record<string, null | 'loading' | 'done'>>({});

  // Share
  const [token,       setToken]       = useState('');
  const [copied,      setCopied]      = useState(false);
  const [shareEmail,  setShareEmail]  = useState('');
  const [emailState,  setEmailState]  = useState<'idle' | 'sending' | 'sent'>('idle');

  // Integrations
  const [integrations, setIntegrations] = useState<Integration[]>([]);

  // Schedule
  const [schedule, setSchedule] = useState<ScheduleConfig>({
    enabled: false, frequency: 'Weekly', format: 'CSV', delivery: 'Download', time: '09:00',
  });

  // History
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  // ── Init ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    setIsMounted(true);
    const frame = requestAnimationFrame(() => setVisible(true));

    // token
    setToken(generateToken());

    // integrations
    const saved = loadStorage<Partial<Record<IntegrationId, { status: ConnectionStatus; lastSynced: string | null }>>>('sw-integrations', {});
    setIntegrations(
      INTEGRATIONS_META.map(meta => ({
        ...meta,
        status: saved[meta.id]?.status ?? 'disconnected',
        lastSynced: saved[meta.id]?.lastSynced ?? null,
        syncing: false,
      }))
    );

    // schedule
    const savedSchedule = loadStorage<ScheduleConfig | null>('sw-schedule', null);
    if (savedSchedule) setSchedule(savedSchedule);

    // history
    const savedHistory = loadStorage<HistoryEntry[] | null>('sw-history', null);
    setHistory(savedHistory?.length ? savedHistory : getMockHistory());

    return () => cancelAnimationFrame(frame);
  }, []);

  // escape key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  // ── Handlers ──────────────────────────────────────────────────────────────

  async function handleExportTemplate(templateId: string) {
    if (!expenses.length) return;
    const tDef = TEMPLATE_DEFS.find(t => t.id === templateId);
    if (!tDef) return;

    // PDF: open window BEFORE any await to avoid pop-up blockers
    let pdfWin: Window | null = null;
    if (tDef.format === 'PDF') pdfWin = window.open('', '_blank');

    setTemplateLoading(prev => ({ ...prev, [templateId]: 'loading' }));
    await new Promise(r => setTimeout(r, 1400));

    switch (templateId) {
      case 'tax-report':        runTaxReport(expenses);              break;
      case 'monthly-summary':   runMonthlySummary(expenses);         break;
      case 'category-analysis': runCategoryAnalysis(expenses);       break;
      case 'expense-audit':     runExpenseAudit(expenses);           break;
      case 'annual-overview':   runAnnualOverview(expenses, pdfWin); break;
    }

    setTemplateLoading(prev => ({ ...prev, [templateId]: 'done' }));
    addToHistory(templateId);
    setTimeout(() => setTemplateLoading(prev => ({ ...prev, [templateId]: null })), 2000);
  }

  function handleCopyLink() {
    navigator.clipboard.writeText(`https://app.spendwise.io/s/${token}`).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleSendEmail() {
    if (!shareEmail || emailState !== 'idle') return;
    setEmailState('sending');
    await new Promise(r => setTimeout(r, 1200));
    setEmailState('sent');
  }

  async function handleConnect(id: IntegrationId) {
    updateIntegration(id, { status: 'connecting' });
    await new Promise(r => setTimeout(r, 2000));
    updateIntegration(id, { status: 'connected' });
    persistIntegration(id, { status: 'connected', lastSynced: null });
  }

  async function handleSync(id: IntegrationId) {
    setIntegrations(prev => prev.map(i => i.id === id ? { ...i, syncing: true } : i));
    await new Promise(r => setTimeout(r, 1500));
    const now = new Date().toISOString();
    updateIntegration(id, { syncing: false, lastSynced: now });
    persistIntegration(id, { status: 'connected', lastSynced: now });
  }

  function handleDisconnect(id: IntegrationId) {
    updateIntegration(id, { status: 'disconnected', lastSynced: null });
    const saved = loadStorage<Partial<Record<IntegrationId, unknown>>>('sw-integrations', {});
    const { [id]: _, ...rest } = saved;
    saveStorage('sw-integrations', rest);
  }

  function updateSchedule<K extends keyof ScheduleConfig>(key: K, value: ScheduleConfig[K]) {
    setSchedule(prev => {
      const next = { ...prev, [key]: value };
      saveStorage('sw-schedule', next);
      return next;
    });
  }

  function addToHistory(templateId: string, destination = 'Download') {
    const tDef = TEMPLATE_DEFS.find(t => t.id === templateId);
    if (!tDef) return;
    const entry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      templateId,
      templateName: tDef.name,
      format: tDef.format,
      recordCount: expenses.length,
      fileSizeKb: Math.max(1, Math.round(expenses.length * 0.15)),
      destination,
      exportedAt: new Date().toISOString(),
    };
    setHistory(prev => {
      const next = [entry, ...prev].slice(0, 30);
      saveStorage('sw-history', next);
      return next;
    });
  }

  async function handleRedownload(entry: HistoryEntry) {
    await handleExportTemplate(entry.templateId);
  }

  // ── Integration helpers ───────────────────────────────────────────────────

  function updateIntegration(id: IntegrationId, patch: Partial<Integration>) {
    setIntegrations(prev => prev.map(i => i.id === id ? { ...i, ...patch } : i));
  }

  function persistIntegration(id: IntegrationId, data: { status: ConnectionStatus; lastSynced: string | null }) {
    const saved = loadStorage<Partial<Record<IntegrationId, unknown>>>('sw-integrations', {});
    saveStorage('sw-integrations', { ...saved, [id]: data });
  }

  // ── Render ────────────────────────────────────────────────────────────────

  if (!isMounted) return null;

  const shareUrl = `https://app.spendwise.io/s/${token}`;

  const panel = (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm transition-opacity duration-300 ${visible ? 'opacity-100' : 'opacity-0'}`}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Data Hub"
        onClick={e => e.stopPropagation()}
        className={`fixed top-0 right-0 z-50 h-[100dvh] w-full sm:w-[460px] bg-white flex flex-col shadow-2xl transition-transform duration-300 ease-out ${visible ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* ── Gradient header ── */}
        <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-5 pt-5 pb-0 shrink-0">
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs text-indigo-200 font-medium">Live sync</span>
              </div>
              <h2 className="text-xl font-bold text-white">Data Hub</h2>
              <p className="text-sm text-indigo-200 mt-0.5">{expenses.length} records available</p>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-white/70 hover:text-white transition-colors rounded-lg hover:bg-white/10 mt-1"
            >
              <X size={20} />
            </button>
          </div>

          {/* Tab bar */}
          <div className="flex gap-1 bg-indigo-900/30 rounded-t-xl p-1">
            {TABS.map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex-1 flex flex-col items-center gap-1 py-2 rounded-lg text-[10px] font-semibold transition-all ${
                  activeTab === id
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-indigo-200 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon size={13} />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Scrollable content ── */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5">

          {/* ══ Templates ══ */}
          {activeTab === 'templates' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500 mb-4">
                One-click exports for common use cases. Each template is purpose-built with the right format and structure.
              </p>
              {TEMPLATE_DEFS.map(t => {
                const state = templateLoading[t.id];
                return (
                  <div key={t.id} className="bg-slate-50 rounded-xl p-4 border border-slate-100 hover:border-slate-200 transition-colors">
                    <div className="flex items-start gap-3">
                      <div className={`w-9 h-9 rounded-lg ${t.iconBg} border border-slate-100 flex items-center justify-center shrink-0`}>
                        <t.Icon size={17} className={t.iconColor} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-slate-800">{t.name}</span>
                          {t.badge && (
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${t.badge === 'Popular' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                              {t.badge}
                            </span>
                          )}
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${t.format === 'CSV' ? 'bg-blue-100 text-blue-700' : t.format === 'JSON' ? 'bg-violet-100 text-violet-700' : 'bg-rose-100 text-rose-700'}`}>
                            {t.format}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{t.desc}</p>
                      </div>
                      <button
                        onClick={() => handleExportTemplate(t.id)}
                        disabled={state === 'loading' || !expenses.length}
                        className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                          state === 'done'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-40'
                        }`}
                      >
                        {state === 'loading' ? <Loader2 size={13} className="animate-spin" /> : state === 'done' ? <Check size={13} /> : <Download size={13} />}
                        {state === 'loading' ? 'Exporting…' : state === 'done' ? 'Done!' : 'Export'}
                      </button>
                    </div>
                  </div>
                );
              })}
              {expenses.length === 0 && (
                <p className="text-xs text-center text-slate-400 pt-2">Add some expenses to enable exports.</p>
              )}
            </div>
          )}

          {/* ══ Share ══ */}
          {activeTab === 'share' && (
            <div className="space-y-6">
              {/* Share link */}
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Share Link</p>
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5">
                  <Link2 size={14} className="text-slate-400 shrink-0" />
                  <span className="flex-1 text-xs text-slate-700 font-mono truncate">{shareUrl}</span>
                  <button onClick={handleCopyLink} className="shrink-0 text-slate-400 hover:text-indigo-600 transition-colors">
                    {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                  </button>
                  <a href={shareUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 text-slate-400 hover:text-indigo-600 transition-colors">
                    <ExternalLink size={14} />
                  </a>
                </div>
                {copied && <p className="text-xs text-emerald-600 mt-1.5 flex items-center gap-1"><Check size={11} /> Copied to clipboard</p>}
              </div>

              {/* QR Code */}
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">QR Code</p>
                <div className="flex flex-col items-center gap-2">
                  <div className="bg-white border border-slate-200 rounded-xl p-3 inline-block">
                    {token && <QRCodeSVG url={shareUrl} size={140} />}
                  </div>
                  <p className="text-[10px] text-slate-400">Scan to open the share link</p>
                </div>
              </div>

              {/* Email */}
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Send via Email</p>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Mail size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input
                      type="email"
                      placeholder="colleague@company.com"
                      value={shareEmail}
                      onChange={e => { setShareEmail(e.target.value); setEmailState('idle'); }}
                      className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                  </div>
                  <button
                    onClick={handleSendEmail}
                    disabled={!shareEmail || emailState !== 'idle'}
                    className="flex items-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-50"
                  >
                    {emailState === 'sending' ? <Loader2 size={14} className="animate-spin" /> : emailState === 'sent' ? <Check size={14} /> : <Mail size={14} />}
                    {emailState === 'sent' ? 'Sent!' : 'Send'}
                  </button>
                </div>
                {emailState === 'sent' && (
                  <p className="text-xs text-emerald-600 mt-1.5 flex items-center gap-1">
                    <Check size={11} /> Link sent to {shareEmail}
                  </p>
                )}
              </div>

              {/* Expiry note */}
              <p className="text-xs text-slate-400 bg-slate-50 rounded-xl px-3 py-2.5 border border-slate-100">
                Share links give read-only access to your exported data and expire after 7 days.
              </p>
            </div>
          )}

          {/* ══ Integrations ══ */}
          {activeTab === 'integrations' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500 mb-4">
                Connect your cloud services to automatically sync and store your expense exports.
              </p>
              {integrations.map(intg => (
                <div key={intg.id} className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="flex items-center gap-3">
                    {/* Letter avatar */}
                    <div className={`w-10 h-10 rounded-xl ${intg.avatarBg} flex items-center justify-center shrink-0`}>
                      <span className="text-base font-bold text-white">{intg.letter}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-slate-800">{intg.name}</p>
                        <span className={`w-2 h-2 rounded-full shrink-0 ${intg.status === 'connected' ? 'bg-emerald-500' : intg.status === 'connecting' ? 'bg-amber-400 animate-pulse' : 'bg-slate-300'}`} />
                      </div>
                      <p className="text-xs text-slate-500 truncate">{intg.description}</p>
                      {intg.lastSynced && (
                        <p className="text-[10px] text-slate-400 mt-0.5">Synced {relTime(intg.lastSynced)}</p>
                      )}
                    </div>
                    {/* Action */}
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      {intg.status === 'disconnected' && (
                        <button onClick={() => handleConnect(intg.id)} className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors">
                          <Zap size={11} /> Connect
                        </button>
                      )}
                      {intg.status === 'connecting' && (
                        <button disabled className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-100 text-amber-700 text-xs font-semibold rounded-lg">
                          <Loader2 size={11} className="animate-spin" /> Connecting…
                        </button>
                      )}
                      {intg.status === 'connected' && (
                        <>
                          <button onClick={() => handleSync(intg.id)} disabled={intg.syncing} className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-700 text-xs font-semibold rounded-lg transition-colors disabled:opacity-60">
                            <RefreshCw size={11} className={intg.syncing ? 'animate-spin' : ''} />
                            {intg.syncing ? 'Syncing…' : 'Sync Now'}
                          </button>
                          <button onClick={() => handleDisconnect(intg.id)} className="text-[10px] text-slate-400 hover:text-red-500 transition-colors">
                            Disconnect
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ══ Schedule ══ */}
          {activeTab === 'schedule' && (
            <div className="space-y-5">
              {/* Enable toggle */}
              <div className="flex items-center justify-between bg-slate-50 rounded-xl p-4 border border-slate-100">
                <div className="flex items-center gap-3">
                  <Bell size={18} className="text-indigo-600 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-slate-800">Recurring Exports</p>
                    <p className="text-xs text-slate-500">Automate your data exports</p>
                  </div>
                </div>
                <button onClick={() => updateSchedule('enabled', !schedule.enabled)} className="shrink-0">
                  {schedule.enabled
                    ? <ToggleRight size={32} className="text-indigo-600" />
                    : <ToggleLeft  size={32} className="text-slate-300"  />}
                </button>
              </div>

              {schedule.enabled && (
                <>
                  {/* Frequency */}
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Frequency</p>
                    <div className="flex gap-2">
                      {(['Daily', 'Weekly', 'Monthly'] as ScheduleFrequency[]).map(f => (
                        <button
                          key={f}
                          onClick={() => updateSchedule('frequency', f)}
                          className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-all border ${schedule.frequency === f ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'}`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Format + Delivery */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Format</p>
                      <select
                        value={schedule.format}
                        onChange={e => updateSchedule('format', e.target.value as ExportFormat)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                      >
                        {(['CSV', 'JSON', 'PDF'] as ExportFormat[]).map(f => <option key={f}>{f}</option>)}
                      </select>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Delivery</p>
                      <select
                        value={schedule.delivery}
                        onChange={e => updateSchedule('delivery', e.target.value as ScheduleDelivery)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                      >
                        {(['Download', 'Email', 'Google Sheets'] as ScheduleDelivery[]).map(d => <option key={d}>{d}</option>)}
                      </select>
                    </div>
                  </div>

                  {/* Time */}
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Time</p>
                    <input
                      type="time"
                      value={schedule.time}
                      onChange={e => updateSchedule('time', e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  {/* Next run preview */}
                  <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4">
                    <div className="flex items-center gap-3">
                      <Calendar size={15} className="text-indigo-500 shrink-0" />
                      <div>
                        <p className="text-xs text-slate-500">Next scheduled run</p>
                        <p className="text-sm font-semibold text-indigo-700 mt-0.5">{computeNextRun(schedule)}</p>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {!schedule.enabled && (
                <p className="text-xs text-slate-400 text-center py-6">
                  Enable recurring exports to automatically receive your data on a schedule.
                </p>
              )}
            </div>
          )}

          {/* ══ History ══ */}
          {activeTab === 'history' && (
            <div className="space-y-2">
              <p className="text-xs text-slate-500 mb-4">{history.length} export{history.length !== 1 ? 's' : ''} on record</p>
              {history.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <Receipt size={36} className="mx-auto mb-3 opacity-30" />
                  <p className="text-sm font-medium">No exports yet</p>
                </div>
              ) : (
                history.map(entry => (
                  <div key={entry.id} className="bg-white border border-slate-100 rounded-xl px-4 py-3 hover:border-slate-200 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${entry.format === 'CSV' ? 'bg-blue-50' : entry.format === 'JSON' ? 'bg-violet-50' : 'bg-rose-50'}`}>
                        {entry.format === 'CSV'  && <FileText size={14} className="text-blue-600"   />}
                        {entry.format === 'JSON' && <FileJson size={14} className="text-violet-600" />}
                        {entry.format === 'PDF'  && <Printer  size={14} className="text-rose-600"   />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-800">{entry.templateName}</p>
                        <p className="text-xs text-slate-500">
                          {entry.recordCount} records &middot; {entry.fileSizeKb} KB &middot; {entry.destination}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <p className="text-[10px] text-slate-400">{relTime(entry.exportedAt)}</p>
                        <button
                          onClick={() => handleRedownload(entry)}
                          title="Re-export"
                          className="text-slate-300 hover:text-indigo-600 transition-colors"
                        >
                          <Download size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

        </div>
      </div>
    </>
  );

  return createPortal(panel, document.body);
}
