import React, { useEffect, useState } from 'react';
import {
  Users,
  Clock,
  RefreshCw,
  DollarSign,
  Download,
  Radio,
  Eye,
  Heart,
  MessageSquare,
  Clapperboard,
  Calendar,
} from 'lucide-react';
import { useAdmin } from '../core/AdminContext';
import { adminApi } from '../core/apiClient';
import { formatNum, formatUsd } from '../core/i18n';
import { DateRangeButton, KpiCard } from '../components/AdminPrimitives';

interface AnalyticsData {
  dateRange: { from: string; to: string; label: string };
  kpis: {
    mau: number;
    mauDelta: string;
    avgSessionMin: number;
    avgSessionDelta: string;
    day7RetentionPct: number;
    retentionDelta: string;
    arpuUsd: number;
    arpuDelta: string;
  };
  contentPerformance: {
    liveAvgViewers: number;
    postAvgViews: number;
    postAvgLikes: number;
    postAvgComments: number;
    shortAvgViews: number;
    shortAvgLikes: number;
    shortAvgComments: number;
  };
  revenueBreakdown: {
    coinSales: number;
    coinSalesPct: number;
    subscriptions: number;
    subscriptionsPct: number;
    totalRevenue: number;
  };
  topCountries: Array<{ rank: number; country: string; flag: string; users: number; sharePct: number }>;
}

export const AnalyticsPage: React.FC = () => {
  const { dateRange, locale, t, pushToast } = useAdmin();
  const [data, setData] = useState<AnalyticsData | null>(null);

  useEffect(() => {
    let active = true;
    adminApi<AnalyticsData>(`/analytics/revenue?from=${encodeURIComponent(dateRange.from)}&to=${encodeURIComponent(dateRange.to)}`)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) pushToast(err.message, 'error');
      });
    return () => {
      active = false;
    };
  }, [dateRange.from, dateRange.to, pushToast]);

  const handleExportCsv = async () => {
    if (!data) return;
    try {
      await adminApi('/analytics/export', {
        method: 'POST',
        body: { format: 'csv', from: data.dateRange.from, to: data.dateRange.to },
      });
    } catch (err) {
      pushToast((err as Error).message, 'error');
      return;
    }
    const rows = [
      ['Metric', 'Value'],
      ['Date Range', data.dateRange.label],
      ['Monthly Active Users', String(data.kpis.mau)],
      ['Avg Session Length (min)', String(data.kpis.avgSessionMin)],
      ['Day-7 Retention (%)', String(data.kpis.day7RetentionPct)],
      ['ARPU (USD)', String(data.kpis.arpuUsd)],
      ['Coin Sales (USD)', String(data.revenueBreakdown.coinSales)],
      ['Subscriptions (USD)', String(data.revenueBreakdown.subscriptions)],
      ['Total Revenue (USD)', String(data.revenueBreakdown.totalRevenue)],
      ...data.topCountries.map((c) => [`Country #${c.rank} ${c.country}`, `${c.users} (${c.sharePct}%)`]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hugei-analytics-${data.dateRange.from}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Analytics report exported and logged to Audit Log.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            {t('analytics_title')}
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            {t('analytics_subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <DateRangeButton />
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#5B6BFF] to-[#6366F1] text-white text-xs font-semibold hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t('export_report')}</span>
          </button>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Monthly Active Users"
          value={data ? formatNum(data.kpis.mau, locale) : '—'}
          delta={data?.kpis.mauDelta}
          icon={<Users className="w-4 h-4" />}
          iconTone="violet"
        />
        <KpiCard
          label="Avg Session Length"
          value={data ? `${data.kpis.avgSessionMin}m` : '—'}
          delta={data?.kpis.avgSessionDelta}
          icon={<Clock className="w-4 h-4" />}
          iconTone="cyan"
        />
        <KpiCard
          label="Day-7 Retention"
          value={data ? `${data.kpis.day7RetentionPct}%` : '—'}
          delta={data?.kpis.retentionDelta}
          icon={<RefreshCw className="w-4 h-4" />}
          iconTone="amber"
        />
        <KpiCard
          label="Avg Revenue Per User"
          value={data ? formatUsd(data.kpis.arpuUsd, locale) : '—'}
          delta={data?.kpis.arpuDelta}
          icon={<DollarSign className="w-4 h-4" />}
          iconTone="emerald"
        />
      </div>

      {/* Content Performance (7 Metrics in 2 Rows) */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">{t('content_performance')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard label="Live Streams · Avg viewers" value={data ? formatNum(data.contentPerformance.liveAvgViewers, locale) : '—'} icon={<Radio className="w-4 h-4" />} iconTone="rose" />
          <KpiCard label="Posts · Avg views" value={data ? formatNum(data.contentPerformance.postAvgViews, locale) : '—'} icon={<Eye className="w-4 h-4" />} iconTone="indigo" />
          <KpiCard label="Posts · Avg likes" value={data ? formatNum(data.contentPerformance.postAvgLikes, locale) : '—'} icon={<Heart className="w-4 h-4" />} iconTone="rose" />
          <KpiCard label="Posts · Avg comments" value={data ? formatNum(data.contentPerformance.postAvgComments, locale) : '—'} icon={<MessageSquare className="w-4 h-4" />} iconTone="cyan" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KpiCard label="Shorts · Avg views" value={data ? formatNum(data.contentPerformance.shortAvgViews, locale) : '—'} icon={<Clapperboard className="w-4 h-4" />} iconTone="violet" />
          <KpiCard label="Shorts · Avg likes" value={data ? formatNum(data.contentPerformance.shortAvgLikes, locale) : '—'} icon={<Heart className="w-4 h-4" />} iconTone="amber" />
          <KpiCard label="Shorts · Avg comments" value={data ? formatNum(data.contentPerformance.shortAvgComments, locale) : '—'} icon={<MessageSquare className="w-4 h-4" />} iconTone="emerald" />
        </div>
      </section>

      {/* Bottom 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* Revenue Breakdown */}
        <section className="rounded-2xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">{t('revenue_breakdown')}</h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
              <Calendar className="w-3.5 h-3.5" />
              {data?.dateRange.label || dateRange.label}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#F59E0B]/10 p-4 border border-[#F59E0B]/20">
              <p className="text-[11px] font-bold tracking-wider text-[#B45309] dark:text-[#FBBF24] uppercase">
                {t('coin_sales')}
              </p>
              <p className="mt-2 text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                {data ? formatUsd(data.revenueBreakdown.coinSales, locale) : '—'}
              </p>
              <p className="mt-1 text-xs font-medium text-[#B45309] dark:text-[#FBBF24] tabular-nums">
                {data ? `${data.revenueBreakdown.coinSalesPct}% of total` : '—'}
              </p>
            </div>

            <div className="rounded-xl bg-[#5B6BFF]/10 p-4 border border-[#5B6BFF]/20">
              <p className="text-[11px] font-bold tracking-wider text-[#4338CA] dark:text-[#A5B4FC] uppercase">
                {t('subscriptions')}
              </p>
              <p className="mt-2 text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                {data ? formatUsd(data.revenueBreakdown.subscriptions, locale) : '—'}
              </p>
              <p className="mt-1 text-xs font-medium text-[#4338CA] dark:text-[#A5B4FC] tabular-nums">
                {data ? `${data.revenueBreakdown.subscriptionsPct}% of total` : '—'}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#16A34A] text-white px-5 py-4 flex items-center justify-between">
            <span className="text-xs font-bold tracking-wider uppercase">{t('total_revenue')}</span>
            <span className="text-2xl font-bold tabular-nums">
              {data ? formatUsd(data.revenueBreakdown.totalRevenue, locale) : '—'}
            </span>
          </div>
        </section>

        {/* Top Countries by Users */}
        <section className="rounded-2xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] p-5">
          <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-4">{t('top_countries')}</h2>
          <div className="space-y-3">
            {data?.topCountries.map((row) => (
              <div key={row.rank} className="flex items-center gap-3">
                <span className="w-6 text-xs font-bold text-[#64748B] tabular-nums">#{row.rank}</span>
                <span className="text-lg leading-none" aria-hidden="true">{row.flag}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">{row.country}</span>
                    <span className="text-[#64748B] dark:text-[#94A3B8] tabular-nums shrink-0">
                      {formatNum(row.users, locale)} · {row.sharePct}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#F4F6FB] dark:bg-[#0B0F19] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#5B6BFF] to-[#06B6D4]"
                      style={{ width: `${Math.min(100, row.sharePct * 3.8)}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
