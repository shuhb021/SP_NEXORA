import React, { useState } from 'react';
import { TopNavbar } from './TopNavbar';
import { Sidebar } from './Sidebar';
import { AIOJASOrbWidget } from '../orb/AIOJASOrbWidget';
import { OjasAssistantAdapter } from '../../types/ojas';

interface DashboardLayoutProps {
  children: React.ReactNode;
  userName: string;
  userAvatarUrl?: string;
  activePath: string;
  onNavigate: (path: string) => void;
  assistantAdapter: OjasAssistantAdapter;
  orbImageSrc?: string;
  isOrbPanelOpen?: boolean;
  onOrbPanelOpenChange?: (open: boolean) => void;
  onLogout?: () => void;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  children,
  userName,
  userAvatarUrl,
  activePath,
  onNavigate,
  assistantAdapter,
  orbImageSrc = '/orb_clean.png',
  isOrbPanelOpen,
  onOrbPanelOpenChange,
  onLogout,
}) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [language, setLanguage] = useState('en');

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <TopNavbar
        userName={userName}
        userAvatarUrl={userAvatarUrl}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={(q) =>
          onNavigate(`/documents?q=${encodeURIComponent(q.trim())}`)
        }
        onToggleMobileMenu={() => setMobileMenuOpen(true)}
        language={language}
        onLanguageChange={setLanguage}
        unreadNotifications={0}
        onNotificationClick={() => onNavigate('/deadlines')}
        onProfileClick={() => onNavigate('/profile')}
        onLogout={onLogout}
      />

      <div className="flex-1 flex min-h-0">
        <Sidebar
          activePath={activePath}
          onNavigate={onNavigate}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onLogout={onLogout}
        />

        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 pb-28">
          <div className="max-w-7xl mx-auto space-y-8">{children}</div>
        </main>
      </div>

      <AIOJASOrbWidget
        userName={userName.split(' ')[0] || 'User'}
        orbImageSrc={orbImageSrc}
        adapter={assistantAdapter}
        controlledOpen={isOrbPanelOpen}
        onOpenChange={onOrbPanelOpenChange}
        onCitationClick={(docId) =>
          docId && onNavigate(`/documents/${docId}`)
        }
      />
    </div>
  );
};
