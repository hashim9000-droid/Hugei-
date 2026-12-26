import React, { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { getAdUnitId } from '../config/env';

export type AdPlacement = 'feed_native' | 'shorts_fullscreen';

interface AdSlotProps {
  placement: AdPlacement;
  slotIndex: number;
}

const AD_CREATIVES = [
  {
    brand: 'Nordic Trail Studio',
    headline: 'Shoot sharper low-light travel stories anywhere',
    body: 'Lightweight compact lens system built for creators on the move. Save 20% on starter bundles.',
    cta: 'Explore Gear',
    gradient: 'from-[#0B63F6] via-[#1D4ED8] to-[#0F172A]',
  },
  {
    brand: 'Luma Audio Pro',
    headline: 'Studio-grade wireless mics for live streams',
    body: 'Crystal-clear voice capture in crowded streets with zero-latency monitoring.',
    cta: 'See Specs',
    gradient: 'from-[#7C3AED] via-[#4F46E5] to-[#0B0F19]',
  },
];

/**
 * Reusable AdMob AdSlot abstraction supporting Feed Native & Shorts Full-Screen placements.
 * Enforces Remote Config toggle, 3s timeout / silent no-fill skip, and clear Sponsored labeling.
 */
export const AdSlot: React.FC<AdSlotProps> = ({ placement, slotIndex }) => {
  const { remoteConfig, t, showToast } = useApp();
  const [status, setStatus] = useState<'loading' | 'filled' | 'skipped'>('loading');

  useEffect(() => {
    if (!remoteConfig.ads_enabled) {
      setStatus('skipped');
      return;
    }
    let cancelled = false;
    const timeoutId = window.setTimeout(() => {
      if (!cancelled) setStatus('skipped');
    }, remoteConfig.ad_timeout_ms || 3000);

    // Preloaded test ad fill simulation
    const fillId = window.setTimeout(() => {
      if (!cancelled) {
        window.clearTimeout(timeoutId);
        setStatus('filled');
      }
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      window.clearTimeout(fillId);
    };
  }, [remoteConfig.ads_enabled, remoteConfig.ad_timeout_ms, slotIndex]);

  if (!remoteConfig.ads_enabled || status === 'skipped') {
    return null;
  }

  const creative = AD_CREATIVES[slotIndex % AD_CREATIVES.length];
  const unitId = getAdUnitId(placement);

  if (placement === 'shorts_fullscreen') {
    return (
      <div
        data-ad-unit={unitId}
        className={`relative w-full h-full flex flex-col justify-between p-6 text-white bg-gradient-to-br ${creative.gradient}`}
      >
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs font-semibold tracking-wide text-white/90 bg-black/35 backdrop-blur-md px-2.5 py-1 rounded-full">
            {t('sponsored')}
          </span>
          <span className="text-[11px] text-white/60 tabular-nums">Ad</span>
        </div>

        <div className="max-w-sm space-y-3 mb-24">
          <p className="text-sm font-medium text-sky-200">{creative.brand}</p>
          <h3 className="text-2xl font-bold leading-tight text-balance">{creative.headline}</h3>
          <p className="text-sm text-white/80 leading-relaxed">{creative.body}</p>
          <button
            type="button"
            onClick={() => showToast(`${creative.brand}`)}
            className="mt-2 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0B63F6] hover:bg-[#0952CC] text-white text-sm font-semibold transition-colors"
          >
            {creative.cta}
            <ExternalLink className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <article
      data-ad-unit={unitId}
      className="bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] rounded-2xl overflow-hidden"
    >
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${creative.gradient} flex items-center justify-center text-white text-xs font-bold shrink-0`}>
            {creative.brand.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
              {creative.brand}
            </p>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {t('sponsored')}
            </p>
          </div>
        </div>
      </div>

      <div className={`relative px-5 py-8 bg-gradient-to-br ${creative.gradient} text-white`}>
        <h3 className="text-lg font-bold leading-snug max-w-md mb-2">{creative.headline}</h3>
        <p className="text-xs text-white/85 max-w-md mb-4 leading-relaxed">{creative.body}</p>
        <button
          type="button"
          onClick={() => showToast(`${creative.brand}`)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#0F172A] text-xs font-bold hover:bg-slate-100 transition-colors"
        >
          {t('ad_learn_more')}
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </div>
    </article>
  );
};
