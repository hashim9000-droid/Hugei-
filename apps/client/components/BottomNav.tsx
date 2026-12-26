import React from 'react';
import { Home, Clapperboard, Plus, Tv, Compass } from 'lucide-react';
import { useApp } from '../core/store/AppContext';

interface BottomNavProps {
  dark?: boolean;
}

/**
 * 5-slot bottom navigation bar matching reference sheets:
 * 1. Feed  2. Shorts  3. Elevated Pink->Coral Create (+) FAB  4. Live Stream  5. Discover
 */
export const BottomNav: React.FC<BottomNavProps> = ({ dark = false }) => {
  const { activeTab, setActiveTab, openSheet, t } = useApp();

  const barBg = dark
    ? 'bg-[#0B0F19]/95 border-[#243047] text-slate-400'
    : 'bg-white/95 dark:bg-[#0B0F19]/95 border-[#E5E7EB] dark:border-[#243047] text-[#64748B] dark:text-[#94A3B8]';

  const activeText = dark ? 'text-white' : 'text-[#0F172A] dark:text-[#F8FAFC]';

  return (
    <nav
      aria-label="Primary navigation"
      className={`fixed bottom-0 inset-x-0 z-40 border-t backdrop-blur-md pb-safe lg:hidden ${barBg}`}
    >
      <div className="max-w-md mx-auto grid grid-cols-5 items-center h-16 px-1">
        <button
          type="button"
          onClick={() => setActiveTab('feed')}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
            activeTab === 'feed' ? activeText : 'hover:opacity-80'
          }`}
        >
          <Home className={`w-5 h-5 ${activeTab === 'feed' ? 'stroke-[2.5]' : ''}`} />
          <span className="text-[10px] font-semibold whitespace-nowrap">{t('nav_feed')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('shorts')}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
            activeTab === 'shorts' ? activeText : 'hover:opacity-80'
          }`}
        >
          <Clapperboard className={`w-5 h-5 ${activeTab === 'shorts' ? 'stroke-[2.5]' : ''}`} />
          <span className="text-[10px] font-semibold whitespace-nowrap">{t('nav_shorts')}</span>
        </button>

        <div className="flex items-center justify-center">
          <button
            type="button"
            aria-label={t('nav_create')}
            onClick={() => openSheet('create')}
            className="w-12 h-12 -mt-5 rounded-full bg-gradient-to-tr from-[#FF3D7F] to-[#FF6B4A] text-white shadow-lg shadow-[#FF3D7F]/35 flex items-center justify-center active:scale-95 transition-transform ring-4 ring-white dark:ring-[#0B0F19]"
          >
            <Plus className="w-6 h-6 stroke-[2.75]" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('live')}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
            activeTab === 'live' ? activeText : 'hover:opacity-80'
          }`}
        >
          <Tv className={`w-5 h-5 ${activeTab === 'live' ? 'stroke-[2.5]' : ''}`} />
          <span className="text-[10px] font-semibold whitespace-nowrap">{t('nav_live')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('discover')}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
            activeTab === 'discover' ? activeText : 'hover:opacity-80'
          }`}
        >
          <Compass className={`w-5 h-5 ${activeTab === 'discover' ? 'stroke-[2.5]' : ''}`} />
          <span className="text-[10px] font-semibold whitespace-nowrap">{t('nav_discover')}</span>
        </button>
      </div>
    </nav>
  );
};
