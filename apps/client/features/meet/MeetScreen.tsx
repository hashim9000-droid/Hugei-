import React, { useState } from 'react';
import { ChevronLeft, Play, Users, Mic, MicOff, Video, VideoOff, Share2, PhoneOff } from 'lucide-react';
import { useApp } from '../../core/store/AppContext';
import { BottomSheet } from '../../components/BottomSheet';
import { ASSETS } from '../../core/data/seed';

// 14. Stream Meet Screen + Join Existing Room Modal + Active Meeting Grid
export const StreamMeetScreen: React.FC = () => {
  const { meetRooms, activeMeetRoom, setActiveMeetRoom, createOrJoinMeetRoom, openSheet, goBack, showToast, t } = useApp();
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);

  if (activeMeetRoom) {
    return (
      <div className="min-h-screen bg-[#0B0F19] text-white flex flex-col justify-between p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">{activeMeetRoom.title}</h2>
            <p className="text-xs text-slate-400 tabular-nums">Code: {activeMeetRoom.code}</p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#EF1F2D] text-[11px] font-bold">
            {t('status_live')}
          </span>
        </div>

        {/* 4-person Meeting Grid */}
        <div className="grid grid-cols-2 gap-3 my-6 max-w-3xl w-full mx-auto flex-1 max-h-[65vh]">
          {[
            { name: 'You', src: ASSETS.aaravPortrait },
            { name: 'Sophia Miller', src: ASSETS.sophiaPortrait },
            { name: 'Elena Rostova', src: ASSETS.elenaPortrait },
            { name: 'Marcus Vance', src: undefined },
          ].map((p, idx) => (
            <div
              key={p.name}
              className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 flex items-center justify-center"
            >
              {p.src && !(idx === 0 && camOff) ? (
                <img src={p.src} alt={p.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-16 h-16 rounded-full bg-[#0B63F6] flex items-center justify-center text-xl font-bold">
                  {p.name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <span className="absolute bottom-2.5 start-2.5 bg-black/55 backdrop-blur px-2.5 py-0.5 rounded-full text-xs font-medium">
                {p.name}
              </span>
            </div>
          ))}
        </div>

        {/* Controls */}
        <div className="max-w-md w-full mx-auto flex items-center justify-around bg-[#131A2A] border border-[#243047] rounded-2xl py-3 px-2">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="flex flex-col items-center gap-1 text-xs text-slate-300"
          >
            {muted ? <MicOff className="w-5 h-5 text-[#EF1F2D]" /> : <Mic className="w-5 h-5" />}
            <span>{t('meet_mute')}</span>
          </button>
          <button
            type="button"
            onClick={() => setCamOff((c) => !c)}
            className="flex flex-col items-center gap-1 text-xs text-slate-300"
          >
            {camOff ? <VideoOff className="w-5 h-5 text-[#EF1F2D]" /> : <Video className="w-5 h-5" />}
            <span>{t('meet_camera')}</span>
          </button>
          <button
            type="button"
            onClick={() => showToast('Room link copied')}
            className="flex flex-col items-center gap-1 text-xs text-slate-300"
          >
            <Share2 className="w-5 h-5" />
            <span>{t('meet_share')}</span>
          </button>
          <button
            type="button"
            onClick={() => showToast('4 active participants')}
            className="flex flex-col items-center gap-1 text-xs text-slate-300"
          >
            <Users className="w-5 h-5" />
            <span>{t('meet_participants')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveMeetRoom(null)}
            className="flex flex-col items-center gap-1 text-xs text-white"
          >
            <span className="w-10 h-10 rounded-full bg-[#EF1F2D] flex items-center justify-center">
              <PhoneOff className="w-4 h-4" />
            </span>
          </button>
        </div>
      </div>
    );
  }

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
          <h1 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">{t('stream_meet')}</h1>
        </div>
      </header>

      <div className="max-w-xl mx-auto p-4 space-y-6">
        {/* Quick Join Dark Card */}
        <div className="rounded-3xl bg-[#0F172A] text-white p-5 space-y-4 shadow-lg">
          <div className="space-y-1">
            <h2 className="text-lg font-bold">{t('quick_join')}</h2>
            <p className="text-xs text-slate-300">{t('quick_join_desc')}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => openSheet('join_room')}
              className="flex-1 h-11 rounded-xl bg-white text-[#0F172A] text-sm font-bold flex items-center justify-center gap-2 hover:bg-slate-100 transition-colors"
            >
              <Play className="w-4 h-4 fill-current" />
              {t('btn_join')}
            </button>
            <button
              type="button"
              onClick={() => void createOrJoinMeetRoom('create', { title: 'Instant Creator Room' })}
              className="flex-1 h-11 rounded-xl bg-[#0B63F6] text-white text-sm font-bold hover:bg-[#0952CC] transition-colors"
            >
              Create New Room
            </button>
          </div>
        </div>

        {/* Recently Joined */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">{t('recently_joined')}</h3>
          <div className="space-y-2.5">
            {meetRooms.map((room) => (
              <button
                key={room.id}
                type="button"
                onClick={() => void createOrJoinMeetRoom('join', { code: room.code })}
                className="w-full flex items-center justify-between p-4 rounded-2xl bg-[#F7F8FA] dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] text-start hover:border-[#0B63F6] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-[#0B63F6]/10 text-[#0B63F6] flex items-center justify-center shrink-0">
                    <Video className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                      {room.title}
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      {room.participants} participants · {room.code}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-xs font-semibold shrink-0 ${
                    room.status === 'live' ? 'text-[#16A34A]' : 'text-[#64748B]'
                  }`}
                >
                  {room.status === 'live' ? t('status_live') : t('status_ended')}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const JoinRoomModal: React.FC = () => {
  const { activeSheet, closeSheet, createOrJoinMeetRoom, t } = useApp();
  const [code, setCode] = useState('');

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    await createOrJoinMeetRoom('join', { code: code.trim().toUpperCase() });
    setCode('');
  };

  return (
    <BottomSheet open={activeSheet === 'join_room'} onClose={closeSheet} title={t('join_existing_room')}>
      <form onSubmit={handleJoin} className="p-5 space-y-4">
        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{t('join_existing_desc')}</p>
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder={t('private_room_code')}
          className="w-full h-12 px-4 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F7F8FA] dark:bg-slate-800 text-sm text-[#0F172A] dark:text-[#F8FAFC] outline-none focus:ring-2 focus:ring-[#0B63F6]"
        />
        <button
          type="submit"
          className="w-full h-11 rounded-full bg-[#0F172A] dark:bg-[#0B63F6] text-white text-sm font-bold hover:opacity-90"
        >
          {t('btn_join')}
        </button>
        <button
          type="button"
          onClick={closeSheet}
          className="w-full h-11 rounded-full bg-[#EF1F2D] text-white text-sm font-bold hover:bg-red-600"
        >
          {t('btn_cancel')}
        </button>
      </form>
    </BottomSheet>
  );
};
