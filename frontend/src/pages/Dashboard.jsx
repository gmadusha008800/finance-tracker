import { useState, useEffect } from 'react';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement, LineElement, PointElement,
  ArcElement, Tooltip, Legend, Filler,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { getMonthlySummary, getTrends, getYearlySummary } from '../api';

ChartJS.register(
  CategoryScale, LinearScale, BarElement, LineElement, PointElement,
  ArcElement, Tooltip, Legend, Filler
);

const fmt = (n) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n || 0);

const chartDefaults = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { labels: { color: '#94a3b8', font: { size: 12 } } },
    tooltip: {
      backgroundColor: '#1e293b',
      titleColor: '#f1f5f9',
      bodyColor: '#94a3b8',
      borderColor: '#334155',
      borderWidth: 1,
      callbacks: {
        label: (ctx) => ` ${fmt(ctx.parsed.y ?? ctx.parsed)}`,
      },
    },
  },
  scales: {
    x: { ticks: { color: '#64748b' }, grid: { color: '#1e293b' } },
    y: { ticks: { color: '#64748b', callback: (v) => fmt(v) }, grid: { color: '#1e293b' } },
  },
};

const now = new Date();

export default function Dashboard() {
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState([]);
  const [yearly, setYearly] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [sumRes, trendRes, yearRes] = await Promise.all([
        getMonthlySummary({ month, year }),
        getTrends({ months: 6 }),
        getYearlySummary({ year }),
      ]);
      setSummary(sumRes.data);
      setTrends(trendRes.data.trends);
      setYearly(yearRes.data.months);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [month, year]);

  const months = Array.from({ length: 12 }, (_, i) => ({
    value: i + 1,
    label: new Date(2000, i).toLocaleString('default', { month: 'long' }),
  }));

  const years = [year - 1, year, year + 1];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Doughnut chart data
  const categoryData = summary?.category_breakdown?.filter(c => parseFloat(c.total) > 0) || [];
  const doughnutData = {
    labels: categoryData.map(c => `${c.category_icon} ${c.category_name}`),
    datasets: [{
      data: categoryData.map(c => parseFloat(c.total)),
      backgroundColor: categoryData.map(c => (c.category_color || '#6366f1') + 'cc'),
      borderColor: categoryData.map(c => c.category_color || '#6366f1'),
      borderWidth: 2,
      hoverOffset: 8,
    }],
  };

  // Trend bar chart
  const trendData = {
    labels: trends.map(t => t.label),
    datasets: [
      {
        label: 'Income',
        data: trends.map(t => t.total_income),
        backgroundColor: '#22c55e99',
        borderColor: '#22c55e',
        borderWidth: 2,
        borderRadius: 6,
      },
      {
        label: 'Expenses',
        data: trends.map(t => t.total_expenses),
        backgroundColor: '#ef444499',
        borderColor: '#ef4444',
        borderWidth: 2,
        borderRadius: 6,
      },
    ],
  };

  // Yearly line chart
  const yearlyData = {
    labels: yearly.map(m => m.label),
    datasets: [
      {
        label: 'Income',
        data: yearly.map(m => m.total_income),
        borderColor: '#22c55e',
        backgroundColor: '#22c55e22',
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: '#22c55e',
      },
      {
        label: 'Expenses',
        data: yearly.map(m => m.total_expenses),
        borderColor: '#ef4444',
        backgroundColor: '#ef444422',
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: '#ef4444',
      },
    ],
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Month/Year selector */}
      <div className="flex flex-wrap gap-3 items-center">
        <select
          className="input w-auto"
          value={month}
          onChange={(e) => setMonth(parseInt(e.target.value))}
        >
          {months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
        </select>
        <select
          className="input w-auto"
          value={year}
          onChange={(e) => setYear(parseInt(e.target.value))}
        >
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4 text-center">
          <p className="text-xs text-slate-500 mb-1">Income</p>
          <p className="text-lg font-bold text-emerald-400">{fmt(summary?.total_income)}</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-xs text-slate-500 mb-1">Expenses</p>
          <p className="text-lg font-bold text-red-400">{fmt(summary?.total_expenses)}</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-xs text-slate-500 mb-1">Net</p>
          <p className={`text-lg font-bold ${summary?.balance >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {fmt(summary?.balance)}
          </p>
        </div>
      </div>

      {/* 6-month trend */}
      <div className="card p-5">
        <h3 className="font-semibold text-white mb-4">6-Month Spending Trend</h3>
        <div className="h-60">
          <Bar data={trendData} options={{ ...chartDefaults }} />
        </div>
      </div>

      {/* Yearly line + Category doughnut */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-5">
          <h3 className="font-semibold text-white mb-4">{year} Monthly Breakdown</h3>
          <div className="h-56">
            <Line
              data={yearlyData}
              options={{
                ...chartDefaults,
                plugins: {
                  ...chartDefaults.plugins,
                  legend: { ...chartDefaults.plugins.legend, position: 'top' },
                },
              }}
            />
          </div>
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-white mb-4">Expense by Category</h3>
          {categoryData.length === 0 ? (
            <div className="h-56 flex items-center justify-center">
              <p className="text-slate-500 text-sm">No expense data for this period</p>
            </div>
          ) : (
            <div className="h-56">
              <Doughnut
                data={doughnutData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  cutout: '65%',
                  plugins: {
                    legend: { position: 'right', labels: { color: '#94a3b8', font: { size: 11 }, boxWidth: 12 } },
                    tooltip: {
                      backgroundColor: '#1e293b',
                      titleColor: '#f1f5f9',
                      bodyColor: '#94a3b8',
                      borderColor: '#334155',
                      borderWidth: 1,
                      callbacks: { label: (ctx) => ` ${fmt(ctx.parsed)}` },
                    },
                  },
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Budget vs Actual */}
      {summary?.budget?.monthly_budget > 0 && (
        <div className="card p-5">
          <h3 className="font-semibold text-white mb-4">Budget vs Actual</h3>
          <div className="h-52">
            <Bar
              data={{
                labels: ['This Month'],
                datasets: [
                  {
                    label: 'Budget',
                    data: [summary.budget.monthly_budget],
                    backgroundColor: '#3b82f688',
                    borderColor: '#3b82f6',
                    borderWidth: 2,
                    borderRadius: 6,
                  },
                  {
                    label: 'Actual Spending',
                    data: [summary.total_expenses],
                    backgroundColor: summary.total_expenses > summary.budget.monthly_budget ? '#ef444488' : '#22c55e88',
                    borderColor: summary.total_expenses > summary.budget.monthly_budget ? '#ef4444' : '#22c55e',
                    borderWidth: 2,
                    borderRadius: 6,
                  },
                ],
              }}
              options={{ ...chartDefaults }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
