import React, { useMemo, useState } from 'react';
import { Settings, Search, X, Monitor, Sun, Moon, Globe2, ArrowRight } from 'lucide-react';
import { useAdmin } from '../core/AdminContext';
import { ADMIN_LOCALES } from '../core/i18n';
import { ALL_NAV_ITEMS } from '../core/navConfig';
import { AdminIcon } from './AdminIcon';

export const AdminOverlays: React.FC<{ onOpenConsumerApp: () => void }> = ({ onOpenConsumerApp }) => {
  const {
    globalSearchOpen,
    setGlobalSearchOpen,
    settingsDrawerOpen,
    setSettingsDrawerOpen,
    navigate,
    role,
    themeMode,
    setThemeMode,
    locale,
    setLocale,
    sidebarCollapsed,
    toggleSidebar,
    toasts,
    t,
  } = useAdmin();

  const [query, setQuery] = useState('');

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_NAV_ITEMS.filter((item) => item.roles.includes(role)).filter((item) => {
      if (!q) return true;
      return (
        item.fallbackLabel.toLowerCase().includes(q) ||
        t(item.labelKey, item.fallbackLabel).toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [query, role, t]);

  return (
    <>
      {/* Floating Settings Gear pinned to inline-end edge */}
      <button
        type="button"
        onClick={() => setSettingsDrawerOpen(true)}
        aria-label="Open workspace settings"
        className="fixed end-0 top-1/2 -translate-y-1/2 z-40 w-10 h-11 rounded-s-xl bg-gradient-to-b from-[#5B6BFF] to-[#6366F1] text-white shadow-lg flex items-center justify-center hover:opacity-95 transition-opacity"
      >
        <Settings className="w-4 h-4" />
      </button>

      {/* Global Search Command Palette */}
      {globalSearchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-black/50 backdrop-blur-[2px] animate-fade-in">
          <button type="button" className="fixed inset-0 cursor-default" onClick={() => setGlobalSearchOpen(false)} />
          <div className="relative z-10 w-full max-w-lg rounded-2xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] shadow-2xl overflow-hidden animate-modal-pop">
            <div className="flex items-center gap-3 px-4 py-3 border-b border-[#E5E7EB] dark:border-[#243047]">
              <Search className="w-4 h-4 text-[#64748B]" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('global_search')}
                className="flex-1 bg-transparent text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#94A3B8] outline-none"
              />
              <button
                type="button"
                onClick={() => setGlobalSearchOpen(false)}
                className="p-1 rounded-lg hover:bg-[#F4F6FB] dark:hover:bg-[#1C2538] text-[#64748B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-0.5">
              {searchResults.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    navigate(item.id);
                    setGlobalSearchOpen(false);
                    setQuery('');
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F4F6FB] dark:hover:bg-[#1C2538] transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <AdminIcon name={item.icon} className="w-4 h-4 text-[#5B6BFF]" />
                    <span>{t(item.labelKey, item.fallbackLabel)}</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8] rtl-mirror" />
                </button>
              ))}
              {searchResults.length === 0 && (
                <p className="py-8 text-center text-xs text-[#64748B]">{t('no_results')}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quick Theme / Language / Layout Drawer */}
      {settingsDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button type="button" className="fixed inset-0 bg-black/40 cursor-default" onClick={() => setSettingsDrawerOpen(false)} />
          <div className="relative z-10 w-80 max-w-[90vw] h-full bg-white dark:bg-[#131A2A] border-s border-[#E5E7EB] dark:border-[#243047] shadow-2xl p-5 overflow-y-auto space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB] dark:border-[#243047]">
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">Workspace Preferences</h3>
              <button
                type="button"
                onClick={() => setSettingsDrawerOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#F4F6FB] dark:hover:bg-[#1C2538]"
              >
                <X className="w-4 h-4 text-[#64748B]" />
              </button>
            </div>

            {/* Theme Mode */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">Appearance</p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'system' as const, label: 'System', icon: Monitor },
                  { id: 'light' as const, label: 'Light', icon: Sun },
                  { id: 'dark' as const, label: 'Dark', icon: Moon },
                ].map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setThemeMode(id)}
                    className={`flex flex-col items-center gap-1.5 py-2.5 rounded-xl border text-xs font-medium transition-colors ${
                      themeMode === id
                        ? 'border-[#5B6BFF] bg-[#5B6BFF]/10 text-[#5B6BFF]'
                        : 'border-[#E5E7EB] dark:border-[#243047] text-[#475569] dark:text-[#CBD5E1]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Sidebar Layout */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">Sidebar Layout</p>
              <button
                type="button"
                onClick={toggleSidebar}
                className="w-full py-2.5 px-3 rounded-xl border border-[#E5E7EB] dark:border-[#243047] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F4F6FB] dark:hover:bg-[#1C2538] text-start"
              >
                {sidebarCollapsed ? 'Expand navigation sidebar' : 'Collapse navigation sidebar'}
              </button>
            </div>

            {/* Language Selector (12 Locales with auto RTL/LTR) */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">Language & Direction (12 Locales)</p>
              <div className="grid grid-cols-2 gap-1.5">
                {ADMIN_LOCALES.map((loc) => (
                  <button
                    key={loc.code}
                    type="button"
                    onClick={() => setLocale(loc.code)}
                    className={`px-3 py-2 rounded-xl border text-xs font-medium text-start transition-colors ${
                      locale === loc.code
                        ? 'border-[#5B6BFF] bg-[#5B6BFF]/10 text-[#5B6BFF]'
                        : 'border-[#E5E7EB] dark:border-[#243047] text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F4F6FB] dark:hover:bg-[#1C2538]'
                    }`}
                  >
                    <div className="truncate">{loc.nativeName}</div>
                    <div className="text-[10px] opacity-70">{loc.code.toUpperCase()} · {loc.dir.toUpperCase()}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[#E5E7EB] dark:border-[#243047]">
              <button
                type="button"
                onClick={() => {
                  setSettingsDrawerOpen(false);
                  onOpenConsumerApp();
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-[#5B6BFF] to-[#6366F1] text-white text-xs font-semibold"
              >
                <Globe2 className="w-4 h-4" />
                {t('open_consumer_app')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Stack */}
      <div className="fixed bottom-5 end-5 z-[60] flex flex-col gap-2 max-w-sm">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold shadow-xl border animate-modal-pop ${
              toast.tone === 'error'
                ? 'bg-[#EF4444] border-[#DC2626] text-white'
                : toast.tone === 'success'
                  ? 'bg-[#16A34A] border-[#15803D] text-white'
                  : 'bg-[#0F172A] dark:bg-white border-transparent text-white dark:text-[#0F172A]'
            }`}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </>
  );
};
