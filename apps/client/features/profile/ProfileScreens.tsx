import React, { useState } from 'react';
import {
  ChevronLeft,
  MoreVertical,
  MessageSquare,
  Lock,
  Play,
  Settings,
  Pencil,
  Ban,
  AlertCircle,
  Camera,
} from 'lucide-react';
import { useApp } from '../../core/store/AppContext';
import { Avatar, VerifiedBadge } from '../../components/Avatar';
import { BottomSheet } from '../../components/BottomSheet';
import { ASSETS } from '../../core/data/seed';
import { formatCompactNumber } from '../../core/i18n/i18n';

const GRID_IMAGES = [
  ASSETS.mountainPeaks,
  ASSETS.tokyoNeon,
  ASSETS.elenaPortrait,
  ASSETS.desertCover,
  ASSETS.sophiaPortrait,
  ASSETS.aaravPortrait,
];

// 27. Other User Profile
export const OtherUserProfileScreen: React.FC = () => {
  const { users, selectedProfileId, toggleFollowUser, toggleSubscribeUser, openSheet, navigate, goBack, locale, t } = useApp();
  const profile = users.find((u) => u.id === selectedProfileId) || users[0];
  const [tab, setTab] = useState<'posts' | 'subscribers' | 'shorts'>('posts');

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0F19] pb-16">
      <div className="max-w-2xl mx-auto">
        {/* Cover Banner */}
        <div className={`relative h-44 bg-gradient-to-r ${profile.accentGradient}`}>
          {profile.coverUrl && (
            <img src={profile.coverUrl} alt="Cover" className="w-full h-full object-cover" />
          )}
          <div className="absolute top-3 inset-x-3 flex items-center justify-between">
            <button
              type="button"
              onClick={goBack}
              aria-label="Back"
              className="w-9 h-9 rounded-xl bg-white/90 text-[#0F172A] flex items-center justify-center shadow"
            >
              <ChevronLeft className="w-5 h-5 rtl-mirror" />
            </button>
            <button
              type="button"
              aria-label="Profile options"
              onClick={() => openSheet('profile_options', { profileId: profile.id })}
              className="w-9 h-9 rounded-xl bg-white/90 text-[#0F172A] flex items-center justify-center shadow"
            >
              <MoreVertical className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Avatar + Bio */}
        <div className="px-4 -mt-10 space-y-3">
          <div className="inline-block rounded-full ring-4 ring-white dark:ring-[#0B0F19]">
            <Avatar name={profile.name} src={profile.avatarUrl} gradient={profile.accentGradient} size="xl" />
          </div>

          <div>
            <h1 className="text-xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
              {profile.name}
              {profile.isVerified && <VerifiedBadge className="w-4 h-4" />}
              <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">@{profile.username}</span>
            </h1>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 tabular-nums">
              <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{formatCompactNumber(profile.followersCount, locale)}</strong> {t('followers')}
              <span className="mx-2">·</span>
              <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{profile.followingCount}</strong> {t('following')}
            </p>
            <p className="text-sm text-[#0F172A] dark:text-slate-200 mt-2">{profile.bio}</p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => toggleFollowUser(profile.id)}
              className={`h-10 px-6 rounded-full text-sm font-bold transition-colors ${
                profile.isFollowing
                  ? 'bg-[#F7F8FA] dark:bg-slate-800 border border-[#E5E7EB] dark:border-[#243047] text-[#0F172A] dark:text-[#F8FAFC]'
                  : 'bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A]'
              }`}
            >
              {profile.isFollowing ? t('btn_following') : t('btn_follow')}
            </button>
            <button
              type="button"
              onClick={() => toggleSubscribeUser(profile.id)}
              className="flex-1 h-10 rounded-full bg-[#0B63F6] hover:bg-[#0952CC] text-white text-sm font-bold"
            >
              {profile.isSubscribed ? 'Subscribed' : t('btn_subscribe')}
            </button>
            <button
              type="button"
              aria-label="Message"
              onClick={() => navigate('chat_detail', { conversationId: 'conv_sophia' })}
              className="w-10 h-10 rounded-full bg-[#F7F8FA] dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC]"
            >
              <MessageSquare className="w-4 h-4" />
            </button>
          </div>

          {/* Tabs */}
          <div className="grid grid-cols-3 border-b border-[#E5E7EB] dark:border-[#243047] pt-2">
            {(['posts', 'subscribers', 'shorts'] as const).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`py-2.5 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
                  tab === id
                    ? 'border-[#0F172A] dark:border-white text-[#0F172A] dark:text-white'
                    : 'border-transparent text-[#64748B]'
                }`}
              >
                {id === 'posts' ? t('tab_posts') : id === 'subscribers' ? t('tab_subscribers') : t('nav_shorts')}
              </button>
            ))}
          </div>
        </div>

        {/* Grids */}
        {tab === 'posts' && (
          <div className="grid grid-cols-3 gap-0.5 pt-0.5">
            {GRID_IMAGES.map((src, i) => (
              <img key={i} src={src} alt={`Post ${i + 1}`} className="w-full aspect-square object-cover" />
            ))}
          </div>
        )}

        {tab === 'subscribers' && (
          <div className="grid grid-cols-3 gap-1 p-1">
            {[ASSETS.sophiaPortrait, ASSETS.elenaPortrait].map((src, i) => (
              <button
                key={i}
                type="button"
                onClick={() => toggleSubscribeUser(profile.id)}
                className="relative aspect-square rounded-lg overflow-hidden"
              >
                <img
                  src={src}
                  alt="Subscriber exclusive"
                  className={`w-full h-full object-cover ${profile.isSubscribed ? '' : 'blur-lg scale-110'}`}
                />
                {!profile.isSubscribed && (
                  <div className="absolute inset-0 bg-black/45 flex items-center justify-center text-white">
                    <Lock className="w-6 h-6" />
                  </div>
                )}
              </button>
            ))}
          </div>
        )}

        {tab === 'shorts' && (
          <div className="grid grid-cols-3 gap-0.5 pt-0.5">
            {GRID_IMAGES.map((src, i) => (
              <div key={i} className="relative aspect-[3/4] overflow-hidden">
                <img src={src} alt={`Short ${i + 1}`} className="w-full h-full object-cover" />
                <div className="absolute bottom-1.5 start-1.5 flex items-center gap-1 text-[10px] font-bold text-white drop-shadow tabular-nums">
                  <Play className="w-3 h-3 fill-white" />
                  {6430 - i * 420}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// 28. Profile Option Bottom Sheet
export const ProfileOptionSheet: React.FC = () => {
  const { activeSheet, closeSheet, selectedProfileId, blockUser, reportContent, t } = useApp();

  return (
    <BottomSheet open={activeSheet === 'profile_options'} onClose={closeSheet} title={t('profile_option')}>
      <div className="p-4 space-y-2.5">
        <button
          type="button"
          onClick={() => blockUser(selectedProfileId)}
          className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-[#F7F8FA] dark:bg-slate-800/80 text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]"
        >
          <Ban className="w-5 h-5 text-[#EF1F2D]" />
          {t('block_user')}
        </button>
        <button
          type="button"
          onClick={() => void reportContent('user', selectedProfileId)}
          className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-[#F7F8FA] dark:bg-slate-800/80 text-sm font-medium text-[#EF1F2D]"
        >
          <AlertCircle className="w-5 h-5" />
          {t('report_account')}
        </button>
      </div>
    </BottomSheet>
  );
};

// 29. Own Profile Screen
export const OwnProfileScreen: React.FC = () => {
  const { currentUser, posts, navigate, goBack, locale, t } = useApp();
  const [tab, setTab] = useState<'posts' | 'subscribers' | 'shorts' | 'save'>('posts');
  const savedPosts = posts.filter((p) => p.isSaved);

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0F19] pb-20">
      <div className="max-w-2xl mx-auto">
        <div className="relative h-44 bg-gradient-to-r from-[#0B63F6] to-[#1E3A8A]">
          {currentUser.coverUrl && (
            <img src={currentUser.coverUrl} alt="Own cover" className="w-full h-full object-cover" />
          )}
          <button
            type="button"
            onClick={goBack}
            aria-label="Back"
            className="absolute top-3 start-3 w-9 h-9 rounded-xl bg-white/90 text-[#0F172A] flex items-center justify-center shadow"
          >
            <ChevronLeft className="w-5 h-5 rtl-mirror" />
          </button>
          <div className="absolute top-3 end-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('edit_profile')}
              className="h-9 px-3.5 rounded-full bg-white/90 text-[#0F172A] text-xs font-bold flex items-center gap-1.5 shadow"
            >
              <Pencil className="w-3.5 h-3.5" />
              {t('btn_edit')}
            </button>
            <button
              type="button"
              aria-label={t('nav_settings')}
              onClick={() => navigate('settings')}
              className="w-9 h-9 rounded-full bg-white/90 text-[#0F172A] flex items-center justify-center shadow"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-4 -mt-10 space-y-3">
          <div className="inline-block rounded-full ring-4 ring-white dark:ring-[#0B0F19]">
            <Avatar name={currentUser.name} src={currentUser.avatarUrl} gradient={currentUser.accentGradient} size="xl" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
              {currentUser.name}
              {currentUser.isVerified && <VerifiedBadge className="w-4 h-4" />}
              <span className="text-xs font-medium text-[#64748B]">@{currentUser.username}</span>
            </h1>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 tabular-nums">
              <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{formatCompactNumber(currentUser.followersCount, locale)}</strong> {t('followers')}
              <span className="mx-2">·</span>
              <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{currentUser.followingCount}</strong> {t('following')}
            </p>
            <p className="text-sm text-[#0F172A] dark:text-slate-200 mt-1.5">{currentUser.bio}</p>
          </div>

          <div className="grid grid-cols-4 border-b border-[#E5E7EB] dark:border-[#243047] pt-2">
            {(['posts', 'subscribers', 'shorts', 'save'] as const).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`py-2.5 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
                  tab === id
                    ? 'border-[#0F172A] dark:border-white text-[#0F172A] dark:text-white'
                    : 'border-transparent text-[#64748B]'
                }`}
              >
                {id === 'posts'
                  ? t('tab_posts')
                  : id === 'subscribers'
                  ? t('tab_subscribers')
                  : id === 'shorts'
                  ? t('nav_shorts')
                  : t('tab_save')}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-0.5 pt-0.5">
          {tab === 'save'
            ? savedPosts.map((p) => (
                <img
                  key={p.id}
                  src={p.media[0]?.url || ASSETS.mountainPeaks}
                  alt={p.caption}
                  className="w-full aspect-square object-cover"
                />
              ))
            : GRID_IMAGES.map((src, i) => (
                <img key={i} src={src} alt={`Tile ${i + 1}`} className="w-full aspect-square object-cover" />
              ))}
        </div>
      </div>
    </div>
  );
};

// 30. Edit Profile Screen
export const EditProfileScreen: React.FC = () => {
  const { currentUser, updateCurrentUser, goBack, t } = useApp();
  const [name, setName] = useState(currentUser.name);
  const [username, setUsername] = useState(currentUser.username);
  const [bio, setBio] = useState(currentUser.bio);
  const [gender, setGender] = useState<'male' | 'female'>(currentUser.gender);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateCurrentUser({ name: name.trim() || currentUser.name, username: username.replace(/^@/, ''), bio, gender });
    goBack();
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
          <h1 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">{t('edit_profile')}</h1>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="max-w-xl mx-auto pb-10 space-y-5">
        <div className="relative h-40 bg-slate-300 dark:bg-slate-800 flex items-center justify-center">
          <Camera className="w-7 h-7 text-white/90" />
          <div className="absolute -bottom-9 start-5 w-20 h-20 rounded-full bg-slate-400 border-4 border-white dark:border-[#0B0F19] flex items-center justify-center text-white">
            <Camera className="w-6 h-6" />
          </div>
        </div>

        <div className="px-5 pt-8 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">{t('field_name')}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 px-4 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-white dark:bg-[#131A2A] text-sm outline-none focus:ring-2 focus:ring-[#0B63F6]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">{t('field_username')}</label>
            <input
              type="text"
              value={`@${username.replace(/^@/, '')}`}
              onChange={(e) => setUsername(e.target.value.replace(/^@/, ''))}
              className="w-full h-11 px-4 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-white dark:bg-[#131A2A] text-sm outline-none focus:ring-2 focus:ring-[#0B63F6]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">{t('field_bio')}</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full p-4 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-white dark:bg-[#131A2A] text-sm outline-none focus:ring-2 focus:ring-[#0B63F6]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">{t('pref_gender')}</label>
            <div className="grid grid-cols-2 gap-3">
              {(['male', 'female'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  className={`h-11 rounded-xl border text-sm font-semibold transition-colors ${
                    gender === g
                      ? 'border-[#0B63F6] bg-[#0B63F6]/10 text-[#0B63F6]'
                      : 'border-[#E5E7EB] dark:border-[#243047] text-[#64748B]'
                  }`}
                >
                  {g === 'male' ? t('male') : t('female')}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-12 mt-4 rounded-full bg-[#0B63F6] hover:bg-[#0952CC] text-white text-sm font-bold"
          >
            {t('btn_update_profile')}
          </button>
        </div>
      </form>
    </div>
  );
};
