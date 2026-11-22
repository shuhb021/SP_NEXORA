import React from 'react';
import {
  Menu,
  Search,
  Bell,
  Globe,
  ChevronDown,
  LogOut,
} from 'lucide-react';

interface TopNavbarProps {
  userName: string;
  userAvatarUrl?: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit?: (query: string) => void;
  onToggleMobileMenu: () => void;
  language: string;
  onLanguageChange: (lang: string) => void;
  unreadNotifications?: number;
  onNotificationClick?: () => void;
  onProfileClick?: () => void;
  onLogout?: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  userName,
  userAvatarUrl,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onToggleMobileMenu,
  language,
  onLanguageChange,
  unreadNotifications = 0,
  onNotificationClick,
  onProfileClick,
  onLogout,
}) => {
  const initials = userName
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'AO';

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 lg:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleMobileMenu}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0">
            <img
              src="/orb_clean.png"
              alt="SARAS AI Orb"
              className="w-9 h-9 object-contain filter drop-shadow-[0_0_8px_rgba(56,189,248,0.7)]"
            />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-900 tracking-tight text-lg">
                SARAS AI
              </span>
              <span className="hidden sm:inline-flex text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">
                ORC
              </span>
            </div>
            <p className="hidden sm:block text-[10.5px] text-slate-500 font-medium tracking-tight">
              Beyond Information. Into Intelligence.
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSearchSubmit?.(searchQuery);
        }}
        className="hidden md:flex flex-1 max-w-md"
      >
        <div className="relative w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search documents, summaries, deadlines..."
            className="w-full h-9 pl-10 pr-4 text-sm bg-slate-50 border border-slate-200 rounded-full text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition"
          />
        </div>
      </form>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="relative hidden sm:flex items-center">
          <Globe className="w-4 h-4 text-slate-500 absolute left-2.5 pointer-events-none" />
          <select
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
            aria-label="Select language"
            className="appearance-none h-9 pl-8 pr-7 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
            <option value="mr">मराठी</option>
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 pointer-events-none" />
        </div>

        <button
          type="button"
          onClick={onNotificationClick}
          aria-label="Notifications"
          className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
        >
          <Bell className="w-5 h-5" />
          {unreadNotifications > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-indigo-600 ring-2 ring-white" />
          )}
        </button>

        <button
          type="button"
          onClick={onProfileClick}
          className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full hover:bg-slate-100 transition focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          aria-label="User profile"
        >
          {userAvatarUrl ? (
            <img
              src={userAvatarUrl}
              alt={userName}
              className="w-8 h-8 rounded-full object-cover border border-slate-200"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-indigo-600 text-white text-xs font-semibold flex items-center justify-center">
              {initials}
            </div>
          )}
          <span className="hidden lg:block text-sm font-medium text-slate-700 max-w-[120px] truncate">
            {userName}
          </span>
        </button>

        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            title="Log out"
            aria-label="Log out"
            className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </header>
  );
};
