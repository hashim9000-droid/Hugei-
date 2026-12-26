import React, { useCallback, useEffect, useState } from 'react';
import { Check, X, Search, ShieldAlert, WalletCards } from 'lucide-react';
import { useAdmin } from '../core/AdminContext';
import { adminApi, makeIdempotencyKey, type CursorEnvelope } from '../core/apiClient';
import { formatNum, formatUsd } from '../core/i18n';
import { CopyIdButton, EmptyState, KpiCard, StatusText, TableSkeleton } from '../components/AdminPrimitives';

interface WithdrawalRow {
  id: string;
  requestId: string;
  userName: string;
  userAvatar: string;
  amountUsd: number;
  coins: number;
  method: string;
  accountMasked: string;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
  processedBy?: string;
}

export const WithdrawRequestsPage: React.FC = () => {
  const { locale, t, pushToast } = useAdmin();
  const [data, setData] = useState<CursorEnvelope<WithdrawalRow> | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = filter ? `?status=${filter}` : '';
      const res = await adminApi<CursorEnvelope<WithdrawalRow>>(`/finance/withdrawals${q}`);
      setData(res);
    } catch (err) {
      pushToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [filter, pushToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const decide = async (row: WithdrawalRow, decision: 'approved' | 'rejected') => {
    if (busyId) return;
    setBusyId(row.id);
    try {
      const res = await adminApi<{ refundTxId?: string }>(`/finance/withdrawals/${row.id}/decision`, {
        method: 'POST',
        idempotencyKey: makeIdempotencyKey(`wd_${row.id}`),
        body: { decision },
      });
      pushToast(
        res.refundTxId
          ? `Withdrawal ${row.requestId} rejected & refunded (${res.refundTxId}).`
          : `Withdrawal ${row.requestId} ${decision} atomically.`,
        'success'
      );
      void load();
    } catch (err) {
      pushToast((err as Error).message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">{t('nav_withdraw')}</h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
          Atomic financial approvals protected by Idempotency-Key with automatic wallet refund on rejection
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <KpiCard label="Pending requests" value={data ? formatNum(data.meta.pendingCount ?? 0, locale) : '—'} icon={<WalletCards className="w-4 h-4" />} iconTone="amber" />
        <KpiCard label="Pending volume" value={data ? formatUsd(data.meta.pendingAmountUsd ?? 0, locale) : '—'} icon={<WalletCards className="w-4 h-4" />} iconTone="indigo" />
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] overflow-hidden">
        <div className="p-4 border-b border-[#E5E7EB] dark:border-[#243047] flex items-center gap-2">
          {['', 'pending', 'approved', 'rejected'].map((s) => (
            <button
              key={s || 'all'}
              type="button"
              onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                filter === s ? 'bg-[#5B6BFF] text-white' : 'bg-[#F4F6FB] dark:bg-[#0B0F19] text-[#64748B]'
              }`}
            >
              {s || 'All'}
            </button>
          ))}
        </div>

        {loading ? <TableSkeleton rows={5} /> : !data?.data.length ? <EmptyState /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] dark:border-[#243047] bg-[#F8FAFC] dark:bg-[#0B0F19] text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  <th className="py-3 px-4 text-start">Request ID</th>
                  <th className="py-3 px-4 text-start">Creator</th>
                  <th className="py-3 px-4 text-end">Amount</th>
                  <th className="py-3 px-4 text-start">Method & Masked Account</th>
                  <th className="py-3 px-4 text-start">Status</th>
                  <th className="py-3 px-4 text-end">Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#243047] text-xs">
                {data.data.map((w) => (
                  <tr key={w.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#1C2538]/50">
                    <td className="py-3 px-4"><CopyIdButton value={w.requestId} /></td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        <img src={w.userAvatar} alt="" referrerPolicy="no-referrer" className="w-8 h-8 rounded-full object-cover" />
                        <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{w.userName}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-end tabular-nums">
                      <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{formatUsd(w.amountUsd, locale)}</div>
                      <div className="text-[11px] text-[#D97706]">{formatNum(w.coins, locale)} coins</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">{w.method}</div>
                      <div className="text-[11px] text-[#64748B] tabular-nums">{w.accountMasked}</div>
                    </td>
                    <td className="py-3 px-4">
                      <StatusText
                        tone={w.status === 'approved' ? 'success' : w.status === 'rejected' ? 'danger' : 'warning'}
                        label={w.status}
                      />
                    </td>
                    <td className="py-3 px-4 text-end">
                      {w.status === 'pending' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === w.id}
                            onClick={() => void decide(w, 'approved')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#16A34A] text-white text-[11px] font-semibold disabled:opacity-50"
                          >
                            <Check className="w-3 h-3" />
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={busyId === w.id}
                            onClick={() => void decide(w, 'rejected')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EF4444] text-white text-[11px] font-semibold disabled:opacity-50"
                          >
                            <X className="w-3 h-3" />
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-[#64748B]">{w.processedBy || 'Processed'}</span>
                      )}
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

interface AuditEntry {
  logId: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  idempotencyKey?: string;
  ip: string;
  userAgent: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  createdAt: string;
}

export const AuditLogsPage: React.FC = () => {
  const { role, t, pushToast } = useAdmin();
  const [items, setItems] = useState<AuditEntry[]>([]);
  const [scope, setScope] = useState<'all' | 'finance_only'>('all');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actorId, setActorId] = useState('');
  const [actionFilter, setActionFilter] = useState('');

  useEffect(() => {
    const id = window.setTimeout(() => {
      setLoading(true);
      const p = new URLSearchParams({ limit: '50' });
      if (search.trim()) p.set('q', search.trim());
      if (actorId.trim()) p.set('actorId', actorId.trim());
      if (actionFilter.trim()) p.set('action', actionFilter.trim());
      adminApi<CursorEnvelope<AuditEntry>>(`/audit-logs?${p.toString()}`)
        .then((res) => {
          setItems(res.data);
          setScope(res.meta.scope || 'all');
        })
        .catch((err) => {
          setItems([]);
          pushToast(err.message, 'error');
        })
        .finally(() => setLoading(false));
    }, 180);
    return () => window.clearTimeout(id);
  }, [search, actorId, actionFilter, role, pushToast]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
          <ShieldAlert className="w-6 h-6 text-[#5B6BFF]" />
          {t('nav_audit_logs')}
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
          Immutable append-only audit trail ({scope === 'finance_only' ? 'Finance events only' : 'All platform events'})
        </p>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] overflow-hidden">
        <div className="p-4 border-b border-[#E5E7EB] dark:border-[#243047] flex flex-wrap gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#94A3B8] absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search logId, targetId, actor, action"
              className="w-full ps-9 pe-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-xs outline-none focus:border-[#5B6BFF]"
            />
          </div>
          <input
            type="text"
            value={actorId}
            onChange={(e) => setActorId(e.target.value)}
            placeholder="Filter actorId"
            className="px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-xs outline-none focus:border-[#5B6BFF] w-40"
          />
          <input
            type="text"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            placeholder="Filter action"
            className="px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-xs outline-none focus:border-[#5B6BFF] w-44"
          />
        </div>

        {loading ? <TableSkeleton rows={6} /> : !items.length ? <EmptyState /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] dark:border-[#243047] bg-[#F8FAFC] dark:bg-[#0B0F19] text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  <th className="py-3 px-4 text-start">Log ID</th>
                  <th className="py-3 px-4 text-start">Actor</th>
                  <th className="py-3 px-4 text-start">Action</th>
                  <th className="py-3 px-4 text-start">Target</th>
                  <th className="py-3 px-4 text-start">Before / After</th>
                  <th className="py-3 px-4 text-start">IP / Key</th>
                  <th className="py-3 px-4 text-start">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#243047] text-xs">
                {items.map((entry) => (
                  <tr key={entry.logId} className="hover:bg-[#F8FAFC] dark:hover:bg-[#1C2538]/50">
                    <td className="py-3 px-4"><CopyIdButton value={entry.logId} /></td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{entry.actorId}</div>
                      <div className="text-[11px] text-[#64748B]">{entry.actorRole} · {entry.actorName}</div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#5B6BFF] whitespace-nowrap">{entry.action}</td>
                    <td className="py-3 px-4 tabular-nums whitespace-nowrap">
                      {entry.targetType} · {entry.targetId}
                    </td>
                    <td className="py-3 px-4 text-[11px] text-[#475569] dark:text-[#CBD5E1] max-w-[240px] truncate">
                      {entry.before ? JSON.stringify(entry.before) : '—'} → {entry.after ? JSON.stringify(entry.after) : '—'}
                    </td>
                    <td className="py-3 px-4 tabular-nums text-[#64748B]">
                      <div>{entry.ip}</div>
                      {entry.idempotencyKey && (
                        <div className="text-[10px] text-[#94A3B8] truncate max-w-[140px]" title={entry.idempotencyKey}>
                          {entry.idempotencyKey}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 tabular-nums text-[#64748B] whitespace-nowrap">
                      {new Date(entry.createdAt).toLocaleString()}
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
