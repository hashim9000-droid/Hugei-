import React, { useState, useEffect } from 'react';
import {
  X,
  UserPlus,
  Clock,
  Eye,
  Coins,
  Gift,
  Send,
  ChevronDown,
  ChevronUp,
  Tv,
  Search,
  ChevronLeft,
  Star,
} from 'lucide-react';
import { useApp } from '../../core/store/AppContext';
import { Avatar, VerifiedBadge } from '../../components/Avatar';
import { BottomSheet } from '../../components/BottomSheet';
import { ASSETS, GIFTS_SEED } from '../../core/data/seed';
import { formatNumber } from '../../core/i18n/i18n';

// 18. Live Stream Screen
export const LiveStreamScreen: React.FC = () => {
  const {
    liveComments,
    liveCoins,
    sendLiveComment,
    openSheet,
    navigate,
    realtimeStatus,
    t,
  } = useApp();
  const [elapsedSec, setElapsedSec] = useState(13);
  const [chatVisible, setChatVisible] = useState(true);
  const [message, setMessage] = useState('');
  const [followedHost, setFollowedHost] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const ss = String(elapsedSec % 60).padStart(2, '0');

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    sendLiveComment(message);
    setMessage('');
  };

  return (
    <div className="relative h-[calc(100vh-4rem)] lg:h-screen w-full bg-[#0B0F19] overflow-hidden flex items-center justify-center">
      <div className="relative w-full h-full lg:max-w-[460px] lg:h-[92vh] lg:rounded-3xl overflow-hidden bg-black shadow-2xl">
        {/* Full-bleed stream background */}
        <img
          src={ASSETS.elenaPortrait}
          alt="Sophia live stream"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/45 pointer-events-none" />

        {/* Top Bar */}
        <div className="absolute top-3 inset-x-3 space-y-2.5 z-10">
          <div className="flex items-center justify-between gap-2">
            {/* Host Pill */}
            <div className="flex items-center gap-2 bg-black/45 backdrop-blur-md rounded-full pe-1.5 ps-1 py-1">
              <button
                type="button"
                onClick={() => navigate('other_profile', { profileId: 'sophia_m' })}
                className="flex items-center gap-2"
              >
                <Avatar name="Sophia Miller" src={ASSETS.sophiaPortrait} size="xs" />
                <span className="text-xs font-bold text-white truncate max-w-[80px]">Sophia</span>
              </button>
              <button
                type="button"
                aria-label="Follow host"
                onClick={() => setFollowedHost((f) => !f)}
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                  followedHost ? 'bg-[#16A34A] text-white' : 'bg-[#0B63F6] text-white'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Overlapping Viewer Avatars + Close */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('collaborators')}
                className="flex -space-x-2 rtl:space-x-reverse"
                aria-label="View collaborators"
              >
                <img src={ASSETS.aaravPortrait} alt="Viewer 1" className="w-7 h-7 rounded-full border-2 border-white/80 object-cover" />
                <img src={ASSETS.sophiaPortrait} alt="Viewer 2" className="w-7 h-7 rounded-full border-2 border-white/80 object-cover" />
                <img src={ASSETS.elenaPortrait} alt="Viewer 3" className="w-7 h-7 rounded-full border-2 border-white/80 object-cover" />
              </button>
              <button
                type="button"
                aria-label="Close stream"
                onClick={() => openSheet('leave_stream')}
                className="w-8 h-8 rounded-full bg-black/45 backdrop-blur text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Status Pills */}
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-white tabular-nums">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur">
              <Clock className="w-3 h-3" />
              <span>0:{mm}:{ss}</span>
              <span className="ms-1 w-1.5 h-1.5 rounded-full bg-[#16A34A]" title={realtimeStatus} />
            </div>
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur">
                <Eye className="w-3 h-3" />
                1.2K
              </span>
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-gradient-to-r from-[#F97316] to-[#F59E0B]">
                <Coins className="w-3 h-3" />
                {formatNumber(liveCoins, 'en')}
              </span>
            </div>
          </div>
        </div>

        {/* Floating Translucent Chat Comments */}
        <div className="absolute bottom-20 start-3 end-3 z-10 space-y-2">
          {chatVisible && (
            <div className="max-h-52 overflow-y-auto no-scrollbar space-y-1.5">
              {liveComments.map((c) => {
                if (c.kind === 'gift') {
                  return (
                    <div
                      key={c.id}
                      className="inline-block px-3 py-1 rounded-full bg-[#FF3D7F]/80 backdrop-blur text-white text-xs font-semibold"
                    >
                      {c.text}
                    </div>
                  );
                }
                if (c.kind === 'follow') {
                  return (
                    <div
                      key={c.id}
                      className="inline-block px-3 py-1 rounded-full bg-[#0B63F6]/75 backdrop-blur text-white text-xs"
                    >
                      <span className="font-bold">{c.user}</span> {c.text}
                    </div>
                  );
                }
                if (c.kind === 'join') {
                  return (
                    <div
                      key={c.id}
                      className="inline-block px-3 py-1 rounded-full bg-[#F59E0B]/75 backdrop-blur text-white text-xs"
                    >
                      <span className="font-bold">{c.user}</span> {c.text}
                    </div>
                  );
                }
                return (
                  <div
                    key={c.id}
                    className="max-w-[85%] px-3 py-1.5 rounded-2xl bg-black/45 backdrop-blur text-white text-xs"
                  >
                    <p className="font-bold text-amber-200">{c.user}</p>
                    <p>{c.text}</p>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-label="Toggle chat"
              onClick={() => setChatVisible((v) => !v)}
              className="w-8 h-8 rounded-full bg-black/45 backdrop-blur text-white flex items-center justify-center"
            >
              {chatVisible ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </button>

            <button
              type="button"
              aria-label="Open gifts"
              onClick={() => openSheet('send_gift')}
              className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#EF1F2D] to-[#F59E0B] text-white shadow-lg flex items-center justify-center active:scale-95 transition-transform"
            >
              <Gift className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Bottom Composer */}
        <form onSubmit={handleSend} className="absolute bottom-4 inset-x-3 z-10">
          <div className="flex items-center gap-2 h-11 px-4 rounded-full bg-white/15 backdrop-blur-md border border-white/20">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t('enter_message')}
              className="flex-1 bg-transparent text-sm text-white placeholder:text-white/70 outline-none"
            />
            <button type="submit" aria-label="Send live message" className="text-white hover:text-sky-300">
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// 19. Leave Stream Dialog
export const LeaveStreamDialog: React.FC = () => {
  const { activeSheet, closeSheet, setActiveTab, t } = useApp();

  return (
    <BottomSheet open={activeSheet === 'leave_stream'} onClose={closeSheet}>
      <div className="p-6 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-red-500/10 text-[#EF1F2D] flex items-center justify-center">
          <Tv className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
            {t('leave_stream_title')}
          </h3>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">{t('leave_stream_desc')}</p>
        </div>
        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={closeSheet}
            className="h-11 rounded-xl bg-[#F7F8FA] dark:bg-slate-800 text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]"
          >
            {t('btn_cancel')}
          </button>
          <button
            type="button"
            onClick={() => {
              closeSheet();
              setActiveTab('feed');
            }}
            className="h-11 rounded-xl bg-[#EF1F2D] text-white text-sm font-bold hover:bg-red-600"
          >
            {t('btn_leave')}
          </button>
        </div>
      </div>
    </BottomSheet>
  );
};

// 20. Send Gift Bottom Sheet (server-verified atomic deduction)
export const SendGiftSheet: React.FC = () => {
  const { activeSheet, closeSheet, coinBalance, sendGift, t } = useApp();
  const [sendingId, setSendingId] = useState<string | null>(null);

  const handleTip = async (giftId: string) => {
    setSendingId(giftId);
    await sendGift(giftId);
    setSendingId(null);
  };

  return (
    <BottomSheet open={activeSheet === 'send_gift'} onClose={closeSheet}>
      <div className="p-5 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">{t('send_gift')}</h3>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F59E0B]/15 text-[#B45309] dark:text-[#FBBF24] text-sm font-bold tabular-nums">
            <Star className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]" />
            {coinBalance}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-3">
          {GIFTS_SEED.map((gift) => (
            <button
              key={gift.id}
              type="button"
              disabled={sendingId === gift.id}
              onClick={() => void handleTip(gift.id)}
              className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-[#F7F8FA] dark:bg-slate-800/80 border border-transparent hover:border-[#0B63F6] active:scale-95 transition-all disabled:opacity-50"
            >
              <span className="text-3xl leading-none" role="img" aria-label={gift.name}>
                {gift.emoji}
              </span>
              <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] text-center leading-tight">
                {gift.name}
              </span>
              <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#F59E0B] tabular-nums">
                <Star className="w-3 h-3 fill-current" />
                {gift.cost}
              </span>
            </button>
          ))}
        </div>

        <p className="text-center text-sm font-bold text-[#1E3A8A] dark:text-sky-300 pt-2">
          {t('select_gift')}
        </p>
      </div>
    </BottomSheet>
  );
};

// 21. Collaborators Screen
export const CollaboratorsScreen: React.FC = () => {
  const { users, navigate, goBack, t } = useApp();
  const [query, setQuery] = useState('');

  const list = users.filter(
    (u) =>
      u.name.toLowerCase().includes(query.toLowerCase()) ||
      u.username.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0F19]">
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0B0F19]/95 backdrop-blur border-b border-[#E5E7EB] dark:border-[#243047]">
        <div className="max-w-xl mx-auto px-4 py-3 space-y-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={goBack}
              aria-label="Back"
              className="w-9 h-9 rounded-full bg-[#0B63F6] text-white flex items-center justify-center shrink-0"
            >
              <ChevronLeft className="w-5 h-5 rtl-mirror" />
            </button>
            <h1 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {t('collaborators')}
            </h1>
          </div>
          <div className="flex items-center gap-2.5 h-10 px-4 rounded-full bg-[#F7F8FA] dark:bg-[#131A2A]">
            <Search className="w-4 h-4 text-[#64748B]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('search_name_username')}
              className="flex-1 bg-transparent text-sm outline-none text-[#0F172A] dark:text-[#F8FAFC]"
            />
          </div>
        </div>
      </header>

      <div className="max-w-xl mx-auto divide-y divide-[#E5E7EB]/50 dark:divide-[#243047]/60 px-4">
        {list.map((u) => (
          <button
            key={u.id}
            type="button"
            onClick={() => navigate('other_profile', { profileId: u.id })}
            className="w-full flex items-center gap-3 py-3 text-start"
          >
            <Avatar name={u.name} src={u.avatarUrl} gradient={u.accentGradient} size="md" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1">
                <span className="truncate">{u.name}</span>
                {u.isVerified && <VerifiedBadge className="w-3.5 h-3.5" />}
              </p>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                @{u.username}{' '}
                {u.isFollowing && (
                  <span className="text-[#16A34A] font-semibold ms-1">{t('btn_following')}</span>
                )}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
