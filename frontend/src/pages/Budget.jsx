import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { getBudget, updateBudget, getMonthlySummary } from '../api';
import { FiSave, FiTarget, FiDollarSign, FiTrendingUp } from 'react-icons/fi';

const fmt = (n) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);

const now = new Date();

export default function Budget() {
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [budget, setBudget] = useState({ monthly_income: '', monthly_budget: '', savings_target: '' });
  const [summary, setSummary] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const months = Array.from({ length: 12 }, (_, i) => ({
    value: i + 1,
    label: new Date(2000, i).toLocaleString('default', { month: 'long' }),
  }));

  const load = async () => {
    setLoading(true);
    try {
      const [budgetRes, sumRes] = await Promise.all([
        getBudget({ month, year }),
        getMonthlySummary({ month, year }),
      ]);
      const b = budgetRes.data.budget;
      setBudget({
        monthly_income: b.monthly_income?.toString() || '0',
        monthly_budget: b.monthly_budget?.toString() || '0',
        savings_target: b.savings_target?.toString() || '0',
      });
      setSummary(sumRes.data);
    } catch (err) {
      toast.error('Failed to load budget data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [month, year]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateBudget({
        monthly_income: parseFloat(budget.monthly_income) || 0,
        monthly_budget: parseFloat(budget.monthly_budget) || 0,
        savings_target: parseFloat(budget.savings_target) || 0,
        month,
        year,
      });
      toast.success('Budget settings saved!');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save budget');
    } finally {
      setSaving(false);
    }
  };

  const totalIncome = parseFloat(budget.monthly_income) || 0;
  const totalBudget = parseFloat(budget.monthly_budget) || 0;
  const savingsTarget = parseFloat(budget.savings_target) || 0;
  const actualExpenses = summary?.total_expenses || 0;
  const actualIncome = summary?.total_income || 0;
  const budgetPct = totalBudget > 0 ? Math.min((actualExpenses / totalBudget) * 100, 100) : 0;
  const savingsPct = savingsTarget > 0 ? Math.min(((actualIncome - actualExpenses) / savingsTarget) * 100, 100) : 0;
  const projected = actualExpenses > 0
    ? (actualExpenses / new Date().getDate()) * new Date(year, month, 0).getDate()
    : 0;

  const months_arr = Array.from({ length: 12 }, (_, i) => ({
    value: i + 1,
    label: new Date(2000, i).toLocaleString('default', { month: 'long' }),
  }));

  const monthLabel = months_arr.find(m => m.value === month)?.label || '';

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Budget & Goals</h2>
          <p className="text-slate-400 text-sm mt-0.5">{monthLabel} {year}</p>
        </div>
        <div className="flex gap-2">
          <select
            className="input w-auto text-sm"
            value={month}
            onChange={(e) => setMonth(parseInt(e.target.value))}
          >
            {months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
          <select
            className="input w-auto text-sm"
            value={year}
            onChange={(e) => setYear(parseInt(e.target.value))}
          >
            {[year - 1, year, year + 1].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {/* Budget form */}
      <div className="card p-6">
        <h3 className="font-semibold text-white mb-5">Set Monthly Targets</h3>
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="label flex items-center gap-1.5">
                <FiTrendingUp size={14} className="text-emerald-400" />
                Expected Income
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="input pl-7"
                  placeholder="0.00"
                  value={budget.monthly_income}
                  onChange={(e) => setBudget(b => ({ ...b, monthly_income: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <label className="label flex items-center gap-1.5">
                <FiDollarSign size={14} className="text-blue-400" />
                Spending Budget
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="input pl-7"
                  placeholder="0.00"
                  value={budget.monthly_budget}
                  onChange={(e) => setBudget(b => ({ ...b, monthly_budget: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <label className="label flex items-center gap-1.5">
                <FiTarget size={14} className="text-purple-400" />
                Savings Target
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="input pl-7"
                  placeholder="0.00"
                  value={budget.savings_target}
                  onChange={(e) => setBudget(b => ({ ...b, savings_target: e.target.value }))}
                />
              </div>
            </div>
          </div>

          {totalIncome > 0 && totalBudget > 0 && (
            <div className="p-3 rounded-xl bg-slate-700/40 text-sm text-slate-400">
              💡 Allocating {fmt(totalBudget)} to spending ({Math.round((totalBudget / totalIncome) * 100)}% of income).
              Potential savings: {fmt(totalIncome - totalBudget)}.
            </div>
          )}

          <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
            <FiSave size={15} />
            {saving ? 'Saving...' : 'Save Budget Settings'}
          </button>
        </form>
      </div>

      {/* Progress trackers */}
      <div className="grid sm:grid-cols-2 gap-4">
        {/* Budget tracker */}
        <div className="card p-5">
          <h3 className="font-semibold text-white mb-1">Budget Tracker</h3>
          <p className="text-xs text-slate-500 mb-4">
            {fmt(actualExpenses)} spent of {fmt(totalBudget)} budget
          </p>
          {totalBudget > 0 ? (
            <>
              <div className="h-3 bg-slate-700 rounded-full overflow-hidden mb-2">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    budgetPct >= 90 ? 'bg-red-500' : budgetPct >= 70 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${budgetPct}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-slate-500">
                <span>{Math.round(budgetPct)}% used</span>
                <span>{fmt(Math.max(totalBudget - actualExpenses, 0))} left</span>
              </div>
              {budgetPct >= 90 && (
                <p className="text-xs text-red-400 mt-2">⚠️ Near budget limit!</p>
              )}
            </>
          ) : (
            <p className="text-sm text-slate-500">Set a spending budget above to track progress.</p>
          )}
        </div>

        {/* Savings tracker */}
        <div className="card p-5">
          <h3 className="font-semibold text-white mb-1">Savings Progress</h3>
          <p className="text-xs text-slate-500 mb-4">
            {fmt(Math.max(actualIncome - actualExpenses, 0))} saved of {fmt(savingsTarget)} target
          </p>
          {savingsTarget > 0 ? (
            <>
              <div className="h-3 bg-slate-700 rounded-full overflow-hidden mb-2">
                <div
                  className="h-full rounded-full bg-purple-500 transition-all duration-700"
                  style={{ width: `${Math.min(savingsPct, 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-slate-500">
                <span>{Math.round(savingsPct)}% achieved</span>
                <span>{fmt(Math.max(savingsTarget - (actualIncome - actualExpenses), 0))} to go</span>
              </div>
              {savingsPct >= 100 && (
                <p className="text-xs text-emerald-400 mt-2">🎉 Savings goal reached!</p>
              )}
            </>
          ) : (
            <p className="text-sm text-slate-500">Set a savings target above to track progress.</p>
          )}
        </div>
      </div>

      {/* Projection */}
      {actualExpenses > 0 && (
        <div className="card p-5">
          <h3 className="font-semibold text-white mb-4">Month Projection</h3>
          <div className="grid sm:grid-cols-3 gap-4 text-center">
            <div className="p-3 rounded-xl bg-slate-700/40">
              <p className="text-xs text-slate-500 mb-1">Actual Spending</p>
              <p className="text-lg font-bold text-red-400">{fmt(actualExpenses)}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-700/40">
              <p className="text-xs text-slate-500 mb-1">Projected Total</p>
              <p className={`text-lg font-bold ${projected > totalBudget && totalBudget > 0 ? 'text-red-400' : 'text-amber-400'}`}>
                {fmt(projected)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-700/40">
              <p className="text-xs text-slate-500 mb-1">vs Budget</p>
              <p className={`text-lg font-bold ${totalBudget > 0 && projected > totalBudget ? 'text-red-400' : 'text-emerald-400'}`}>
                {totalBudget > 0 ? fmt(totalBudget - projected) : '—'}
              </p>
            </div>
          </div>
          {totalBudget > 0 && projected > totalBudget && (
            <p className="text-sm text-red-400 mt-3 font-medium text-center">
              ⚠️ At this pace, you'll exceed your monthly budget by {fmt(projected - totalBudget)}.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
