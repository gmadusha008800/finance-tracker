import { useState, useEffect, useCallback } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiFilter, FiSearch } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { getTransactions, getCategories, deleteTransaction } from '../api';
import TransactionModal from '../components/TransactionModal';

const fmt = (n) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);

const now = new Date();

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });

  const [filters, setFilters] = useState({
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    type: '',
    category_id: '',
  });
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState({ open: false, txn: null });
  const [deleteId, setDeleteId] = useState(null);

  const months = Array.from({ length: 12 }, (_, i) => ({
    value: i + 1,
    label: new Date(2000, i).toLocaleString('default', { month: 'short' }),
  }));
  const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { ...filters, page, limit: 20 };
      if (!params.type) delete params.type;
      if (!params.category_id) delete params.category_id;

      const res = await getTransactions(params);
      setTransactions(res.data.transactions);
      setPagination(res.data.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    getCategories().then(r => setCategories(r.data.categories)).catch(console.error);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id) => {
    try {
      await deleteTransaction(id);
      toast.success('Transaction deleted');
      setDeleteId(null);
      load();
    } catch {
      toast.error('Failed to delete transaction');
    }
  };

  const filtered = search
    ? transactions.filter(t =>
        (t.description || '').toLowerCase().includes(search.toLowerCase()) ||
        (t.category_name || '').toLowerCase().includes(search.toLowerCase())
      )
    : transactions;

  const monthName = new Date(filters.year, filters.month - 1).toLocaleString('default', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-white">{monthName}</h2>
        <button
          onClick={() => setModal({ open: true, txn: null })}
          className="btn-primary flex items-center gap-2"
        >
          <FiPlus size={16} />
          <span className="hidden sm:inline">Add</span>
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <select
            className="input text-sm"
            value={filters.month}
            onChange={(e) => setFilters(f => ({ ...f, month: parseInt(e.target.value) }))}
          >
            {months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>

          <select
            className="input text-sm"
            value={filters.year}
            onChange={(e) => setFilters(f => ({ ...f, year: parseInt(e.target.value) }))}
          >
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>

          <select
            className="input text-sm"
            value={filters.type}
            onChange={(e) => setFilters(f => ({ ...f, type: e.target.value }))}
          >
            <option value="">All Types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>

          <select
            className="input text-sm"
            value={filters.category_id}
            onChange={(e) => setFilters(f => ({ ...f, category_id: e.target.value }))}
          >
            <option value="">All Categories</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
          </select>
        </div>

        <div className="relative mt-3">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            type="text"
            placeholder="Search transactions..."
            className="input pl-9 text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Transaction list */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-7 h-7 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-4xl mb-2">📭</p>
            <p className="text-slate-400">No transactions found</p>
            <button onClick={() => setModal({ open: true, txn: null })} className="btn-primary mt-3 text-sm">
              Add Transaction
            </button>
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-700/50">
              {filtered.map((txn) => (
                <div key={txn.id} className="flex items-center gap-3 p-4 hover:bg-slate-700/20 transition-colors group">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-base flex-shrink-0"
                    style={{ backgroundColor: (txn.category_color || '#6b7280') + '33' }}
                  >
                    {txn.category_icon || '📋'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {txn.description || txn.category_name || 'Transaction'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {txn.category_name || 'Uncategorized'} ·{' '}
                      {new Date(txn.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-sm font-semibold ${txn.type === 'income' ? 'text-emerald-400' : 'text-red-400'}`}>
                      {txn.type === 'income' ? '+' : '-'}{fmt(txn.amount)}
                    </span>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => setModal({ open: true, txn })}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 transition-colors"
                      >
                        <FiEdit2 size={14} />
                      </button>
                      <button
                        onClick={() => setDeleteId(txn.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      >
                        <FiTrash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="flex items-center justify-between p-4 border-t border-slate-700">
                <p className="text-sm text-slate-500">
                  {pagination.total} transactions
                </p>
                <div className="flex gap-2">
                  {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
                    <button
                      key={p}
                      onClick={() => load(p)}
                      className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors
                        ${p === pagination.page ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-700'}`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Transaction Modal */}
      {modal.open && (
        <TransactionModal
          transaction={modal.txn}
          categories={categories}
          onClose={() => setModal({ open: false, txn: null })}
          onSaved={() => { setModal({ open: false, txn: null }); load(); }}
        />
      )}

      {/* Delete confirmation */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setDeleteId(null)} />
          <div className="relative card p-6 w-full max-w-sm text-center">
            <p className="text-3xl mb-3">🗑️</p>
            <h3 className="text-lg font-semibold text-white mb-2">Delete Transaction?</h3>
            <p className="text-slate-400 text-sm mb-5">This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={() => handleDelete(deleteId)} className="flex-1 bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-xl transition-colors">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
