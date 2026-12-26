import React, { useState } from 'react';
import { Heart, MessageCircle, Send, MoreVertical, UserMinus, Info, AlertCircle, Play, ChevronUp, ChevronDown } from 'lucide-react';
import { useApp } from '../../core/store/AppContext';
import { Avatar, VerifiedBadge } from '../../components/Avatar';
import { BottomSheet } from '../../components/BottomSheet';
import { AdSlot } from '../../core/ads/ads';
import { formatCompactNumber } from '../../core/i18n/i18n';
import { safeMediaUrl } from '../../core/resilience/ErrorBoundary';
import type { ShortItem } from '../../core/data/types';

// 16. Shorts Player (Vertical Pager with AdMob full-screen Ad slide after every 4th short)
export const ShortsPlayerScreen: React.FC = () => {
  const { shorts, remoteConfig, toggleShortLike, toggleFollowUser, openSheet, navigate, locale, t } = useApp();
  const [activeIdx, setActiveIdx] = useState(0);

  // Inject full-screen Ad slide after every 4 shorts (positions 5, 10, 15...)
  const slides: Array<{ kind: 'short'; data: ShortItem } | { kind: 'ad'; slotIndex: number }> = [];
  shorts.forEach((short, idx) => {
    slides.push({ kind: 'short', data: short });
    const interval = Math.max(2, remoteConfig.shorts_ad_interval || 4);
    if (remoteConfig.ads_enabled && (idx + 1) % interval === 0) {
      slides.push({ kind: 'ad', slotIndex: Math.floor((idx + 1) / interval) - 1 });
    }
  });

  const current = slides[activeIdx] || slides[0];

  return (
    <div className="relative h-[calc(100vh-4rem)] lg:h-screen w-full bg-[#0B0F19] overflow-hidden flex items-center justify-center">
      <div className="relative w-full h-full lg:max-w-[440px] lg:h-[92vh] lg:rounded-3xl overflow-hidden bg-black shadow-2xl">
        {current.kind === 'ad' ? (
          <AdSlot placement="shorts_fullscreen" slotIndex={current.slotIndex} />
        ) : (
          <div className={`relative w-full h-full bg-gradient-to-br ${current.data.gradient}`}>
            {safeMediaUrl(current.data.mediaUrl) ? (
              <img
                src={safeMediaUrl(current.data.mediaUrl)!}
                alt={current.data.caption}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Play className="w-16 h-16 text-white/30" />
              </div>
            )}

            {/* Measured bottom contrast scrim */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/25 pointer-events-none" />

            {/* Right Action Rail */}
            <div className="absolute end-3 bottom-24 flex flex-col items-center gap-5 text-white">
              <button
                type="button"
                onClick={() => toggleShortLike(current.data.id)}
                className="flex flex-col items-center gap-1"
              >
                <Heart
                  className={`w-7 h-7 transition-transform active:scale-125 ${
                    current.data.isLiked ? 'text-[#EF1F2D] fill-[#EF1F2D]' : 'text-white'
                  }`}
                />
                <span className="text-xs font-semibold tabular-nums">
                  {formatCompactNumber(current.data.likesCount, locale)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => openSheet('comments', { postId: 'post_1' })}
                className="flex flex-col items-center gap-1"
              >
                <MessageCircle className="w-7 h-7" />
                <span className="text-xs font-semibold tabular-nums">{current.data.commentsCount}</span>
              </button>

              <button
                type="button"
                aria-label="Share short"
                onClick={() => openSheet('share')}
                className="flex flex-col items-center gap-1"
              >
                <Send className="w-6 h-6" />
              </button>

              <button
                type="button"
                aria-label="Short options"
                onClick={() => openSheet('short_options', { shortId: current.data.id, profileId: current.data.authorId })}
                className="flex flex-col items-center"
              >
                <MoreVertical className="w-6 h-6" />
              </button>
            </div>

            {/* Bottom-Left Creator Overlay */}
            <div className="absolute start-4 end-16 bottom-6 text-white space-y-2">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate('other_profile', { profileId: current.data.authorId })}
                  className="flex items-center gap-2"
                >
                  <Avatar name={current.data.authorName} src={current.data.authorAvatar} gradient={current.data.authorGradient} size="sm" />
                  <span className="text-sm font-bold flex items-center gap-1">
                    {current.data.authorName}
                    {current.data.isVerified && <VerifiedBadge className="w-3.5 h-3.5" />}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleFollowUser(current.data.authorId)}
                  className="px-3 py-1 rounded-full border border-white/60 bg-white/10 backdrop-blur text-xs font-semibold"
                >
                  {current.data.isFollowing ? t('btn_unfollow') : t('btn_follow')}
                </button>
              </div>
              <p className="text-sm leading-snug text-white/95">{current.data.caption}</p>
              <p className="text-xs font-semibold text-sky-300">
                {current.data.hashtags.join(' ')}
              </p>
            </div>
          </div>
        )}

        {/* Vertical Slide Navigation Buttons (great for mouse/desktop & touch accessibility) */}
        <div className="absolute end-3 top-1/2 -translate-y-1/2 flex flex-col gap-2 z-20">
          <button
            type="button"
            disabled={activeIdx === 0}
            aria-label="Previous short"
            onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
            className="w-9 h-9 rounded-full bg-black/45 backdrop-blur text-white flex items-center justify-center disabled:opacity-30 hover:bg-black/70"
          >
            <ChevronUp className="w-5 h-5" />
          </button>
          <button
            type="button"
            disabled={activeIdx >= slides.length - 1}
            aria-label="Next short"
            onClick={() => setActiveIdx((i) => Math.min(slides.length - 1, i + 1))}
            className="w-9 h-9 rounded-full bg-black/45 backdrop-blur text-white flex items-center justify-center disabled:opacity-30 hover:bg-black/70"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
        </div>

        {/* Slide Index Indicator */}
        <div className="absolute top-3 end-3 px-2.5 py-0.5 rounded-full bg-black/45 backdrop-blur text-white text-[11px] font-semibold tabular-nums">
          {activeIdx + 1}/{slides.length}
        </div>
      </div>
    </div>
  );
};

// 17. Short Options Bottom Sheet
export const ShortOptionsSheet: React.FC = () => {
  const { activeSheet, closeSheet, sheetShortId, shorts, toggleFollowUser, reportContent, openSheet, t } = useApp();
  const short = shorts.find((s) => s.id === sheetShortId);

  return (
    <BottomSheet open={activeSheet === 'short_options'} onClose={closeSheet} title={short?.authorName || 'Short'}>
      <div className="p-4 space-y-2.5">
        <button
          type="button"
          onClick={() => {
            if (short) toggleFollowUser(short.authorId);
            closeSheet();
          }}
          className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-[#F7F8FA] dark:bg-slate-800/80 text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]"
        >
          <UserMinus className="w-5 h-5 text-[#64748B]" />
          {t('btn_unfollow')}
        </button>
        <button
          type="button"
          onClick={() => openSheet('about_account', { profileId: short?.authorId })}
          className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-[#F7F8FA] dark:bg-slate-800/80 text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]"
        >
          <Info className="w-5 h-5 text-[#64748B]" />
          {t('about_account')}
        </button>
        <button
          type="button"
          onClick={() => void reportContent('short', sheetShortId || 'unknown')}
          className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-[#F7F8FA] dark:bg-slate-800/80 text-sm font-medium text-[#EF1F2D]"
        >
          <AlertCircle className="w-5 h-5" />
          {t('report_short')}
        </button>
      </div>
    </BottomSheet>
  );
};
