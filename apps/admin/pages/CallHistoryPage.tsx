import React, { useCallback, useEffect, useState } from 'react';
import { Phone, PhoneCall, Video, CheckCircle2, PhoneMissed, Radio, Search, RotateCcw } from 'lucide-react';
import { useAdmin } from '../core/AdminContext';
import { adminApi, type CursorEnvelope } from '../core/apiClient';
import { formatDuration, formatNum } from '../core/i18n';
import {
  CopyIdButton,
  EmptyState,
  FilterAccordion,
  KpiCard,
  StatusText,
  TableSkeleton,
} from '../components/AdminPrimitives';

interface CallRow {
  id: string;
  historyId: string;
  callId: string;
  callerName: string;
  callerAvatar: string;
  receiverName: string;
  receiverAvatar: string;
  type: 'Audio' | 'Video';
  status: 'Connected' | 'Missed' | 'Ongoing';
  durationSec: number;
  startedAt: string;
}

type CallsResponse = CursorEnvelope<
  CallRow,
  { total: number; audio: number; video: number; connected: number; missed: number; ongoing: number }
>;

export const CallHistoryPage: React.FC = () => {
  const { locale, t, pushToast } = useAdmin();
  const [data, setData] = useState<CallsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');

  const loadCalls = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (search.trim()) p.set('q', search.trim());
      if (status) p.set('status', status);
      if (type) p.set('type', type);
      const res = await adminApi<CallsResponse>(`/calls/history?${p.toString()}`);
      setData(res);
    } catch (err) {
      pushToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, status, type, pushToast]);

  useEffect(() => {
    const id = window.setTimeout(() => void loadCalls(), 180);
    return () => window.clearTimeout(id);
  }, [loadCalls]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">{t('nav_call_history')}</h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">Track real-time SFU audio & video call sessions and completion status</p>
      </div>

      {/* 6 KPI Cards (2x3 Grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <KpiCard label="Total calls" value={data?.meta.kpis ? formatNum(data.meta.kpis.total, locale) : '—'} icon={<PhoneCall className="w-4 h-4" />} iconTone="indigo" />
        <KpiCard label="Audio" value={data?.meta.kpis ? formatNum(data.meta.kpis.audio, locale) : '—'} icon={<Phone className="w-4 h-4" />} iconTone="cyan" />
        <KpiCard label="Video" value={data?.meta.kpis ? formatNum(data.meta.kpis.video, locale) : '—'} icon={<Video className="w-4 h-4" />} iconTone="violet" />
        <KpiCard label="Connected" value={data?.meta.kpis ? formatNum(data.meta.kpis.connected, locale) : '—'} icon={<CheckCircle2 className="w-4 h-4" />} iconTone="emerald" />
        <KpiCard label="Missed" value={data?.meta.kpis ? formatNum(data.meta.kpis.missed, locale) : '—'} icon={<PhoneMissed className="w-4 h-4" />} iconTone="rose" />
        <KpiCard label="Ongoing" value={data?.meta.kpis ? formatNum(data.meta.kpis.ongoing, locale) : '—'} icon={<Radio className="w-4 h-4" />} iconTone="amber" />
      </div>

      <FilterAccordion defaultOpen>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-xs">
          <option value="">All statuses</option>
          <option value="Connected">Connected</option>
          <option value="Missed">Missed</option>
          <option value="Ongoing">Ongoing</option>
        </select>
        <select value={type} onChange={(e) => setType(e.target.value)} className="px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-xs">
          <option value="">All types</option>
          <option value="Video">Video</option>
          <option value="Audio">Audio</option>
        </select>
      </FilterAccordion>

      <div className="rounded-2xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] overflow-hidden">
        <div className="p-4 border-b border-[#E5E7EB] dark:border-[#243047] flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#94A3B8] absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search history ID, call ID, caller, or receiver"
              className="w-full ps-9 pe-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-xs outline-none focus:border-[#5B6BFF]"
            />
          </div>
          <button type="button" onClick={() => void loadCalls()} className="p-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] text-[#64748B] hover:text-[#5B6BFF]">
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {loading ? <TableSkeleton rows={5} /> : !data?.data.length ? <EmptyState /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] dark:border-[#243047] bg-[#F8FAFC] dark:bg-[#0B0F19] text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  <th className="py-3 px-4 text-start">History ID</th>
                  <th className="py-3 px-4 text-start">Call ID</th>
                  <th className="py-3 px-4 text-start">Caller</th>
                  <th className="py-3 px-4 text-start">Receiver</th>
                  <th className="py-3 px-4 text-start">Type</th>
                  <th className="py-3 px-4 text-start">Status</th>
                  <th className="py-3 px-4 text-end">Duration</th>
                  <th className="py-3 px-4 text-start">Call Start</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#243047] text-xs">
                {data.data.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#1C2538]/50">
                    <td className="py-3 px-4"><CopyIdButton value={c.historyId} /></td>
                    <td className="py-3 px-4"><CopyIdButton value={c.callId} /></td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        <img src={c.callerAvatar} alt="" referrerPolicy="no-referrer" className="w-7 h-7 rounded-full object-cover" />
                        <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">{c.callerName}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        <img src={c.receiverAvatar} alt="" referrerPolicy="no-referrer" className="w-7 h-7 rounded-full object-cover" />
                        <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">{c.receiverName}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <StatusText tone={c.type === 'Video' ? 'info' : 'neutral'} label={c.type} />
                    </td>
                    <td className="py-3 px-4">
                      <StatusText
                        tone={c.status === 'Connected' ? 'success' : c.status === 'Missed' ? 'danger' : 'warning'}
                        label={c.status}
                      />
                    </td>
                    <td className="py-3 px-4 text-end tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">{formatDuration(c.durationSec)}</td>
                    <td className="py-3 px-4 whitespace-nowrap text-[#64748B] tabular-nums">
                      {new Date(c.startedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
