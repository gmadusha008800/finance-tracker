import { useLocation } from 'react-router-dom';
import { FiMenu } from 'react-icons/fi';

const pageTitles = {
  '/': 'Overview',
  '/dashboard': 'Dashboard',
  '/transactions': 'Transactions',
  '/categories': 'Categories',
  '/budget': 'Budget & Goals',
};

export default function Navbar({ onMenuClick }) {
  const location = useLocation();
  const title = pageTitles[location.pathname] || 'FinanceTracker';
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  return (
    <header className="h-16 bg-slate-900/80 backdrop-blur border-b border-slate-800 flex items-center justify-between px-4 md:px-6 sticky top-0 z-10">
      <div className="flex items-center gap-3">
        <button
          className="lg:hidden text-slate-400 hover:text-white p-1 rounded-lg"
          onClick={onMenuClick}
        >
          <FiMenu size={22} />
        </button>
        <h1 className="text-lg font-semibold text-white">{title}</h1>
      </div>
      <p className="text-xs text-slate-500 hidden sm:block">{today}</p>
    </header>
  );
}
