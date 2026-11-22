import React from 'react';
import {
  Home,
  FolderOpen,
  UploadCloud,
  Search,
  BrainCircuit,
  CalendarClock,
  ListChecks,
  History,
  Settings,
  HelpCircle,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  X,
} from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const SIDEBAR_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', path: '/', icon: Home },
  { id: 'documents', label: 'My Documents', path: '/documents', icon: FolderOpen },
  { id: 'upload', label: 'Upload Documents', path: '/upload', icon: UploadCloud },
  { id: 'search', label: 'Search Documents', path: '/search', icon: Search },
  { id: 'analysis', label: 'AI Document Analysis', path: '/analysis', icon: BrainCircuit },
  { id: 'deadlines', label: 'Deadlines & Reminders', path: '/deadlines', icon: CalendarClock },
  { id: 'action-plans', label: 'Action Plans', path: '/action-plans', icon: ListChecks },
  { id: 'history', label: 'Document History', path: '/history', icon: History },
  { id: 'settings', label: 'Settings', path: '/settings', icon: Settings },
  { id: 'help', label: 'Help & Support', path: '/help', icon: HelpCircle },
];

interface SidebarProps {
  activePath: string;
  onNavigate: (path: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  items?: NavItem[];
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activePath,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  items = SIDEBAR_ITEMS,
  onLogout,
}) => {
  const renderNavList = (isMobile = false) => (
    <nav className="flex-1 px-2.5 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.path === '/'
            ? activePath === '/'
            : activePath.startsWith(item.path);

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              onNavigate(item.path);
              if (isMobile) onCloseMobile();
            }}
            title={collapsed && !isMobile ? item.label : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
              isActive
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            } ${collapsed && !isMobile ? 'justify-center' : ''}`}
          >
            <Icon
              className={`w-[18px] h-[18px] shrink-0 ${
                isActive ? 'text-indigo-600' : 'text-slate-500'
              }`}
            />
            {(!collapsed || isMobile) && (
              <span className="truncate">{item.label}</span>
            )}
          </button>
        );
      })}

      {onLogout && (
        <button
          type="button"
          onClick={() => {
            onLogout();
            if (isMobile) onCloseMobile();
          }}
          title={collapsed && !isMobile ? 'Log out' : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors mt-2 ${
            collapsed && !isMobile ? 'justify-center' : ''
          }`}
        >
          <LogOut className="w-[18px] h-[18px] shrink-0" />
          {(!collapsed || isMobile) && <span className="truncate">Log out</span>}
        </button>
      )}
    </nav>
  );

  return (
    <>
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-white border-r border-slate-200/80 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderNavList(false)}
        <div className="p-2.5 border-t border-slate-100">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <>
                <PanelLeftClose className="w-4 h-4" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[82vw] bg-white h-full shadow-xl flex flex-col z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200">
              <span className="font-bold text-slate-900 text-base">
                SARAS AI Menu
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNavList(true)}
          </aside>
        </div>
      )}
    </>
  );
};
