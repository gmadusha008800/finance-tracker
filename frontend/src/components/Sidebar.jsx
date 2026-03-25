import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  FiHome, FiBarChart2, FiList, FiTag, FiTarget, FiLogOut, FiX
} from 'react-icons/fi';

const navItems = [
  { to: '/', icon: FiHome, label: 'Overview' },
  { to: '/dashboard', icon: FiBarChart2, label: 'Dashboard' },
  { to: '/transactions', icon: FiList, label: 'Transactions' },
  { to: '/categories', icon: FiTag, label: 'Categories' },
  { to: '/budget', icon: FiTarget, label: 'Budget & Goals' },
];

export default function Sidebar({ open, onClose }) {
  const { user, signOut } = useAuth();

  return (
    <aside
      className={`fixed top-0 left-0 z-30 h-full w-64 bg-slate-900 border-r border-slate-800 flex flex-col transition-transform duration-300 ease-in-out
        ${open ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-5 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="text-2xl">💰</span>
          <span className="font-bold text-lg text-white">FinanceTracker</span>
        </div>
        <button
          className="lg:hidden text-slate-400 hover:text-white p-1 rounded"
          onClick={onClose}
        >
          <FiX size={20} />
        </button>
      </div>

      {/* User info */}
      <div className="px-4 py-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-sm">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">{user?.name}</p>
            <p className="text-xs text-slate-400 truncate">{user?.email}</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors
               ${isActive
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
               }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="p-4 border-t border-slate-800">
        <button
          onClick={signOut}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
        >
          <FiLogOut size={18} />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
