'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { Expense } from '@/lib/types';
import { getSpendingByCategory, getMonthlyTrend, formatCurrency } from '@/lib/utils';

interface Props {
  expenses: Expense[];
}

const CustomTooltipBar = ({ active, payload, label }: any) => {
  if (active && payload?.length) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-lg text-sm">
        <p className="font-medium text-slate-700 mb-1">{label}</p>
        <p className="text-indigo-600 font-bold">{formatCurrency(payload[0].value)}</p>
      </div>
    );
  }
  return null;
};

const CustomTooltipPie = ({ active, payload }: any) => {
  if (active && payload?.length) {
    const { name, value } = payload[0];
    return (
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-lg text-sm">
        <p className="font-medium text-slate-700">{name}</p>
        <p className="font-bold" style={{ color: payload[0].payload.color }}>
          {formatCurrency(value)}
        </p>
      </div>
    );
  }
  return null;
};

export default function SpendingCharts({ expenses }: Props) {
  const monthlyData = getMonthlyTrend(expenses, 6);
  const categoryData = getSpendingByCategory(expenses);

  const hasData = expenses.length > 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Monthly Bar Chart */}
      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-800 mb-1">Monthly Spending</h3>
        <p className="text-xs text-slate-400 mb-5">Last 6 months</p>
        {hasData ? (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={monthlyData} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `$${v}`}
              />
              <Tooltip content={<CustomTooltipBar />} cursor={{ fill: '#f8fafc' }} />
              <Bar dataKey="amount" fill="#6366f1" radius={[6, 6, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-[220px] flex items-center justify-center text-sm text-slate-400">
            No data to display
          </div>
        )}
      </div>

      {/* Category Pie Chart */}
      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-800 mb-1">Spending by Category</h3>
        <p className="text-xs text-slate-400 mb-5">All time breakdown</p>
        {categoryData.length > 0 ? (
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={categoryData}
                dataKey="amount"
                nameKey="category"
                cx="50%"
                cy="50%"
                outerRadius={80}
                innerRadius={45}
                paddingAngle={3}
              >
                {categoryData.map((entry) => (
                  <Cell key={entry.category} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltipPie />} />
              <Legend
                formatter={(value) => (
                  <span className="text-xs text-slate-600">{value}</span>
                )}
                iconType="circle"
                iconSize={8}
              />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-[220px] flex items-center justify-center text-sm text-slate-400">
            No data to display
          </div>
        )}
      </div>

      {/* Category breakdown table */}
      {categoryData.length > 0 && (
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm lg:col-span-2">
          <h3 className="text-sm font-semibold text-slate-800 mb-1">Category Breakdown</h3>
          <p className="text-xs text-slate-400 mb-5">Detailed spending per category</p>
          <div className="space-y-3">
            {categoryData.map(({ category, amount, color }) => {
              const total = categoryData.reduce((s, c) => s + c.amount, 0);
              const pct = total ? (amount / total) * 100 : 0;
              return (
                <div key={category}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-slate-700 font-medium">{category}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-400">{pct.toFixed(1)}%</span>
                      <span className="text-sm font-bold text-slate-800 tabular-nums">
                        {formatCurrency(amount)}
                      </span>
                    </div>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, background: color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
