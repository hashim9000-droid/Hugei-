import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronLeft,
  Search,
  Plus,
  Phone,
  Video,
  Camera,
  Mic,
  Send,
  CheckCheck,
  UserPlus,
  Users,
  Radio,
  Lock,
} from 'lucide-react';
import { useApp } from '../../core/store/AppContext';
import { Avatar, VerifiedBadge } from '../../components/Avatar';
import { BottomSheet } from '../../components/BottomSheet';

// 11. Chats List Screen
export const ChatsListScreen: React.FC = () => {
  const { conversations, navigate, openSheet, goBack, t } = useApp();
  const [tab, setTab] = useState<'chats' | 'groups'>('chats');
  const [query, setQuery] = useState('');

  const directList = conversations.filter((c) => !c.isGroup);
  const groupList = conversations.filter((c) => c.isGroup);
  const activeList = (tab === 'chats' ? directList : groupList).filter((c) =>
    c.name.toLowerCase().includes(query.toLowerCase())
  );

  const directUnread = directList.reduce((acc, c) => acc + c.unreadCount, 0) + 9;
  const groupUnread = groupList.reduce((acc, c) => acc + c.unreadCount, 0) + 1;

  return (
    <div className="relative min-h-screen bg-white dark:bg-[#0B0F19] pb-24">
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0B0F19]/95 backdrop-blur border-b border-[#E5E7EB]/70 dark:border-[#243047]">
        <div className="max-w-xl mx-auto px-4 pt-3 pb-3 space-y-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={goBack}
              aria-label="Back"
              className="w-9 h-9 rounded-full bg-[#0B63F6] text-white flex items-center justify-center shrink-0"
            >
              <ChevronLeft className="w-5 h-5 rtl-mirror" />
            </button>
            <h1 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">{t('nav_chats')}</h1>
          </div>

          <div className="flex items-center gap-2.5 h-10 px-4 rounded-full bg-[#F7F8FA] dark:bg-[#131A2A]">
            <Search className="w-4 h-4 text-[#64748B]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('search_people_groups')}
              className="flex-1 bg-transparent text-sm outline-none text-[#0F172A] dark:text-[#F8FAFC]"
            />
          </div>

          {/* Chats | Groups segmented tabs */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTab('chats')}
              className={`h-9 rounded-full flex items-center justify-center gap-2 text-xs font-bold transition-colors ${
                tab === 'chats'
                  ? 'bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A]'
                  : 'bg-[#F7F8FA] dark:bg-[#131A2A] text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              <span>{t('tab_chats')}</span>
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#EF1F2D] text-white text-[10px] flex items-center justify-center tabular-nums">
                {directUnread}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTab('groups')}
              className={`h-9 rounded-full flex items-center justify-center gap-2 text-xs font-bold transition-colors ${
                tab === 'groups'
                  ? 'bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A]'
                  : 'bg-[#F7F8FA] dark:bg-[#131A2A] text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              <span>{t('tab_groups')}</span>
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#EF1F2D] text-white text-[10px] flex items-center justify-center tabular-nums">
                {groupUnread}
              </span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-xl mx-auto divide-y divide-[#E5E7EB]/50 dark:divide-[#243047]/60 px-4">
        {activeList.map((conv) => (
          <button
            key={conv.id}
            type="button"
            onClick={() => navigate('chat_detail', { conversationId: conv.id })}
            className="w-full flex items-center gap-3 py-3 text-start hover:bg-[#F7F8FA]/70 dark:hover:bg-[#131A2A]/70 px-1 rounded-xl transition-colors"
          >
            <Avatar
              name={conv.name}
              src={conv.avatarUrl}
              gradient={conv.accentGradient}
              size="md"
              online={conv.isOnline}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1 min-w-0">
                  <span className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                    {conv.name}
                  </span>
                  {conv.isVerified && <VerifiedBadge className="w-3.5 h-3.5" />}
                </span>
                <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] shrink-0">
                  {conv.timeAgo}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 mt-0.5">
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                  {conv.lastMessage}
                </p>
                {conv.unreadCount > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#EF1F2D] text-white text-[10px] font-bold flex items-center justify-center tabular-nums shrink-0">
                    {conv.unreadCount}
                  </span>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Floating Blue (+) Button */}
      <button
        type="button"
        aria-label="New conversation"
        onClick={() => openSheet('chat_plus')}
        className="fixed bottom-20 lg:bottom-8 end-6 z-30 w-14 h-14 rounded-full bg-[#0B63F6] hover:bg-[#0952CC] text-white shadow-xl shadow-[#0B63F6]/35 flex items-center justify-center transition-transform active:scale-95"
      >
        <Plus className="w-6 h-6 stroke-[2.5]" />
      </button>
    </div>
  );
};

// 12. Chat (+) Popup Menu
export const ChatPlusMenu: React.FC = () => {
  const { activeSheet, closeSheet, navigate, t } = useApp();

  return (
    <BottomSheet open={activeSheet === 'chat_plus'} onClose={closeSheet}>
      <div className="p-4 space-y-2">
        <button
          type="button"
          onClick={() => navigate('chat_detail', { conversationId: 'conv_sophia' })}
          className="w-full flex items-center gap-3.5 p-3 rounded-2xl hover:bg-[#F7F8FA] dark:hover:bg-slate-800 text-start transition-colors"
        >
          <span className="w-11 h-11 rounded-full bg-[#FF3D7F]/15 text-[#FF3D7F] flex items-center justify-center shrink-0">
            <UserPlus className="w-5 h-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">{t('new_chat')}</p>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{t('new_chat_desc')}</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('chat_detail', { conversationId: 'grp_flutter' })}
          className="w-full flex items-center gap-3.5 p-3 rounded-2xl hover:bg-[#F7F8FA] dark:hover:bg-slate-800 text-start transition-colors"
        >
          <span className="w-11 h-11 rounded-full bg-pink-500/15 text-[#EC4899] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">{t('new_group')}</p>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{t('new_group_desc')}</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('meet')}
          className="w-full flex items-center gap-3.5 p-3 rounded-2xl hover:bg-[#F7F8FA] dark:hover:bg-slate-800 text-start transition-colors"
        >
          <span className="w-11 h-11 rounded-full bg-rose-500/15 text-[#EF1F2D] flex items-center justify-center shrink-0">
            <Radio className="w-5 h-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">{t('stream_meet')}</p>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{t('stream_meet_desc')}</p>
          </div>
        </button>

        <button
          type="button"
          onClick={closeSheet}
          className="w-full h-11 mt-2 rounded-full bg-[#EF1F2D] text-white text-sm font-bold hover:bg-red-600 transition-colors"
        >
          {t('btn_cancel')}
        </button>
      </div>
    </BottomSheet>
  );
};

// 13. 1-to-1 & Group Chat Detail Screen (with voice recorder slide-to-cancel & lock)
export const ChatDetailScreen: React.FC = () => {
  const { conversations, activeConversationId, sendMessage, goBack, showToast, t } = useApp();
  const conv = conversations.find((c) => c.id === activeConversationId) || conversations[0];
  const [draft, setDraft] = useState('');
  const [recording, setRecording] = useState(false);
  const [locked, setLocked] = useState(false);
  const [recSec, setRecSec] = useState(0);
  const timerRef = useRef<number | null>(null);
  const startXRef = useRef(0);
  const startYRef = useRef(0);

  useEffect(() => {
    if (!recording) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      setRecSec(0);
      return;
    }
    timerRef.current = window.setInterval(() => setRecSec((s) => s + 1), 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [recording]);

  const finishRecording = (send: boolean) => {
    if (send && recSec >= 0) {
      sendMessage(conv.id, '', 'audio', Math.max(1, recSec));
    }
    setRecording(false);
    setLocked(false);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (recording) {
      finishRecording(true);
      return;
    }
    if (!draft.trim()) return;
    sendMessage(conv.id, draft);
    setDraft('');
  };

  const mm = Math.floor(recSec / 60);
  const ss = String(recSec % 60).padStart(2, '0');

  return (
    <div className="h-screen flex flex-col bg-white dark:bg-[#0B0F19]">
      {/* Header */}
      <header className="shrink-0 flex items-center justify-between px-4 h-16 border-b border-[#E5E7EB] dark:border-[#243047] bg-white/95 dark:bg-[#0B0F19]/95 backdrop-blur">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={goBack}
            aria-label="Back"
            className="w-9 h-9 rounded-full bg-[#0B63F6] text-white flex items-center justify-center shrink-0"
          >
            <ChevronLeft className="w-5 h-5 rtl-mirror" />
          </button>
          <Avatar name={conv.name} src={conv.avatarUrl} gradient={conv.accentGradient} size="sm" online={conv.isOnline} />
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">{conv.name}</p>
            <p className="text-[11px] font-semibold text-[#16A34A]">
              {conv.isOnline ? t('online') : conv.isGroup ? 'Group chat' : 'Recently active'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Voice call"
            onClick={() => showToast(`Calling ${conv.name}...`)}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Phone className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label="Video call"
            onClick={() => showToast(`Starting video call with ${conv.name}...`)}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Video className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 max-w-2xl w-full mx-auto">
        {conv.messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.isOutgoing ? 'items-end' : 'items-start'}`}
          >
            <div className={`flex items-end gap-2 max-w-[82%] ${msg.isOutgoing ? 'flex-row-reverse' : ''}`}>
              {!msg.isOutgoing && (
                <Avatar name={msg.senderName} src={msg.senderAvatar} gradient={msg.senderGradient} size="xs" />
              )}
              <div
                className={`px-4 py-2.5 rounded-2xl text-sm leading-snug ${
                  msg.isOutgoing
                    ? 'bg-[#F7F8FA] dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] rounded-ee-sm'
                    : 'bg-[#0F172A] dark:bg-[#0B63F6] text-white rounded-es-sm'
                }`}
              >
                {msg.type === 'audio' ? (
                  <div className="flex items-center gap-2">
                    <Mic className="w-4 h-4 shrink-0" />
                    <span className="tabular-nums">{msg.text}</span>
                  </div>
                ) : (
                  <span>{msg.text}</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1 mt-1 px-1 text-[10px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
              <span>{msg.timestamp}</span>
              {msg.isOutgoing && (
                <CheckCheck
                  className={`w-3.5 h-3.5 ${msg.status === 'read' ? 'text-[#0B63F6]' : 'text-slate-400'}`}
                />
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Composer with Mic Recorder */}
      <form
        onSubmit={handleSend}
        className="relative shrink-0 border-t border-[#E5E7EB] dark:border-[#243047] px-3 py-3 bg-white dark:bg-[#0B0F19] pb-safe"
      >
        {recording && !locked && (
          <div className="absolute -top-12 end-5 flex flex-col items-center bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] rounded-full p-2 shadow-lg">
            <Lock className="w-4 h-4 text-[#0B63F6]" />
          </div>
        )}

        <div className="max-w-2xl mx-auto flex items-center gap-2">
          {!recording ? (
            <>
              <button
                type="button"
                aria-label="Camera"
                onClick={() => showToast('Media picker opened')}
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              >
                <Camera className="w-5 h-5" />
              </button>
              <div className="flex-1 flex items-center bg-[#F7F8FA] dark:bg-[#131A2A] rounded-full px-4 h-11 gap-2">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={t('message_placeholder')}
                  className="flex-1 bg-transparent text-sm outline-none text-[#0F172A] dark:text-[#F8FAFC]"
                />
                <button
                  type="button"
                  aria-label="Hold to record voice message"
                  onPointerDown={(e) => {
                    startXRef.current = e.clientX;
                    startYRef.current = e.clientY;
                    setRecording(true);
                  }}
                  onPointerMove={(e) => {
                    if (!recording) return;
                    if (e.clientX - startXRef.current < -70) finishRecording(false);
                    if (e.clientY - startYRef.current < -50) setLocked(true);
                  }}
                  onPointerUp={() => {
                    if (!locked) finishRecording(true);
                  }}
                  className="text-[#64748B] hover:text-[#0B63F6]"
                >
                  <Mic className="w-5 h-5" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-between bg-[#F7F8FA] dark:bg-[#131A2A] rounded-full px-4 h-11">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#EF1F2D] tabular-nums">
                <Mic className="w-4 h-4 animate-pulse" />
                <span>
                  {mm}:{ss}
                </span>
              </div>
              <button
                type="button"
                onClick={() => finishRecording(false)}
                className="text-xs font-semibold text-[#64748B] hover:text-[#EF1F2D]"
              >
                &lt; {t('slide_to_cancel')}
              </button>
            </div>
          )}

          <button
            type="submit"
            aria-label={t('btn_send')}
            className="w-11 h-11 rounded-full bg-[#0F172A] dark:bg-[#0B63F6] text-white flex items-center justify-center shrink-0 hover:opacity-90"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
