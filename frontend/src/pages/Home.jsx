import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getMonthlySummary, getTransactions } from '../api';
import { useAuth } from '../context/AuthContext';
import { FiTrendingUp, FiTrendingDown, FiDollarSign, FiTarget, FiPlus, FiArrowRight } from 'react-icons/fi';
import TransactionModal from '../components/TransactionModal';
import { getCategories } from '../api';

const fmt = (n) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);

const now = new Date();

export default function Home() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [recentTxns, setRecentTxns] = useState([]);
  const [categories, setCategories] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const load = async () => {
    setLoading(true);
    try {
      const [sumRes, txnRes, catRes] = await Promise.all([
        getMonthlySummary({ month, year }),
        getTransactions({ month, year, limit: 5 }),
        getCategories(),
      ]);
      setSummary(sumRes.data);
      setRecentTxns(txnRes.data.transactions);
      setCategories(catRes.data.categories);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const monthName = now.toLocaleString('default', { month: 'long', year: 'numeric' });
  const budgetPct = summary?.budget?.budget_used_pct || 0;
  const budgetColor = budgetPct >= 90 ? 'text-red-400' : budgetPct >= 70 ? 'text-amber-400' : 'text-emerald-400';
  const budgetBarColor = budgetPct >= 90 ? 'bg-red-500' : budgetPct >= 70 ? 'bg-amber-500' : 'bg-emerald-500';

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Welcome */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">
            Hello, {user?.name?.split(' ')[0]} 👋
          </h2>
          <p className="text-slate-400 text-sm mt-0.5">{monthName} Overview</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn-primary flex items-center gap-2"
        >
          <FiPlus size={16} />
          <span className="hidden sm:inline">Add Transaction</span>
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stat-card">
          <div className="flex items-center gap-2 text-emerald-400 text-sm font-medium mb-1">
            <FiTrendingUp size={14} />
            Income
          </div>
          <p className="text-xl font-bold text-white">{fmt(summary?.total_income)}</p>
          {summary?.budget?.monthly_income > 0 && (
            <p className="text-xs text-slate-500">of {fmt(summary.budget.monthly_income)} expected</p>
          )}
        </div>

        <div className="stat-card">
          <div className="flex items-center gap-2 text-red-400 text-sm font-medium mb-1">
            <FiTrendingDown size={14} />
            Expenses
          </div>
          <p className="text-xl font-bold text-white">{fmt(summary?.total_expenses)}</p>
          {summary?.budget?.monthly_budget > 0 && (
            <p className="text-xs text-slate-500">of {fmt(summary.budget.monthly_budget)} budget</p>
          )}
        </div>

        <div className="stat-card">
          <div className="flex items-center gap-2 text-blue-400 text-sm font-medium mb-1">
            <FiDollarSign size={14} />
            Balance
          </div>
          <p className={`text-xl font-bold ${summary?.balance >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {fmt(summary?.balance)}
          </p>
        </div>

        <div className="stat-card">
          <div className="flex items-center gap-2 text-purple-400 text-sm font-medium mb-1">
            <FiTarget size={14} />
            Savings Goal
          </div>
          <p className="text-xl font-bold text-white">{fmt(summary?.budget?.savings_target)}</p>
          <Link to="/budget" className="text-xs text-blue-400 hover:text-blue-300">
            Set goal →
          </Link>
        </div>
      </div>

      {/* Budget progress */}
      {summary?.budget?.monthly_budget > 0 && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-sm font-medium text-slate-300">Monthly Budget Usage</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {fmt(summary.total_expenses)} spent of {fmt(summary.budget.monthly_budget)}
              </p>
            </div>
            <span className={`text-2xl font-bold ${budgetColor}`}>{budgetPct}%</span>
          </div>
          <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${budgetBarColor}`}
              style={{ width: `${budgetPct}%` }}
            />
          </div>
          {summary.budget.remaining_budget > 0 && (
            <p className="text-xs text-slate-500 mt-2">
              {fmt(summary.budget.remaining_budget)} remaining this month
            </p>
          )}
          {budgetPct >= 90 && (
            <p className="text-xs text-red-400 mt-1 font-medium">
              ⚠️ You're close to your monthly budget limit!
            </p>
          )}
        </div>
      )}

      {/* Category breakdown */}
      {summary?.category_breakdown?.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">Expense Breakdown</h3>
            <Link to="/dashboard" className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1">
              View charts <FiArrowRight size={14} />
            </Link>
          </div>
          <div className="space-y-3">
            {summary.category_breakdown.slice(0, 6).map((cat) => {
              const pct = summary.total_expenses > 0
                ? Math.round((parseFloat(cat.total) / summary.total_expenses) * 100)
                : 0;
              return (
                <div key={cat.category_id}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="flex items-center gap-2 text-slate-300">
                      <span>{cat.category_icon}</span>
                      {cat.category_name}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-slate-400 text-xs">{pct}%</span>
                      <span className="font-medium text-white">{fmt(cat.total)}</span>
                    </div>
                  </div>
                  <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: cat.category_color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent transactions */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-white">Recent Transactions</h3>
          <Link to="/transactions" className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1">
            View all <FiArrowRight size={14} />
          </Link>
        </div>
        {recentTxns.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-4xl mb-2">📭</p>
            <p className="text-slate-400 text-sm">No transactions this month</p>
            <button onClick={() => setShowModal(true)} className="btn-primary mt-3 text-sm">
              Add your first transaction
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {recentTxns.map((txn) => (
              <div key={txn.id} className="flex items-center gap-3 p-3 rounded-xl bg-slate-700/30 hover:bg-slate-700/50 transition-colors">
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-base flex-shrink-0"
                  style={{ backgroundColor: (txn.category_color || '#6b7280') + '33' }}
                >
                  {txn.category_icon || '📋'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    {txn.description || txn.category_name || 'Transaction'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {txn.category_name} · {new Date(txn.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </p>
                </div>
                <span className={`text-sm font-semibold ${txn.type === 'income' ? 'text-emerald-400' : 'text-red-400'}`}>
                  {txn.type === 'income' ? '+' : '-'}{fmt(txn.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <TransactionModal
          categories={categories}
          onClose={() => setShowModal(false)}
          onSaved={() => { setShowModal(false); load(); }}
        />
      )}
    </div>
  );
}
