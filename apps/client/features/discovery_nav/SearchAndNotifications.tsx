import React, { useState, useMemo } from 'react';
import { ChevronLeft, Search, Hash, MapPin, X } from 'lucide-react';
import { useApp } from '../../core/store/AppContext';
import { Avatar } from '../../components/Avatar';
import type { NotificationItem } from '../../core/data/types';

// 9. Search / Recent Screen
export const SearchScreen: React.FC = () => {
  const { recentSearches, removeRecentSearch, clearRecentSearches, addRecentSearch, goBack, navigate, t } = useApp();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return recentSearches;
    return recentSearches.filter(
      (r) => r.title.toLowerCase().includes(q) || r.subtitle.toLowerCase().includes(q)
    );
  }, [query, recentSearches]);

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0F19]">
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0B0F19]/95 backdrop-blur border-b border-[#E5E7EB] dark:border-[#243047]">
        <div className="max-w-xl mx-auto flex items-center gap-3 px-4 h-14">
          <button
            type="button"
            onClick={goBack}
            aria-label="Back"
            className="w-9 h-9 rounded-full bg-[#0B63F6] text-white flex items-center justify-center shrink-0"
          >
            <ChevronLeft className="w-5 h-5 rtl-mirror" />
          </button>
          <form
            className="flex-1 flex items-center gap-2 h-10 px-3.5 rounded-full bg-[#F7F8FA] dark:bg-[#131A2A]"
            onSubmit={(e) => {
              e.preventDefault();
              addRecentSearch(query);
            }}
          >
            <Search className="w-4 h-4 text-[#64748B]" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('search_placeholder')}
              className="flex-1 bg-transparent text-sm outline-none text-[#0F172A] dark:text-[#F8FAFC]"
            />
          </form>
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 py-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">{t('recent')}</h2>
          {recentSearches.length > 0 && (
            <button
              type="button"
              onClick={clearRecentSearches}
              className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] hover:text-[#0B63F6]"
            >
              {t('show_all')}
            </button>
          )}
        </div>

        <div className="space-y-1">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 py-2.5 px-2 rounded-xl hover:bg-[#F7F8FA] dark:hover:bg-[#131A2A] transition-colors"
            >
              <button
                type="button"
                onClick={() =>
                  item.kind === 'user'
                    ? navigate('other_profile', { profileId: 'sophia_m' })
                    : addRecentSearch(item.title)
                }
                className="flex items-center gap-3 flex-1 min-w-0 text-start"
              >
                {item.kind === 'user' ? (
                  <Avatar name={item.title} src={item.avatarUrl} gradient={item.accentGradient} size="md" />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-[#F7F8FA] dark:bg-slate-800 border border-[#E5E7EB] dark:border-[#243047] flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] shrink-0">
                    {item.kind === 'hashtag' ? <Hash className="w-5 h-5" /> : <MapPin className="w-5 h-5" />}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">{item.subtitle}</p>
                </div>
              </button>
              <button
                type="button"
                aria-label="Remove"
                onClick={() => removeRecentSearch(item.id)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#64748B] hover:text-[#EF1F2D]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
          {filtered.length === 0 && (
            <p className="text-center text-sm text-[#64748B] py-12">No recent items found.</p>
          )}
        </div>
      </div>
    </div>
  );
};

// 10. Notifications Screen (12 filter chips)
const NOTIF_FILTERS: Array<{ id: 'all' | NotificationItem['category']; labelKey: string }> = [
  { id: 'all', labelKey: 'notif_all' },
  { id: 'likes', labelKey: 'notif_likes' },
  { id: 'comment', labelKey: 'notif_comment' },
  { id: 'follower', labelKey: 'notif_follower' },
  { id: 'subscribe', labelKey: 'notif_subscribe' },
  { id: 'report', labelKey: 'notif_report' },
  { id: 'admin', labelKey: 'notif_admin' },
  { id: 'mention', labelKey: 'notif_mention' },
  { id: 'withdrawal', labelKey: 'notif_withdrawal' },
  { id: 'verification', labelKey: 'notif_verification' },
  { id: 'deposit', labelKey: 'notif_deposit' },
  { id: 'calls', labelKey: 'notif_calls' },
];

export const NotificationsScreen: React.FC = () => {
  const { notifications, toggleNotificationFollow, goBack, t } = useApp();
  const [filter, setFilter] = useState<'all' | NotificationItem['category']>('all');

  const items = filter === 'all' ? notifications : notifications.filter((n) => n.category === filter);

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0F19]">
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0B0F19]/95 backdrop-blur border-b border-[#E5E7EB] dark:border-[#243047]">
        <div className="max-w-xl mx-auto flex items-center gap-3 px-4 h-14">
          <button
            type="button"
            onClick={goBack}
            aria-label="Back"
            className="w-9 h-9 rounded-full bg-[#0B63F6] text-white flex items-center justify-center shrink-0"
          >
            <ChevronLeft className="w-5 h-5 rtl-mirror" />
          </button>
          <h1 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {t('nav_notifications')}
          </h1>
        </div>

        {/* 12 Filter Chips */}
        <div className="max-w-xl mx-auto flex items-center gap-2 overflow-x-auto no-scrollbar px-4 py-2.5">
          {NOTIF_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                filter === f.id
                  ? 'bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A]'
                  : 'text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F7F8FA] dark:hover:bg-[#131A2A]'
              }`}
            >
              {t(f.labelKey)}
            </button>
          ))}
        </div>
      </header>

      <div className="max-w-xl mx-auto divide-y divide-[#E5E7EB]/60 dark:divide-[#243047]/70 px-4">
        {items.map((n) => (
          <div key={n.id} className="flex items-center gap-3 py-3.5">
            <Avatar name={n.actorName} src={n.actorAvatar} gradient={n.actorGradient} size="md" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                {n.title}
              </p>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate mt-0.5">
                {n.subtitle} · {n.timeAgo}
              </p>
            </div>
            {n.showFollowButton && (
              <button
                type="button"
                onClick={() => toggleNotificationFollow(n.id)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-colors ${
                  n.isFollowing
                    ? 'bg-[#F7F8FA] dark:bg-slate-800 border border-[#E5E7EB] dark:border-[#243047] text-[#0F172A] dark:text-[#F8FAFC]'
                    : 'bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A]'
                }`}
              >
                {n.isFollowing ? t('btn_following') : t('btn_follow')}
              </button>
            )}
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-center text-sm text-[#64748B] py-16">No notifications in this category yet.</p>
        )}
      </div>
    </div>
  );
};
