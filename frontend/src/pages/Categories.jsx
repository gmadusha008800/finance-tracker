import { useState, useEffect } from 'react';
import { FiPlus, FiEdit2, FiTrash2 } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { getCategories, deleteCategory } from '../api';
import CategoryModal from '../components/CategoryModal';

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({ open: false, cat: null });
  const [deleteId, setDeleteId] = useState(null);
  const [filter, setFilter] = useState('all');

  const load = async () => {
    setLoading(true);
    try {
      const res = await getCategories();
      setCategories(res.data.categories);
    } catch (err) {
      toast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    try {
      await deleteCategory(id);
      toast.success('Category deleted');
      setDeleteId(null);
      load();
    } catch {
      toast.error('Failed to delete. It may be in use by transactions.');
    }
  };

  const filtered = categories.filter(c => filter === 'all' || c.type === filter);
  const grouped = {
    expense: filtered.filter(c => c.type === 'expense' || c.type === 'both'),
    income: filtered.filter(c => c.type === 'income' || c.type === 'both'),
  };

  const CategoryGroup = ({ title, items }) => {
    if (items.length === 0) return null;
    return (
      <div>
        <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wider mb-3">{title}</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((cat) => (
            <div
              key={cat.id}
              className="card p-4 flex items-center gap-3 group hover:border-slate-600 transition-colors"
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
                style={{ backgroundColor: cat.color + '33', border: `1px solid ${cat.color}44` }}
              >
                {cat.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{cat.name}</p>
                <span
                  className="text-xs px-2 py-0.5 rounded-full font-medium capitalize"
                  style={{ backgroundColor: cat.color + '22', color: cat.color }}
                >
                  {cat.type}
                </span>
              </div>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => setModal({ open: true, cat })}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 transition-colors"
                >
                  <FiEdit2 size={13} />
                </button>
                <button
                  onClick={() => setDeleteId(cat.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                >
                  <FiTrash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Categories</h2>
          <p className="text-slate-400 text-sm mt-0.5">{categories.length} categories</p>
        </div>
        <button
          onClick={() => setModal({ open: true, cat: null })}
          className="btn-primary flex items-center gap-2"
        >
          <FiPlus size={16} />
          <span className="hidden sm:inline">New Category</span>
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 bg-slate-800 p-1 rounded-xl w-fit">
        {['all', 'expense', 'income'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors
              ${filter === f ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-7 h-7 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-6">
          {filter === 'all' || filter === 'expense'
            ? <CategoryGroup title="Expense Categories" items={grouped.expense} />
            : null}
          {filter === 'all' || filter === 'income'
            ? <CategoryGroup title="Income Categories" items={grouped.income} />
            : null}
          {filtered.length === 0 && (
            <div className="text-center py-12">
              <p className="text-4xl mb-2">🏷️</p>
              <p className="text-slate-400">No categories yet</p>
            </div>
          )}
        </div>
      )}

      {modal.open && (
        <CategoryModal
          category={modal.cat}
          onClose={() => setModal({ open: false, cat: null })}
          onSaved={() => { setModal({ open: false, cat: null }); load(); }}
        />
      )}

      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setDeleteId(null)} />
          <div className="relative card p-6 w-full max-w-sm text-center">
            <p className="text-3xl mb-3">🗑️</p>
            <h3 className="text-lg font-semibold text-white mb-2">Delete Category?</h3>
            <p className="text-slate-400 text-sm mb-5">
              Transactions using this category will lose their category.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="btn-secondary flex-1">Cancel</button>
              <button
                onClick={() => handleDelete(deleteId)}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-xl transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
