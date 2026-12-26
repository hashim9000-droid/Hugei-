import React, { useState } from 'react';
import { Bell, Menu, Moon, Search, Sun, X, Shield } from 'lucide-react';
import { useAdmin } from '../core/AdminContext';
import { findNavItem } from '../core/navConfig';
import { ROLE_META, type AdminRole } from '../core/types';

export const AdminTopbar: React.FC = () => {
  const {
    route,
    openTabs,
    navigate,
    closeTab,
    isDark,
    toggleTheme,
    setMobileMenuOpen,
    setGlobalSearchOpen,
    adminProfile,
    role,
    setRole,
    canAccess,
    t,
  } = useAdmin();

  const [notifOpen, setNotifOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);

  const notifications = [
    { id: 'n1', title: 'Withdrawal request WD-4021', time: '4m ago', target: 'withdraw-request' as const },
    { id: 'n2', title: 'New verification batch (12 pending)', time: '22m ago', target: 'verification' as const },
    { id: 'n3', title: 'Post PST-98412 reached 4 reports', time: '1h ago', target: 'report-management' as const },
  ].filter((n) => canAccess(n.target));

  return (
    <header className="sticky top-0 z-30 h-16 px-4 lg:px-6 flex items-center justify-between gap-4 bg-white/95 dark:bg-[#131A2A]/95 backdrop-blur-md border-b border-[#E5E7EB] dark:border-[#243047]">
      {/* Left / Start: Mobile menu + Closable Route Tab Chips */}
      <div className="flex items-center gap-2 min-w-0 flex-1 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open menu"
          className="lg:hidden p-2 rounded-xl text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F4F6FB] dark:hover:bg-[#1C2538] shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-1.5 min-w-0">
          {openTabs.map((tabId) => {
            const meta = findNavItem(tabId);
            const active = route === tabId;
            return (
              <div
                key={tabId}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors border ${
                  active
                    ? 'bg-[#5B6BFF]/10 border-[#5B6BFF]/30 text-[#5B6BFF]'
                    : 'bg-[#F4F6FB] dark:bg-[#0B0F19] border-transparent text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                <button type="button" onClick={() => navigate(tabId)} className="whitespace-nowrap">
                  {meta ? t(meta.labelKey, meta.fallbackLabel) : tabId}
                </button>
                {openTabs.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Close ${tabId}`}
                    onClick={() => closeTab(tabId)}
                    className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Right / End: Global Search, Theme, Notifications, Admin Profile & RBAC Switcher */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setGlobalSearchOpen(true)}
          className="inline-flex items-center gap-2 px-2.5 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white hover:bg-[#F4F6FB] dark:hover:bg-[#1C2538] transition-colors"
          aria-label="Global search"
        >
          <Search className="w-4 h-4" />
          <span className="hidden md:inline text-xs whitespace-nowrap">{t('search_placeholder')}</span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="p-2 rounded-xl text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F4F6FB] dark:hover:bg-[#1C2538] transition-colors"
        >
          {isDark ? <Sun className="w-4 h-4 text-[#F59E0B]" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((o) => !o);
              setRoleOpen(false);
            }}
            aria-label="Notifications"
            className="relative p-2 rounded-xl text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F4F6FB] dark:hover:bg-[#1C2538] transition-colors"
          >
            <Bell className="w-4 h-4" />
            {notifications.length > 0 && (
              <span className="absolute top-1.5 end-1.5 w-2 h-2 rounded-full bg-[#EF4444]" />
            )}
          </button>

          {notifOpen && (
            <>
              <button type="button" className="fixed inset-0 z-30 cursor-default" onClick={() => setNotifOpen(false)} />
              <div className="absolute end-0 mt-2 z-40 w-80 max-w-[90vw] rounded-2xl border border-[#E5E7EB] dark:border-[#243047] bg-white dark:bg-[#131A2A] shadow-xl p-2 animate-modal-pop">
                <div className="px-3 py-2 border-b border-[#E5E7EB] dark:border-[#243047] flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Notifications</span>
                  <span className="text-[11px] text-[#EF4444] font-semibold tabular-nums">{notifications.length} unread</span>
                </div>
                <div className="py-1">
                  {notifications.length === 0 ? (
                    <p className="px-3 py-4 text-xs text-[#64748B] text-center">No notifications for your role.</p>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          navigate(n.target);
                          setNotifOpen(false);
                        }}
                        className="w-full text-start px-3 py-2.5 rounded-xl hover:bg-[#F4F6FB] dark:hover:bg-[#1C2538] transition-colors"
                      >
                        <p className="text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC]">{n.title}</p>
                        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5 tabular-nums">{n.time}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Admin Avatar & RBAC Preview Role Switcher */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setRoleOpen((o) => !o);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2.5 ps-1.5 pe-2 py-1 rounded-xl hover:bg-[#F4F6FB] dark:hover:bg-[#1C2538] transition-colors"
          >
            <img
              src={adminProfile.avatarUrl}
              alt={adminProfile.name}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover ring-2 ring-[#5B6BFF]/25"
            />
            <div className="hidden sm:block text-start leading-tight">
              <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap">{adminProfile.name}</p>
              <p className={`text-[11px] font-medium whitespace-nowrap ${ROLE_META[role].badgeClass}`}>
                {ROLE_META[role].label}
              </p>
            </div>
          </button>

          {roleOpen && (
            <>
              <button type="button" className="fixed inset-0 z-30 cursor-default" onClick={() => setRoleOpen(false)} />
              <div className="absolute end-0 mt-2 z-40 w-56 rounded-2xl border border-[#E5E7EB] dark:border-[#243047] bg-white dark:bg-[#131A2A] shadow-xl p-2 animate-modal-pop">
                <button
                  type="button"
                  onClick={() => {
                    navigate('profile');
                    setRoleOpen(false);
                  }}
                  className="w-full text-start px-3 py-2 rounded-xl text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F4F6FB] dark:hover:bg-[#1C2538]"
                >
                  {t('nav_profile')}
                </button>
                <div className="my-1.5 border-t border-[#E5E7EB] dark:border-[#243047]" />
                <p className="px-3 py-1 text-[11px] font-semibold text-[#94A3B8] flex items-center gap-1.5">
                  <Shield className="w-3 h-3" />
                  Preview RBAC Role
                </p>
                {(['super_admin', 'moderator', 'finance', 'support'] as AdminRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setRole(r);
                      setRoleOpen(false);
                    }}
                    className={`w-full text-start px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      role === r
                        ? 'bg-[#5B6BFF]/10 text-[#5B6BFF]'
                        : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F4F6FB] dark:hover:bg-[#1C2538]'
                    }`}
                  >
                    {ROLE_META[r].label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
