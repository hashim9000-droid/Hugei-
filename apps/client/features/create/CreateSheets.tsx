import React, { useState } from 'react';
import { BookOpen, ImagePlus, Clapperboard, Radio } from 'lucide-react';
import { useApp } from '../../core/store/AppContext';
import { BottomSheet } from '../../components/BottomSheet';

// 15. Create Content Bottom Sheet
export const CreateContentSheet: React.FC = () => {
  const { activeSheet, closeSheet, openSheet, setActiveTab, t } = useApp();

  const items = [
    {
      icon: BookOpen,
      bg: 'bg-[#FF3D7F]',
      title: t('create_story'),
      desc: t('create_story_desc'),
      onClick: () => openSheet('compose_content', { composeKind: 'story' }),
    },
    {
      icon: ImagePlus,
      bg: 'bg-[#F43F5E]',
      title: t('create_post'),
      desc: t('create_post_desc'),
      onClick: () => openSheet('compose_content', { composeKind: 'post' }),
    },
    {
      icon: Clapperboard,
      bg: 'bg-[#EC4899]',
      title: t('create_short'),
      desc: t('create_short_desc'),
      onClick: () => openSheet('compose_content', { composeKind: 'short' }),
    },
    {
      icon: Radio,
      bg: 'bg-[#EF1F2D]',
      title: t('go_live'),
      desc: t('go_live_desc'),
      onClick: () => {
        closeSheet();
        setActiveTab('live');
      },
    },
  ];

  return (
    <BottomSheet open={activeSheet === 'create'} onClose={closeSheet}>
      <div className="p-4 space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.title}
              type="button"
              onClick={item.onClick}
              className="w-full flex items-center gap-4 p-3.5 rounded-2xl hover:bg-[#F7F8FA] dark:hover:bg-slate-800/80 transition-colors text-start"
            >
              <span className={`w-12 h-12 rounded-full ${item.bg} text-white flex items-center justify-center shrink-0 shadow-sm`}>
                <Icon className="w-5 h-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">{item.title}</p>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{item.desc}</p>
              </div>
            </button>
          );
        })}
      </div>
    </BottomSheet>
  );
};

// Interactive composer for Story / Post / Short
export const ComposeContentSheet: React.FC = () => {
  const { activeSheet, closeSheet, composeKind, createContent, t } = useApp();
  const [caption, setCaption] = useState('');

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (composeKind === 'live') return;
    createContent(composeKind, caption);
    setCaption('');
  };

  const titleMap = {
    story: t('create_story'),
    post: t('create_post'),
    short: t('create_short'),
    live: t('go_live'),
  };

  return (
    <BottomSheet open={activeSheet === 'compose_content'} onClose={closeSheet} title={titleMap[composeKind]} showBlueClose>
      <form onSubmit={handlePublish} className="p-5 space-y-4">
        <textarea
          rows={4}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Write something inspiring for your followers..."
          className="w-full p-4 rounded-2xl bg-[#F7F8FA] dark:bg-slate-800 border border-[#E5E7EB] dark:border-[#243047] text-sm text-[#0F172A] dark:text-[#F8FAFC] outline-none focus:ring-2 focus:ring-[#0B63F6] resize-none"
        />
        <button
          type="submit"
          className="w-full h-11 rounded-full bg-[#0B63F6] hover:bg-[#0952CC] text-white text-sm font-bold transition-colors"
        >
          Publish
        </button>
      </form>
    </BottomSheet>
  );
};
