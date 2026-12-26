import React from 'react';
import { PanelLeftClose, PanelLeftOpen, LogOut, X } from 'lucide-react';
import { ADMIN_NAV_GROUPS } from '../core/navConfig';
import { useAdmin } from '../core/AdminContext';
import { AdminIcon } from './AdminIcon';

export const AdminSidebar: React.FC<{ onOpenConsumerApp: () => void }> = ({ onOpenConsumerApp }) => {
  const { route, navigate, sidebarCollapsed, toggleSidebar, mobileMenuOpen, setMobileMenuOpen, role, t, pushToast } = useAdmin();

  const renderNavBody = (compact: boolean) => (
    <div className="flex flex-col h-full">
      {/* Brand Lockup */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#E5E7EB] dark:border-[#243047] shrink-0">
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="flex items-center gap-2.5 min-w-0 text-start"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#5B6BFF] to-[#6366F1] flex items-center justify-center text-white font-extrabold text-sm shrink-0">
            h
          </div>
          {!compact && (
            <span className="text-lg font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap">
              hugei
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Toggle sidebar"
          className="hidden lg:inline-flex p-1.5 rounded-lg text-[#64748B] hover:bg-[#F4F6FB] dark:hover:bg-[#1C2538] transition-colors shrink-0"
        >
          {compact ? (
            <PanelLeftOpen className="w-4 h-4 rtl-mirror" />
          ) : (
            <PanelLeftClose className="w-4 h-4 rtl-mirror" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded-lg text-[#64748B] hover:bg-[#F4F6FB] dark:hover:bg-[#1C2538]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 13 RBAC-Filtered Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 no-scrollbar">
        {ADMIN_NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) => item.roles.includes(role));
          if (visibleItems.length === 0) return null;

          return (
            <div key={group.id}>
              {!compact && (
                <p className="px-2.5 mb-1.5 text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">
                  {t(group.labelKey, group.fallbackLabel)}
                </p>
              )}
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const isActive = route === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      title={compact ? t(item.labelKey, item.fallbackLabel) : undefined}
                      className={`w-full flex items-center ${
                        compact ? 'justify-center px-2' : 'justify-between px-2.5'
                      } py-2 rounded-xl text-[13px] font-medium transition-all ${
                        isActive
                          ? 'bg-gradient-to-r from-[#5B6BFF] to-[#6366F1] text-white shadow-sm'
                          : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F4F6FB] dark:hover:bg-[#1C2538] hover:text-[#0F172A] dark:hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <AdminIcon name={item.icon} className="w-4 h-4 shrink-0" />
                        {!compact && (
                          <span className="truncate whitespace-nowrap">
                            {t(item.labelKey, item.fallbackLabel)}
                          </span>
                        )}
                      </span>
                      {!compact && item.badgeCount !== undefined && (
                        <span
                          className={`text-[11px] font-semibold tabular-nums ${
                            isActive ? 'text-white/90' : 'text-[#EF4444]'
                          }`}
                        >
                          {item.badgeCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Logout & App Switcher */}
        <div className="pt-2 border-t border-[#E5E7EB] dark:border-[#243047] space-y-1">
          <button
            type="button"
            onClick={onOpenConsumerApp}
            className={`w-full flex items-center ${
              compact ? 'justify-center px-2' : 'gap-2.5 px-2.5'
            } py-2 rounded-xl text-[13px] font-medium text-[#5B6BFF] hover:bg-[#5B6BFF]/10 transition-colors`}
          >
            <AdminIcon name="Globe2" className="w-4 h-4 shrink-0" />
            {!compact && <span className="truncate whitespace-nowrap">{t('open_consumer_app')}</span>}
          </button>
          <button
            type="button"
            onClick={() => pushToast('Session lock simulated — production signs out via Firebase Auth.', 'info')}
            className={`w-full flex items-center ${
              compact ? 'justify-center px-2' : 'gap-2.5 px-2.5'
            } py-2 rounded-xl text-[13px] font-medium text-[#EF4444] hover:bg-[#EF4444]/10 transition-colors`}
          >
            <LogOut className="w-4 h-4 shrink-0 rtl-mirror" />
            {!compact && <span className="truncate whitespace-nowrap">{t('nav_logout')}</span>}
          </button>
        </div>
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 h-screen sticky top-0 bg-white dark:bg-[#131A2A] border-e border-[#E5E7EB] dark:border-[#243047] transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[76px]' : 'w-[260px]'
        }`}
      >
        {renderNavBody(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Close overlay"
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] h-full bg-white dark:bg-[#131A2A] border-e border-[#E5E7EB] dark:border-[#243047] shadow-2xl">
            {renderNavBody(false)}
          </aside>
        </div>
      )}
    </>
  );
};
