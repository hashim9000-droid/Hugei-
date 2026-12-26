import React, { useEffect, useState } from 'react';
import {
  Users,
  Clapperboard,
  Radio,
  BadgeCheck,
  WalletCards,
  Flag,
  MessageSquareHeart,
  Crown,
  Calendar,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useAdmin } from '../core/AdminContext';
import { adminApi } from '../core/apiClient';
import { formatNum, formatUsd } from '../core/i18n';
import type { AdminRouteId } from '../core/types';
import { DateRangeButton, KpiCard } from '../components/AdminPrimitives';

interface DashboardSummary {
  dateRange: { from: string; to: string; label: string };
  kpis: Array<{ key: string; value: number; delta: string; target: AdminRouteId }>;
  earnings: {
    totalAmount: number;
    totalCoins: number;
    activeDays: number;
    windowDays: number;
    series: Array<{ date: string; coinsEarned: number; commissionEarned: number }>;
  };
}

const AVATAR_STRIP = [
  '/src/assets/images/discover_portrait_sophia_1798243614174.jpg',
  '/src/assets/images/creator_portrait_elena_1798243615258.jpg',
  '/src/assets/images/creator_portrait_aarav_1798243614944.jpg',
];

const KPI_STYLE: Record<string, { icon: React.ReactNode; tone: 'indigo' | 'cyan' | 'emerald' | 'amber' | 'rose' | 'violet'; labelKey: string; fallback: string }> = {
  total_users: { icon: <Users className="w-4 h-4" />, tone: 'indigo', labelKey: 'kpi_total_users', fallback: 'Total users' },
  posts_shorts: { icon: <Clapperboard className="w-4 h-4" />, tone: 'violet', labelKey: 'kpi_posts_shorts', fallback: 'Posts & shorts' },
  live_streams: { icon: <Radio className="w-4 h-4" />, tone: 'rose', labelKey: 'kpi_live_streams', fallback: 'Live streams' },
  verification_requests: { icon: <BadgeCheck className="w-4 h-4" />, tone: 'cyan', labelKey: 'kpi_verification_requests', fallback: 'Verification requests' },
  withdrawal_requests: { icon: <WalletCards className="w-4 h-4" />, tone: 'amber', labelKey: 'kpi_withdrawal_requests', fallback: 'Withdrawal requests' },
  reports: { icon: <Flag className="w-4 h-4" />, tone: 'rose', labelKey: 'kpi_reports', fallback: 'Reports' },
  feedback: { icon: <MessageSquareHeart className="w-4 h-4" />, tone: 'emerald', labelKey: 'kpi_feedback', fallback: 'Feedback' },
  subscribers: { icon: <Crown className="w-4 h-4" />, tone: 'indigo', labelKey: 'kpi_subscribers', fallback: 'Subscribers' },
};

export const DashboardPage: React.FC = () => {
  const { dateRange, navigate, locale, isDark, t, pushToast } = useAdmin();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    adminApi<DashboardSummary>(`/dashboard/summary?from=${encodeURIComponent(dateRange.from)}&to=${encodeURIComponent(dateRange.to)}`)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) pushToast(err.message, 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [dateRange.from, dateRange.to, pushToast]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            {t('dash_title')}
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            {t('dash_subtitle')}
          </p>
        </div>
        <DateRangeButton />
      </div>

      {/* 8 KPI Cards (2x4 Grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {loading || !data
          ? Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-36 rounded-2xl skeleton-shimmer" />
            ))
          : data.kpis.map((item) => {
              const style = KPI_STYLE[item.key] || KPI_STYLE.total_users;
              return (
                <KpiCard
                  key={item.key}
                  label={t(style.labelKey, style.fallback)}
                  value={formatNum(item.value, locale)}
                  delta={item.delta}
                  icon={style.icon}
                  iconTone={style.tone}
                  avatars={AVATAR_STRIP}
                  onClick={() => navigate(item.target)}
                />
              );
            })}
      </div>

      {/* Admin Earnings (Coins & Amounts) Dual-Series Chart */}
      <section className="rounded-2xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] p-5 lg:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {t('earnings_title')}
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              Aggregated commission revenue & gross coin volume
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F6FB] dark:bg-[#0B0F19] text-xs font-medium text-[#475569] dark:text-[#CBD5E1] whitespace-nowrap shrink-0">
            <Calendar className="w-3.5 h-3.5 text-[#5B6BFF]" />
            <span className="tabular-nums">{data?.dateRange.label || dateRange.label}</span>
          </div>
        </div>

        {/* Summary Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="rounded-xl bg-[#F4F6FB] dark:bg-[#0B0F19] p-4">
            <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">{t('total_amount')}</p>
            <p className="mt-1 text-xl font-bold text-[#5B6BFF] tabular-nums">
              {data ? formatUsd(data.earnings.totalAmount, locale) : '—'}
            </p>
          </div>
          <div className="rounded-xl bg-[#F4F6FB] dark:bg-[#0B0F19] p-4">
            <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">{t('total_coins')}</p>
            <p className="mt-1 text-xl font-bold text-[#D97706] dark:text-[#F59E0B] tabular-nums">
              {data ? formatNum(data.earnings.totalCoins, locale) : '—'}
            </p>
          </div>
          <div className="rounded-xl bg-[#F4F6FB] dark:bg-[#0B0F19] p-4">
            <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">{t('active_days')}</p>
            <p className="mt-1 text-xl font-bold text-[#16A34A] tabular-nums">
              {data ? `${data.earnings.activeDays} / ${data.earnings.windowDays}` : '—'}
            </p>
          </div>
        </div>

        {/* Recharts Dual-Series Composed Chart */}
        <div className="h-[320px] w-full">
          {data && (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data.earnings.series} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#243047' : '#E5E7EB'} vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12, fill: isDark ? '#94A3B8' : '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 12, fill: isDark ? '#94A3B8' : '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 12, fill: isDark ? '#94A3B8' : '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val) => `$${val}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#131A2A' : '#FFFFFF',
                    border: `1px solid ${isDark ? '#243047' : '#E5E7EB'}`,
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: isDark ? '#F8FAFC' : '#0F172A',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }} />
                <Bar
                  yAxisId="left"
                  dataKey="coinsEarned"
                  name={t('coins_earned')}
                  fill="#F59E0B"
                  radius={[6, 6, 0, 0]}
                  barSize={22}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="commissionEarned"
                  name={t('commission_earned')}
                  stroke="#5B6BFF"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#5B6BFF', strokeWidth: 2, stroke: isDark ? '#131A2A' : '#FFFFFF' }}
                  activeDot={{ r: 6 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>
    </div>
  );
};
