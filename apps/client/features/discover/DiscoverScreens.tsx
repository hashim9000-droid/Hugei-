import React, { useState, useRef } from 'react';
import {
  RotateCcw,
  X,
  Star,
  Heart,
  Zap,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Check,
  ImagePlus,
  MessageSquare,
} from 'lucide-react';
import { useApp } from '../../core/store/AppContext';
import { Avatar, VerifiedBadge } from '../../components/Avatar';
import { ASSETS } from '../../core/data/seed';

// 22. Discover Swipe Cards (with smooth drag/swipe gesture)
export const DiscoverSwipeScreen: React.FC = () => {
  const { discoverDeck, discoverHistory, swipeDiscover, rewindDiscover, navigate, showToast, t } = useApp();
  const topCard = discoverDeck[0];
  const [dragX, setDragX] = useState(0);
  const startXRef = useRef<number | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    startXRef.current = e.clientX;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (startXRef.current === null) return;
    setDragX(e.clientX - startXRef.current);
  };
  const onPointerUp = () => {
    if (startXRef.current === null) return;
    if (dragX > 90) swipeDiscover('like');
    else if (dragX < -90) swipeDiscover('pass');
    startXRef.current = null;
    setDragX(0);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] lg:min-h-screen bg-white dark:bg-[#0B0F19] px-3 pt-3 pb-24 lg:pb-8 flex flex-col items-center">
      {/* Compact Discover Header */}
      <div className="w-full max-w-md flex items-center justify-between mb-3 px-1">
        <button
          type="button"
          onClick={() => navigate('likes')}
          className="flex items-center gap-1.5 text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#0B63F6]"
        >
          <Heart className="w-4 h-4 text-[#FF3D7F] fill-[#FF3D7F]" />
          <span>{t('tab_likes')}</span>
        </button>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Discover profile"
            onClick={() => navigate('discover_profile')}
            className="px-3 py-1.5 rounded-full bg-[#F7F8FA] dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
          >
            {t('btn_edit')}
          </button>
          <button
            type="button"
            aria-label={t('discover_prefs')}
            onClick={() => navigate('discover_prefs')}
            className="w-9 h-9 rounded-full bg-[#F7F8FA] dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC]"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Card Stack */}
      <div className="relative w-full max-w-md flex-1 min-h-[480px] max-h-[620px] flex flex-col justify-between gap-4">
        {topCard ? (
          <div
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            style={{
              transform: `translateX(${dragX}px) rotate(${dragX * 0.04}deg)`,
              transition: startXRef.current === null ? 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)' : 'none',
            }}
            className={`relative flex-1 rounded-[28px] overflow-hidden shadow-2xl cursor-grab active:cursor-grabbing select-none bg-gradient-to-br ${topCard.gradient}`}
          >
            {topCard.photoUrl && (
              <img
                src={topCard.photoUrl}
                alt={topCard.name}
                draggable={false}
                className="w-full h-full object-cover object-top"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent pointer-events-none" />

            {/* Swipe hint overlays */}
            {dragX > 40 && (
              <div className="absolute top-6 start-6 px-4 py-1 rounded-xl border-4 border-[#16A34A] text-[#16A34A] font-extrabold text-xl -rotate-12">
                LIKE
              </div>
            )}
            {dragX < -40 && (
              <div className="absolute top-6 end-6 px-4 py-1 rounded-xl border-4 border-[#EF1F2D] text-[#EF1F2D] font-extrabold text-xl rotate-12">
                PASS
              </div>
            )}

            <div className="absolute bottom-5 inset-x-5 text-white space-y-2.5">
              <div className="flex items-center gap-2">
                <h2 className="text-3xl font-extrabold tracking-tight">
                  {topCard.name} <span className="font-semibold tabular-nums">{topCard.age}</span>
                </h2>
                {topCard.isVerified && <VerifiedBadge className="w-5 h-5" />}
              </div>
              <p className="text-sm font-semibold text-white/95 tabular-nums">
                {topCard.matchPercent}% {t('match_percent')} · {topCard.distanceKm} km
              </p>
              <div className="flex flex-wrap gap-2">
                {topCard.interests.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/95 text-[#0B63F6] text-xs font-bold shadow"
                  >
                    {tag}
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 rounded-[28px] bg-[#F7F8FA] dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] flex flex-col items-center justify-center p-6 text-center space-y-3">
            <p className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">You are all caught up</p>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Tap Rewind or widen your Discover Preferences to meet more people.
            </p>
            <button
              type="button"
              onClick={rewindDiscover}
              className="px-5 py-2.5 rounded-full bg-[#0B63F6] text-white text-sm font-semibold"
            >
              Rewind Last Profile
            </button>
          </div>
        )}

        {/* 5 Circular Action Buttons */}
        <div className="flex items-center justify-between px-2">
          <button
            type="button"
            aria-label="Rewind"
            disabled={discoverHistory.length === 0}
            onClick={rewindDiscover}
            className="w-12 h-12 rounded-full bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] shadow-md text-[#64748B] disabled:opacity-40 flex items-center justify-center active:scale-95 transition-transform"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label="Pass"
            onClick={() => swipeDiscover('pass')}
            className="w-14 h-14 rounded-full bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] shadow-md text-[#FF3D7F] flex items-center justify-center active:scale-95 transition-transform"
          >
            <X className="w-7 h-7 stroke-[2.5]" />
          </button>
          <button
            type="button"
            aria-label="Super Like"
            onClick={() => swipeDiscover('super_like')}
            className="w-12 h-12 rounded-full bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] shadow-md text-[#F59E0B] flex items-center justify-center active:scale-95 transition-transform"
          >
            <Star className="w-6 h-6 fill-[#F59E0B]" />
          </button>
          <button
            type="button"
            aria-label="Like"
            onClick={() => swipeDiscover('like')}
            className="w-14 h-14 rounded-full bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] shadow-md text-[#16A34A] flex items-center justify-center active:scale-95 transition-transform"
          >
            <Heart className="w-7 h-7 fill-[#16A34A]" />
          </button>
          <button
            type="button"
            aria-label="Boost"
            onClick={() => showToast('Profile Boost activated for 30 min')}
            className="w-12 h-12 rounded-full bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] shadow-md text-[#9333EA] flex items-center justify-center active:scale-95 transition-transform"
          >
            <Zap className="w-5 h-5 fill-[#9333EA]" />
          </button>
        </div>
      </div>
    </div>
  );
};

// 23. It's a Match! Screen
export const MatchCelebrationScreen: React.FC = () => {
  const { matches, navigate, setActiveTab, t } = useApp();
  const count = Math.max(1, matches.length);
  const hero = matches[0];

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0F19] px-6 py-8 flex flex-col justify-between items-center text-center">
      <div className="w-full max-w-md flex justify-end">
        <button
          type="button"
          aria-label="Close"
          onClick={() => setActiveTab('discover')}
          className="w-10 h-10 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC]"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      <div className="max-w-md w-full space-y-6">
        <div className="space-y-2">
          <h1 className="text-4xl font-extrabold text-[#FF3D7F] tracking-tight italic">
            {t('its_a_match')}
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            {t('match_subtitle', { count })}
          </p>
        </div>

        {/* Stacked Match Cards */}
        <div className="relative h-64 flex items-center justify-center">
          <div className="w-40 h-52 rounded-3xl bg-[#0F172A] -rotate-12 -translate-x-10 shadow-xl" />
          <div className="w-40 h-52 rounded-3xl bg-slate-800 rotate-12 translate-x-10 shadow-xl" />
          <div className="absolute w-44 h-56 rounded-3xl overflow-hidden border-4 border-white dark:border-[#131A2A] shadow-2xl">
            <img
              src={hero?.photoUrl || ASSETS.sophiaPortrait}
              alt={hero?.name || 'Match'}
              className="w-full h-full object-cover object-top"
            />
          </div>
          <span className="absolute bottom-2 end-1/2 translate-x-20 w-12 h-12 rounded-full bg-gradient-to-tr from-[#FF3D7F] to-[#FF6B4A] text-white border-4 border-white dark:border-[#0B0F19] shadow-lg flex items-center justify-center">
            <Heart className="w-6 h-6 fill-current" />
          </span>
        </div>

        {/* Summary Card */}
        <button
          type="button"
          onClick={() => navigate('chat_detail', { conversationId: 'conv_sophia' })}
          className="w-full flex items-center justify-between p-4 rounded-2xl bg-[#FFF1F5] dark:bg-[#131A2A] border border-[#FF3D7F]/20 text-start"
        >
          <div>
            <p className="text-sm font-extrabold text-[#FF3D7F]">
              {t('people_match', { count })}
            </p>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {t('people_match_desc', { count })}
            </p>
          </div>
          <div className="flex items-center -space-x-2 rtl:space-x-reverse shrink-0">
            <img src={ASSETS.aaravPortrait} alt="Match 1" className="w-8 h-8 rounded-full border-2 border-white object-cover" />
            <img src={ASSETS.elenaPortrait} alt="Match 2" className="w-8 h-8 rounded-full border-2 border-white object-cover" />
            <span className="w-8 h-8 rounded-full bg-[#0B63F6] text-white border-2 border-white flex items-center justify-center">
              <MessageSquare className="w-3.5 h-3.5" />
            </span>
          </div>
        </button>
      </div>

      <div />
    </div>
  );
};

// 24. Likes Screen
export const LikesScreen: React.FC = () => {
  const { users, matches, youLikedIds, likedYouIds, superLikedIds, navigate, goBack, t } = useApp();
  const [tab, setTab] = useState<'likes' | 'super_likes' | 'match'>('likes');

  const getUsersByIds = (ids: string[]) => users.filter((u) => ids.includes(u.id));
  const youList = tab === 'super_likes' ? getUsersByIds(superLikedIds) : getUsersByIds(youLikedIds);
  const likedYouList = getUsersByIds(likedYouIds);

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0F19]">
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0B0F19]/95 backdrop-blur border-b border-[#E5E7EB] dark:border-[#243047]">
        <div className="max-w-xl mx-auto px-4 py-3 space-y-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={goBack}
              aria-label="Back"
              className="w-9 h-9 rounded-full bg-[#0B63F6] text-white flex items-center justify-center"
            >
              <ChevronLeft className="w-5 h-5 rtl-mirror" />
            </button>
            <h1 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] flex-1 text-center pe-9">
              {t('tab_likes')}
            </h1>
          </div>

          <div className="grid grid-cols-3 gap-1.5 bg-[#F7F8FA] dark:bg-[#131A2A] p-1 rounded-full">
            {(['likes', 'super_likes', 'match'] as const).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`py-2 rounded-full text-xs font-bold transition-colors ${
                  tab === id
                    ? 'bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A]'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                {id === 'likes' ? t('tab_likes') : id === 'super_likes' ? t('tab_super_likes') : t('tab_match')}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="max-w-xl mx-auto p-4 space-y-6">
        {tab === 'match' ? (
          <div className="space-y-3">
            {matches.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => navigate('chat_detail', { conversationId: 'conv_sophia' })}
                className="w-full flex items-center gap-3 p-3 rounded-2xl bg-[#F7F8FA] dark:bg-[#131A2A] text-start"
              >
                <Avatar name={m.name} src={m.photoUrl} gradient={m.gradient} size="md" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Matched with {m.name}
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    You liked each other · 2m ago
                  </p>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <>
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">{t('you_liked')}</h2>
                <span className="text-xs font-semibold text-[#0B63F6]">{t('see_all')}</span>
              </div>
              {youList.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => navigate('other_profile', { profileId: u.id })}
                  className="w-full flex items-center gap-3 p-3 rounded-2xl bg-[#F7F8FA] dark:bg-[#131A2A] text-start"
                >
                  <div className="relative">
                    <Avatar name={u.name} src={u.avatarUrl} gradient={u.accentGradient} size="md" />
                    <span
                      className={`absolute -bottom-0.5 -end-0.5 w-5 h-5 rounded-full text-white flex items-center justify-center border-2 border-white dark:border-[#131A2A] ${
                        tab === 'super_likes' ? 'bg-[#F59E0B]' : 'bg-[#EF1F2D]'
                      }`}
                    >
                      {tab === 'super_likes' ? <Star className="w-2.5 h-2.5 fill-current" /> : <Heart className="w-2.5 h-2.5 fill-current" />}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">{u.name}</p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">{u.bio}</p>
                  </div>
                  <span className="text-[11px] text-[#64748B]">2m ago</span>
                </button>
              ))}
            </section>

            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">{t('liked_you')}</h2>
                <span className="text-xs font-semibold text-[#0B63F6]">{t('see_all')}</span>
              </div>
              {likedYouList.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => navigate('other_profile', { profileId: u.id })}
                  className="w-full flex items-center gap-3 p-3 rounded-2xl bg-[#F7F8FA] dark:bg-[#131A2A] text-start"
                >
                  <Avatar name={u.name} src={u.avatarUrl} gradient={u.accentGradient} size="md" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">{u.name}</p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">{u.bio}</p>
                  </div>
                  <span className="text-[11px] text-[#64748B]">2m ago</span>
                </button>
              ))}
            </section>
          </>
        )}
      </div>
    </div>
  );
};

// 25. Discover Preferences Screen
export const DiscoverPreferencesScreen: React.FC = () => {
  const { discoverPrefs, setDiscoverPrefs, goBack, showToast, t } = useApp();
  const [local, setLocal] = useState(discoverPrefs);

  const rows = [
    { label: t('pref_interests'), value: local.interests.join(', ') || 'Select' },
    { label: t('pref_gender'), value: local.gender },
    { label: t('pref_languages'), value: local.languages.join(', ') || 'Select' },
    { label: t('pref_education'), value: local.education },
    { label: t('pref_family'), value: local.familyPlans },
  ];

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
          <h1 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">{t('discover_prefs')}</h1>
        </div>
      </header>

      <div className="max-w-xl mx-auto p-5 space-y-6">
        <div className="space-y-2">
          <div className="flex justify-between text-sm font-semibold">
            <span>{t('pref_age')}</span>
            <span className="tabular-nums text-[#64748B]">
              {local.ageMin}-{local.ageMax}
            </span>
          </div>
          <input
            type="range"
            min={21}
            max={60}
            value={local.ageMax}
            onChange={(e) => setLocal({ ...local, ageMax: Number(e.target.value) })}
            className="w-full accent-[#0B63F6]"
          />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-sm font-semibold">
            <span>{t('pref_distance')}</span>
            <span className="tabular-nums text-[#0B63F6]">{local.distanceKm} km</span>
          </div>
          <input
            type="range"
            min={5}
            max={250}
            value={local.distanceKm}
            onChange={(e) => setLocal({ ...local, distanceKm: Number(e.target.value) })}
            className="w-full accent-[#0B63F6]"
          />
        </div>

        <div className="flex items-center justify-between py-2">
          <span className="flex items-center gap-2 text-sm font-semibold">
            <VerifiedBadge className="w-5 h-5" />
            {t('pref_verified_only')}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={local.verifiedOnly}
            onClick={() => setLocal({ ...local, verifiedOnly: !local.verifiedOnly })}
            className={`w-12 h-7 rounded-full transition-colors p-0.5 ${
              local.verifiedOnly ? 'bg-[#0B63F6]' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
                local.verifiedOnly ? 'translate-x-5 rtl:-translate-x-5' : ''
              }`}
            />
          </button>
        </div>

        <div className="divide-y divide-[#E5E7EB]/60 dark:divide-[#243047]">
          {rows.map((r) => (
            <button
              key={r.label}
              type="button"
              onClick={() => showToast(`Updated ${r.label}`)}
              className="w-full flex items-center justify-between py-3.5 text-sm"
            >
              <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">{r.label}</span>
              <span className="flex items-center gap-1 text-[#0B63F6] font-medium">
                {r.value}
                <ChevronRight className="w-4 h-4 text-[#64748B] rtl-mirror" />
              </span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setDiscoverPrefs(local);
            showToast('Preferences saved');
            goBack();
          }}
          className="w-full h-12 rounded-full bg-[#0B63F6] hover:bg-[#0952CC] text-white font-bold text-sm"
        >
          {t('btn_save_prefs')}
        </button>
      </div>
    </div>
  );
};

// 26. Discover Profile Setting Screen
export const DiscoverProfileSettingScreen: React.FC = () => {
  const { goBack, showToast, t } = useApp();
  const [photos, setPhotos] = useState<string[]>([ASSETS.aaravPortrait, ASSETS.sophiaPortrait]);
  const [bio, setBio] = useState('Explorer & Tech Enthusiast');

  const fields = [
    { label: t('pref_interests'), value: 'Select' },
    { label: t('pref_gender'), value: 'Male' },
    { label: t('field_dob'), value: '1/1/2000' },
    { label: t('pref_languages'), value: 'Select' },
    { label: t('pref_education'), value: 'Select' },
    { label: t('pref_family'), value: 'Select' },
    { label: t('field_personality'), value: 'Select' },
    { label: t('field_comm'), value: 'Select' },
    { label: t('field_intent'), value: 'Select' },
    { label: t('field_location'), value: 'Select' },
  ];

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
          <h1 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">{t('discover_setting')}</h1>
        </div>
      </header>

      <div className="max-w-xl mx-auto p-5 space-y-5">
        <div className="space-y-2">
          <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">Photos</p>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{t('photos_limit')}</p>
          <div className="flex items-center gap-3 flex-wrap pt-1">
            {photos.length < 5 && (
              <button
                type="button"
                onClick={() => setPhotos((p) => [...p, ASSETS.elenaPortrait].slice(0, 5))}
                className="w-20 h-24 rounded-2xl border-2 border-dashed border-[#0B63F6]/40 bg-[#F7F8FA] dark:bg-[#131A2A] flex flex-col items-center justify-center gap-1 text-[10px] font-semibold text-[#64748B]"
              >
                <ImagePlus className="w-5 h-5 text-[#0B63F6]" />
                {t('upload_photo')}
              </button>
            )}
            {photos.map((src, i) => (
              <div key={`${src}_${i}`} className="relative w-20 h-24 rounded-2xl overflow-hidden shadow">
                <img src={src} alt={`Profile ${i + 1}`} className="w-full h-full object-cover" />
                <button
                  type="button"
                  aria-label="Remove photo"
                  onClick={() => setPhotos((p) => p.filter((_, idx) => idx !== i))}
                  className="absolute top-1 end-1 w-5 h-5 rounded-full bg-[#EF1F2D] text-white flex items-center justify-center"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">{t('field_bio')}</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full p-3.5 rounded-2xl bg-[#F7F8FA] dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] text-sm outline-none focus:ring-2 focus:ring-[#0B63F6]"
          />
        </div>

        <div className="divide-y divide-[#E5E7EB]/60 dark:divide-[#243047]">
          {fields.map((f) => (
            <button
              key={f.label}
              type="button"
              onClick={() => showToast(`Edit ${f.label}`)}
              className="w-full flex items-center justify-between py-3 text-sm"
            >
              <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">{f.label}</span>
              <span className={`flex items-center gap-1 font-medium ${f.value === 'Select' ? 'text-[#64748B]' : 'text-[#0B63F6]'}`}>
                {f.value}
                <ChevronRight className="w-4 h-4 rtl-mirror" />
              </span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            showToast('Discover profile saved');
            goBack();
          }}
          className="w-full h-12 rounded-full bg-[#0B63F6] hover:bg-[#0952CC] text-white font-bold text-sm"
        >
          {t('btn_submit')}
        </button>
      </div>
    </div>
  );
};
