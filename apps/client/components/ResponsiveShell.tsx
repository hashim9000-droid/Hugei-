import React from 'react';
import {
  Home,
  Clapperboard,
  Plus,
  Tv,
  Compass,
  MessageSquare,
  Bell,
  Search,
  User,
  Settings,
  Video,
} from 'lucide-react';
import { useApp } from '../core/store/AppContext';
import { Wordmark } from './Wordmark';
import { Avatar } from './Avatar';

interface ResponsiveShellProps {
  children: React.ReactNode;
}

/**
 * Full-width responsive desktop shell (left navigation rail + main canvas + right quick panel)
 * that smoothly collapses to a clean mobile-first touch layout below lg (1024px).
 */
export const ResponsiveShell: React.FC<ResponsiveShellProps> = ({ children }) => {
  const {
    screen,
    activeTab,
    setActiveTab,
    navigate,
    openSheet,
    currentUser,
    users,
    unreadNotificationsCount,
    realtimeStatus,
    t,
  } = useApp();

  // Fullscreen onboarding/auth flows render without side rail
  if (['splash', 'onboarding', 'login', 'signup'].includes(screen)) {
    return <>{children}</>;
  }

  const navItemCls = (active: boolean) =>
    `w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
      active
        ? 'bg-[#0B63F6]/10 text-[#0B63F6]'
        : 'text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F7F8FA] dark:hover:bg-[#131A2A]'
    }`;

  return (
    <div className="min-h-screen w-full flex bg-white dark:bg-[#0B0F19]">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-e border-[#E5E7EB] dark:border-[#243047] bg-white dark:bg-[#0B0F19] px-4 py-5 sticky top-0 h-screen justify-between">
        <div className="space-y-6">
          <button type="button" onClick={() => setActiveTab('feed')} className="px-2">
            <Wordmark size="md" />
          </button>

          <nav className="space-y-1">
            <button type="button" onClick={() => setActiveTab('feed')} className={navItemCls(screen === 'main' && activeTab === 'feed')}>
              <Home className="w-5 h-5" />
              {t('nav_feed')}
            </button>
            <button type="button" onClick={() => setActiveTab('shorts')} className={navItemCls(screen === 'main' && activeTab === 'shorts')}>
              <Clapperboard className="w-5 h-5" />
              {t('nav_shorts')}
            </button>
            <button type="button" onClick={() => setActiveTab('live')} className={navItemCls(screen === 'main' && activeTab === 'live')}>
              <Tv className="w-5 h-5" />
              {t('nav_live')}
            </button>
            <button type="button" onClick={() => setActiveTab('discover')} className={navItemCls(screen === 'main' && activeTab === 'discover')}>
              <Compass className="w-5 h-5" />
              {t('nav_discover')}
            </button>
            <div className="h-px bg-[#E5E7EB] dark:bg-[#243047] my-3" />
            <button type="button" onClick={() => navigate('search')} className={navItemCls(screen === 'search')}>
              <Search className="w-5 h-5" />
              {t('nav_search')}
            </button>
            <button type="button" onClick={() => navigate('notifications')} className={navItemCls(screen === 'notifications')}>
              <Bell className="w-5 h-5" />
              <span className="flex-1 text-start">{t('nav_notifications')}</span>
              {unreadNotificationsCount > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#EF1F2D] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>
            <button type="button" onClick={() => navigate('chats')} className={navItemCls(screen === 'chats' || screen === 'chat_detail')}>
              <MessageSquare className="w-5 h-5" />
              {t('nav_chats')}
            </button>
            <button type="button" onClick={() => navigate('meet')} className={navItemCls(screen === 'meet')}>
              <Video className="w-5 h-5" />
              {t('nav_meet')}
            </button>
            <button type="button" onClick={() => navigate('own_profile')} className={navItemCls(screen === 'own_profile')}>
              <User className="w-5 h-5" />
              {t('nav_profile')}
            </button>
            <button type="button" onClick={() => navigate('settings')} className={navItemCls(screen === 'settings')}>
              <Settings className="w-5 h-5" />
              {t('nav_settings')}
            </button>
          </nav>

          <button
            type="button"
            onClick={() => openSheet('create')}
            className="w-full h-11 rounded-full bg-gradient-to-r from-[#FF3D7F] to-[#FF6B4A] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-[#FF3D7F]/25 hover:opacity-95 transition-opacity"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            {t('nav_create')}
          </button>
        </div>

        <button
          type="button"
          onClick={() => navigate('own_profile')}
          className="flex items-center gap-3 p-2 rounded-xl hover:bg-[#F7F8FA] dark:hover:bg-[#131A2A] text-start"
        >
          <Avatar name={currentUser.name} src={currentUser.avatarUrl} size="sm" online />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">{currentUser.name}</p>
            <p className="text-[11px] text-[#64748B] truncate">@{currentUser.username}</p>
          </div>
        </button>
      </aside>

      {/* Main Content Canvas */}
      <main className="flex-1 min-w-0">{children}</main>

      {/* Desktop Right Quick Creators Panel on Feed */}
      {screen === 'main' && activeTab === 'feed' && (
        <aside className="hidden xl:flex flex-col w-80 shrink-0 border-s border-[#E5E7EB] dark:border-[#243047] bg-white dark:bg-[#0B0F19] px-5 py-6 sticky top-0 h-screen gap-6">
          <div className="rounded-2xl bg-[#F7F8FA] dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">{t('nav_live')}</p>
              <span className="text-[11px] font-semibold text-[#16A34A] capitalize">{realtimeStatus}</span>
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Sophia Miller is streaming live with 1.2K viewers.
            </p>
            <button
              type="button"
              onClick={() => setActiveTab('live')}
              className="w-full h-9 rounded-full bg-[#EF1F2D] text-white text-xs font-bold hover:bg-red-600 transition-colors"
            >
              Join Live Stream
            </button>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold text-[#64748B] dark:text-[#94A3B8] tracking-wide">
              Suggested Creators
            </h3>
            <div className="space-y-2.5">
              {users.slice(0, 4).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => navigate('other_profile', { profileId: u.id })}
                  className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-[#F7F8FA] dark:hover:bg-[#131A2A] text-start"
                >
                  <Avatar name={u.name} src={u.avatarUrl} gradient={u.accentGradient} size="sm" online={u.isOnline} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">{u.name}</p>
                    <p className="text-[11px] text-[#64748B] truncate">@{u.username}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </aside>
      )}
    </div>
  );
};
