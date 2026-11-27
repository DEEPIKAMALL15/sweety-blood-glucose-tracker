import { Activity, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const initials = (user?.name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-stone-200">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-neutral-900 text-white"
          >
            <Activity className="w-4 h-4 text-rose-400" />
          </span>
          <div>
            <span className="text-base font-semibold tracking-tight text-neutral-900">
              Sweety
            </span>
            <span className="hidden sm:inline ml-2 text-xs text-stone-400 font-normal">
              Blood Glucose Log
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-full bg-stone-100 border border-stone-200 text-xs font-semibold text-neutral-800"
            >
              {initials}
            </span>
            <div className="text-right sm:text-left">
              <p className="text-sm font-medium text-neutral-900 leading-tight">
                {user?.name}
              </p>
              <p className="hidden sm:block text-xs text-stone-500 leading-tight">
                {user?.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-stone-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
