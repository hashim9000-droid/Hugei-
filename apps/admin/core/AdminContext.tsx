import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { ADMIN_RTL_LOCALES, detectAdminLocale, tAdmin, type AdminLocale } from './i18n';
import { findNavItem } from './navConfig';
import { setAdminApiRole } from './apiClient';
import type { AdminRole, AdminRouteId, DateRangeFilter } from './types';

export type ThemeMode = 'system' | 'light' | 'dark';

interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'error';
}

interface AdminContextValue {
  route: AdminRouteId;
  openTabs: AdminRouteId[];
  navigate: (id: AdminRouteId) => void;
  closeTab: (id: AdminRouteId) => void;

  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;

  themeMode: ThemeMode;
  isDark: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;

  locale: AdminLocale;
  isRtl: boolean;
  setLocale: (loc: AdminLocale) => void;
  t: (key: string, fallback?: string) => string;

  role: AdminRole;
  setRole: (role: AdminRole) => void;
  canAccess: (id: AdminRouteId) => boolean;

  dateRange: DateRangeFilter;
  setDateRange: (range: DateRangeFilter) => void;

  globalSearchOpen: boolean;
  setGlobalSearchOpen: (open: boolean) => void;
  settingsDrawerOpen: boolean;
  setSettingsDrawerOpen: (open: boolean) => void;

  adminProfile: { name: string; email: string; avatarUrl: string };
  setAdminProfile: React.Dispatch<React.SetStateAction<{ name: string; email: string; avatarUrl: string }>>;

  pushToast: (message: string, tone?: 'info' | 'success' | 'error') => void;
  toasts: ToastItem[];
}

const AdminContext = createContext<AdminContextValue | null>(null);

function resolveDark(mode: ThemeMode): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches);
}

export const AdminProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AdminRouteId>('dashboard');
  const [openTabs, setOpenTabs] = useState<AdminRouteId[]>(['dashboard', 'analytics', 'vip-plan']);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('hugei_theme_mode') as ThemeMode | null;
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch {
      // ignore
    }
    return 'system';
  });
  const [isDark, setIsDark] = useState<boolean>(() => resolveDark(themeMode));
  const [locale, setLocaleState] = useState<AdminLocale>(() => detectAdminLocale());
  const [role, setRoleState] = useState<AdminRole>('super_admin');
  const [dateRange, setDateRange] = useState<DateRangeFilter>({
    from: '2026-11-26',
    to: '2026-12-25',
    label: 'Last 30 Days',
  });
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [settingsDrawerOpen, setSettingsDrawerOpen] = useState(false);
  const [adminProfile, setAdminProfile] = useState({
    name: 'Hashim Neama',
    email: 'hashim.neama.996zx@gmail.com',
    avatarUrl: '/src/assets/images/creator_portrait_aarav_1798243614944.jpg',
  });
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const isRtl = ADMIN_RTL_LOCALES.has(locale);

  useEffect(() => {
    const dark = resolveDark(themeMode);
    setIsDark(dark);
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem('hugei_theme_mode', themeMode);
    } catch {
      // ignore
    }
    if (themeMode !== 'system') return;
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const onChange = () => {
      const next = mq.matches;
      setIsDark(next);
      document.documentElement.classList.toggle('dark', next);
    };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, [themeMode]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    try {
      localStorage.setItem('hugei_locale', locale);
    } catch {
      // ignore
    }
  }, [locale, isRtl]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setGlobalSearchOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setGlobalSearchOpen(false);
        setSettingsDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const pushToast = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  const setRole = useCallback(
    (nextRole: AdminRole) => {
      setRoleState(nextRole);
      setAdminApiRole(nextRole);
      setOpenTabs((prev) => {
        const allowed = prev.filter((tabId) => {
          const tabMeta = findNavItem(tabId);
          return !tabMeta || tabMeta.roles.includes(nextRole);
        });
        return allowed.length ? allowed : ['dashboard'];
      });
      const item = findNavItem(route);
      if (item && !item.roles.includes(nextRole)) {
        setRoute('dashboard');
      }
      pushToast(`Switched preview role to ${nextRole.replace('_', ' ')}`, 'info');
    },
    [pushToast, route]
  );

  const canAccess = useCallback(
    (id: AdminRouteId) => {
      const item = findNavItem(id);
      if (!item) return true;
      return item.roles.includes(role);
    },
    [role]
  );

  const navigate = useCallback(
    (id: AdminRouteId) => {
      if (!canAccess(id)) {
        pushToast('Your current role does not have access to this section.', 'error');
        return;
      }
      setRoute(id);
      setMobileMenuOpen(false);
      setOpenTabs((prev) => (prev.includes(id) ? prev : [...prev.slice(-5), id]));
    },
    [canAccess, pushToast]
  );

  const closeTab = useCallback(
    (id: AdminRouteId) => {
      setOpenTabs((prev) => {
        if (prev.length <= 1) return prev;
        const next = prev.filter((tab) => tab !== id);
        if (route === id) setRoute(next[next.length - 1] || 'dashboard');
        return next;
      });
    },
    [route]
  );

  const setThemeMode = useCallback((mode: ThemeMode) => setThemeModeState(mode), []);
  const toggleTheme = useCallback(() => {
    setThemeModeState((prev) => {
      const currentlyDark = resolveDark(prev);
      return currentlyDark ? 'light' : 'dark';
    });
  }, []);

  const setLocale = useCallback((loc: AdminLocale) => setLocaleState(loc), []);
  const t = useCallback((key: string, fallback?: string) => tAdmin(locale, key, fallback), [locale]);

  const value = useMemo<AdminContextValue>(
    () => ({
      route,
      openTabs,
      navigate,
      closeTab,
      sidebarCollapsed,
      toggleSidebar: () => setSidebarCollapsed((c) => !c),
      mobileMenuOpen,
      setMobileMenuOpen,
      themeMode,
      isDark,
      setThemeMode,
      toggleTheme,
      locale,
      isRtl,
      setLocale,
      t,
      role,
      setRole,
      canAccess,
      dateRange,
      setDateRange,
      globalSearchOpen,
      setGlobalSearchOpen,
      settingsDrawerOpen,
      setSettingsDrawerOpen,
      adminProfile,
      setAdminProfile,
      pushToast,
      toasts,
    }),
    [
      route,
      openTabs,
      navigate,
      closeTab,
      sidebarCollapsed,
      mobileMenuOpen,
      themeMode,
      isDark,
      setThemeMode,
      toggleTheme,
      locale,
      isRtl,
      setLocale,
      t,
      role,
      setRole,
      canAccess,
      dateRange,
      globalSearchOpen,
      settingsDrawerOpen,
      adminProfile,
      pushToast,
      toasts,
    ]
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
};

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used inside AdminProvider');
  return ctx;
}
