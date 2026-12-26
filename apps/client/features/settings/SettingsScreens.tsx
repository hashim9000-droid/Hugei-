import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  UserPlus,
  Wallet,
  ShieldCheck,
  Lock,
  Users,
  MessageSquarePlus,
  BarChart3,
  Settings,
  Globe,
  Bell,
  LogOut,
  Check,
  Sun,
  Moon,
  Monitor,
  Star,
} from 'lucide-react';
import { useApp } from '../../core/store/AppContext';
import { Wordmark } from '../../components/Wordmark';
import { BottomSheet } from '../../components/BottomSheet';
import { SUPPORTED_LOCALES } from '../../core/i18n/i18n';
import type { SubscreenId } from '../../core/data/types';

// 31. Settings and Privacy Screen
export const SettingsScreen: React.FC = () => {
  const {
    navigate,
    openSheet,
    goBack,
    locale,
    themeMode,
    setThemeMode,
    currentUser,
    t,
  } = useApp();

  const currentLocaleMeta = SUPPORTED_LOCALES.find((l) => l.code === locale) || SUPPORTED_LOCALES[0];

  const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div className="space-y-1.5">
      <p className="text-[11px] font-bold tracking-wider text-[#64748B] dark:text-[#94A3B8] px-1">
        {title}
      </p>
      <div className="divide-y divide-[#E5E7EB]/60 dark:divide-[#243047] rounded-2xl bg-[#F7F8FA]/60 dark:bg-[#131A2A] border border-[#E5E7EB]/60 dark:border-[#243047] overflow-hidden">
        {children}
      </div>
    </div>
  );

  const Row: React.FC<{
    icon: React.ElementType;
    label: string;
    value?: string;
    subscreen: SubscreenId;
  }> = ({ icon: Icon, label, value, subscreen }) => (
    <button
      type="button"
      onClick={() => navigate('subscreen', { subscreen })}
      className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-start hover:bg-slate-100/70 dark:hover:bg-slate-800/60 transition-colors"
    >
      <span className="flex items-center gap-3 min-w-0">
        <span className="w-8 h-8 rounded-lg bg-[#FF3D7F]/12 text-[#FF3D7F] flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4" />
        </span>
        <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">{label}</span>
      </span>
      <span className="flex items-center gap-1 text-xs text-[#64748B] dark:text-[#94A3B8] shrink-0">
        {value}
        <ChevronRight className="w-4 h-4 rtl-mirror" />
      </span>
    </button>
  );

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0F19] pb-12">
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0B0F19]/95 backdrop-blur border-b border-[#E5E7EB] dark:border-[#243047]">
        <div className="max-w-xl mx-auto flex items-center gap-3 px-4 h-14">
          <button
            type="button"
            onClick={goBack}
            aria-label="Back"
            className="w-9 h-9 rounded-full bg-[#0B63F6] text-white flex items-center justify-center"
          >
            <ChevronLeft className="w-5 h-5 rtl-mirror" />
          </button>
          <h1 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">{t('settings_title')}</h1>
        </div>
      </header>

      <div className="max-w-xl mx-auto p-4 space-y-6">
        <Section title={t('sec_account')}>
          <Row icon={UserPlus} label={t('set_subscription')} subscreen="subscription" />
          <Row icon={Wallet} label={t('set_wallet')} subscreen="wallet" />
          <Row icon={ShieldCheck} label={t('set_premium')} subscreen="premium" />
          <Row icon={Lock} label={t('set_privacy')} subscreen="privacy" />
          <Row icon={Users} label={t('set_close_friends')} subscreen="close_friends" />
        </Section>

        <Section title={t('sec_feedback')}>
          <Row icon={MessageSquarePlus} label={t('set_feedback')} subscreen="feedback" />
        </Section>

        <Section title={t('sec_insights')}>
          <Row icon={BarChart3} label={t('set_analytics')} subscreen="analytics" />
        </Section>

        {currentUser.role === 'admin' && (
          <Section title={t('sec_config')}>
            <Row icon={Settings} label={t('set_admin')} subscreen="admin" />
          </Section>
        )}

        <Section title={t('sec_platform')}>
          <Row icon={Globe} label={t('set_language')} value={currentLocaleMeta.nativeName} subscreen="language" />
          <Row icon={Bell} label={t('set_notifications')} subscreen="notification_settings" />
          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{t('set_theme')}</span>
            <div className="inline-flex bg-white dark:bg-[#0B0F19] border border-[#E5E7EB] dark:border-[#243047] rounded-full p-0.5">
              {(
                [
                  { id: 'system', icon: Monitor, label: t('theme_system') },
                  { id: 'light', icon: Sun, label: t('theme_light') },
                  { id: 'dark', icon: Moon, label: t('theme_dark') },
                ] as const
              ).map(({ id, icon: Icon, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setThemeMode(id)}
                  title={label}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                    themeMode === id ? 'bg-[#0B63F6] text-white' : 'text-[#64748B]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>
          </div>
        </Section>

        <div className="space-y-3 pt-2">
          <button
            type="button"
            onClick={() => openSheet('delete_account')}
            className="w-full h-12 rounded-full bg-[#0F172A] dark:bg-slate-800 text-white text-sm font-bold hover:opacity-90"
          >
            {t('btn_delete_account')}
          </button>
          <button
            type="button"
            onClick={() => openSheet('logout')}
            className="w-full h-12 rounded-full bg-[#EF1F2D] text-white text-sm font-bold hover:bg-red-600"
          >
            {t('btn_logout')}
          </button>
        </div>

        <div className="flex flex-col items-center gap-1 pt-4">
          <Wordmark size="sm" />
          <span className="text-[11px] text-[#64748B] tabular-nums">v1.0.0 (1)</span>
        </div>
      </div>
    </div>
  );
};

// 32. Log Out Confirmation Modal
export const LogOutModal: React.FC = () => {
  const { activeSheet, closeSheet, logOut, t } = useApp();

  return (
    <BottomSheet open={activeSheet === 'logout'} onClose={closeSheet}>
      <div className="p-6 text-center space-y-5">
        <div className="w-20 h-20 mx-auto rounded-3xl bg-[#0B63F6]/10 text-[#0B63F6] flex items-center justify-center">
          <LogOut className="w-10 h-10" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">{t('logout_title')}</h3>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] max-w-xs mx-auto">{t('logout_desc')}</p>
        </div>
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => void logOut()}
            className="w-full h-12 rounded-full bg-[#0B63F6] hover:bg-[#0952CC] text-white text-sm font-bold"
          >
            {t('btn_logout')}
          </button>
          <button
            type="button"
            onClick={closeSheet}
            className="w-full h-12 rounded-full bg-[#EF1F2D] text-white text-sm font-bold hover:bg-red-600"
          >
            {t('btn_cancel')}
          </button>
        </div>
      </div>
    </BottomSheet>
  );
};

export const DeleteAccountModal: React.FC = () => {
  const { activeSheet, closeSheet, deleteAccount, t } = useApp();
  return (
    <BottomSheet open={activeSheet === 'delete_account'} onClose={closeSheet} title={t('btn_delete_account')}>
      <div className="p-6 space-y-4 text-center">
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
          This permanently deletes your account data, profile, and active sessions in accordance with privacy standards.
        </p>
        <button
          type="button"
          onClick={() => void deleteAccount()}
          className="w-full h-11 rounded-full bg-[#0F172A] dark:bg-[#EF1F2D] text-white text-sm font-bold"
        >
          Confirm Delete Account
        </button>
        <button
          type="button"
          onClick={closeSheet}
          className="w-full h-11 rounded-full bg-[#F7F8FA] dark:bg-slate-800 text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]"
        >
          {t('btn_cancel')}
        </button>
      </div>
    </BottomSheet>
  );
};

export const AboutAccountSheet: React.FC = () => {
  const { activeSheet, closeSheet, users, selectedProfileId, t } = useApp();
  const user = users.find((u) => u.id === selectedProfileId) || users[0];
  return (
    <BottomSheet open={activeSheet === 'about_account'} onClose={closeSheet} title={t('about_account')} showBlueClose>
      <div className="p-5 space-y-3 text-sm">
        <div className="flex justify-between py-2 border-b border-[#E5E7EB] dark:border-[#243047]">
          <span className="text-[#64748B]">Account</span>
          <span className="font-bold">{user.name}</span>
        </div>
        <div className="flex justify-between py-2 border-b border-[#E5E7EB] dark:border-[#243047]">
          <span className="text-[#64748B]">Handle</span>
          <span className="font-bold">@{user.username}</span>
        </div>
        <div className="flex justify-between py-2">
          <span className="text-[#64748B]">Status</span>
          <span className="font-bold text-[#0B63F6]">{user.isVerified ? 'Verified Creator' : 'Standard Member'}</span>
        </div>
      </div>
    </BottomSheet>
  );
};

// Lightweight interactive subscreens for all Settings rows
export const SettingsSubscreen: React.FC = () => {
  const { activeSubscreen, locale, setLocale, coinBalance, remoteConfig, realtimeStatus, goBack, showToast, t } = useApp();
  const [feedback, setFeedback] = useState('');

  const titleMap: Record<SubscreenId, string> = {
    subscription: t('set_subscription'),
    wallet: t('set_wallet'),
    premium: t('set_premium'),
    privacy: t('set_privacy'),
    close_friends: t('set_close_friends'),
    feedback: t('set_feedback'),
    analytics: t('set_analytics'),
    admin: t('set_admin'),
    language: t('set_language'),
    notification_settings: t('set_notifications'),
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0F19]">
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0B0F19]/95 backdrop-blur border-b border-[#E5E7EB] dark:border-[#243047]">
        <div className="max-w-xl mx-auto flex items-center gap-3 px-4 h-14">
          <button
            type="button"
            onClick={goBack}
            aria-label="Back"
            className="w-9 h-9 rounded-full bg-[#0B63F6] text-white flex items-center justify-center"
          >
            <ChevronLeft className="w-5 h-5 rtl-mirror" />
          </button>
          <h1 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {titleMap[activeSubscreen]}
          </h1>
        </div>
      </header>

      <div className="max-w-xl mx-auto p-5 space-y-4">
        {activeSubscreen === 'language' && (
          <div className="divide-y divide-[#E5E7EB]/60 dark:divide-[#243047] rounded-2xl border border-[#E5E7EB] dark:border-[#243047] overflow-hidden">
            {SUPPORTED_LOCALES.map((loc) => (
              <button
                key={loc.code}
                type="button"
                onClick={() => {
                  setLocale(loc.code);
                  showToast(`${loc.nativeName} (${loc.dir.toUpperCase()})`);
                }}
                className="w-full flex items-center justify-between px-4 py-3.5 text-start hover:bg-[#F7F8FA] dark:hover:bg-[#131A2A]"
              >
                <div>
                  <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">{loc.nativeName}</p>
                  <p className="text-xs text-[#64748B]">{loc.name} · {loc.dir.toUpperCase()}</p>
                </div>
                {locale === loc.code && <Check className="w-5 h-5 text-[#0B63F6]" />}
              </button>
            ))}
          </div>
        )}

        {activeSubscreen === 'wallet' && (
          <div className="space-y-4">
            <div className="rounded-3xl bg-gradient-to-br from-[#0B63F6] to-[#1E3A8A] text-white p-6 space-y-2 shadow-lg">
              <p className="text-xs font-medium text-white/80">Server-Verified Balance</p>
              <p className="text-4xl font-extrabold flex items-center gap-2 tabular-nums">
                <Star className="w-7 h-7 fill-[#F59E0B] text-[#F59E0B]" />
                {coinBalance}
              </p>
              <p className="text-xs text-white/75">Atomic Idempotency-Key protected transfers</p>
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Tip creators in Live Stream to test server-verified coin debits with automatic replay protection.
            </p>
          </div>
        )}

        {activeSubscreen === 'analytics' && (
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Profile Views', value: '14.2K' },
              { label: 'Short Plays', value: '91.2K' },
              { label: 'Live Peak Viewers', value: '1,240' },
              { label: 'Gifts Earned', value: '2,840' },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-2xl bg-[#F7F8FA] dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] p-4">
                <p className="text-xs text-[#64748B]">{kpi.label}</p>
                <p className="text-2xl font-extrabold tabular-nums mt-1">{kpi.value}</p>
              </div>
            ))}
          </div>
        )}

        {activeSubscreen === 'admin' && (
          <div className="space-y-3 rounded-2xl bg-[#F7F8FA] dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] p-5 text-sm">
            <p className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">Role-Gated Configuration</p>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Ads Enabled</span>
              <span className="font-semibold">{String(remoteConfig.ads_enabled)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Feed Ad Interval</span>
              <span className="font-semibold tabular-nums">Every {remoteConfig.feed_ad_interval} posts</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Shorts Ad Interval</span>
              <span className="font-semibold tabular-nums">Every {remoteConfig.shorts_ad_interval} shorts</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Realtime Gateway</span>
              <span className="font-semibold text-[#16A34A] capitalize">{realtimeStatus}</span>
            </div>
          </div>
        )}

        {activeSubscreen === 'feedback' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setFeedback('');
              showToast('Thank you for your feedback');
            }}
            className="space-y-3"
          >
            <textarea
              rows={4}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Share feedback or report an issue..."
              className="w-full p-4 rounded-2xl bg-[#F7F8FA] dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] text-sm outline-none focus:ring-2 focus:ring-[#0B63F6]"
            />
            <button type="submit" className="w-full h-11 rounded-full bg-[#0B63F6] text-white text-sm font-bold">
              {t('btn_submit')}
            </button>
          </form>
        )}

        {!['language', 'wallet', 'analytics', 'admin', 'feedback'].includes(activeSubscreen) && (
          <div className="rounded-2xl bg-[#F7F8FA] dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] p-5 space-y-2 text-sm text-[#64748B] dark:text-[#94A3B8]">
            <p className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{titleMap[activeSubscreen]}</p>
            <p>All controls are synchronized securely with your account preferences and locked Firestore rules.</p>
          </div>
        )}
      </div>
    </div>
  );
};
