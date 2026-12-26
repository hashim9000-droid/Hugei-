import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, Plus, Layers, Activity, CheckCircle2, Clock, StopCircle, Check, X } from 'lucide-react';
import { useAdmin } from '../core/AdminContext';
import { adminApi, type CursorEnvelope } from '../core/apiClient';
import { findNavItem } from '../core/navConfig';
import type { AdminRouteId } from '../core/types';
import { ConfirmDialog, KpiCard, Modal, StatusText } from '../components/AdminPrimitives';

interface ModuleRow {
  id: string;
  primary: string;
  secondary: string;
  metric: string;
  status: 'Active' | 'Pending' | 'Review' | 'Ended' | 'Approved' | 'Rejected' | 'Resolved' | 'Dismissed';
  updated: string;
  raw?: Record<string, unknown>;
}

const SUPPORT_MANAGE_ROUTES: AdminRouteId[] = [
  'report-management',
  'flagged-content',
  'report-reasons',
  'feedback-types',
  'feedback',
];

const API_BACKED_ROUTES: AdminRouteId[] = [
  'verification',
  'staff',
  'access-role',
  'live-streams',
  'coin-plan',
  'gifts',
  'wallet-history',
  'report-management',
];

const MODULE_PRESETS: Partial<Record<AdminRouteId, { subtitle: string; rows: ModuleRow[] }>> = {
  verification: {
    subtitle: 'Review creator identity requests, inspect signed document metadata, and dispatch notifications',
    rows: [],
  },
  'verification-documents': {
    subtitle: 'Encrypted KYC document review queue stored behind signed URLs',
    rows: [
      { id: 'DOC-811', primary: 'Passport Scan #811', secondary: 'Tariq Al-Mansoor · Verified hash', metric: 'Expires 2031', status: 'Pending', updated: '25m ago' },
      { id: 'DOC-810', primary: 'National ID #810', secondary: 'Emre Kaya · Masked preview', metric: 'Region: TR', status: 'Review', updated: '2h ago' },
    ],
  },
  'access-role': {
    subtitle: 'Server-enforced RBAC roles and custom-claim permission matrix',
    rows: [],
  },
  staff: {
    subtitle: 'Manage internal operators and Firebase custom claim role mappings',
    rows: [],
  },
  'live-streams': {
    subtitle: 'Monitor active SFU broadcast rooms, viewer concurrency, gifts, and terminate streams',
    rows: [],
  },
  'coin-plan': {
    subtitle: 'Manage purchasable coin packages and live store availability',
    rows: [],
  },
  gifts: {
    subtitle: 'Manage virtual gift catalog prices and streaming FX tiers',
    rows: [],
  },
  'wallet-history': {
    subtitle: 'Read-only immutable wallet transaction ledger including automatic withdrawal refunds',
    rows: [],
  },
  'report-management': {
    subtitle: 'Prioritized safety moderation queue preserving strict reporter anonymity',
    rows: [],
  },
  settings: {
    subtitle: 'Global platform configuration, AdMob intervals, Remote Config flags, and security controls',
    rows: [
      { id: 'CFG-01', primary: 'AdMob Feed Interval', secondary: 'Remote Config key: feed_ad_interval', metric: 'Every 4 items', status: 'Active', updated: 'Synced' },
      { id: 'CFG-02', primary: 'AdMob Shorts Interval', secondary: 'Remote Config key: shorts_ad_interval', metric: 'Every 4 items', status: 'Active', updated: 'Synced' },
      { id: 'CFG-03', primary: 'Firebase App Check', secondary: 'reCAPTCHA Enterprise + Play Integrity', metric: 'Enforced in prod', status: 'Active', updated: 'Verified' },
      { id: 'CFG-04', primary: 'Redis Pub/Sub Gateway', secondary: 'Horizontal WebSocket + SSE fan-out', metric: 'Auto-fallback', status: 'Active', updated: 'Healthy' },
    ],
  },
};

export const SecondaryModulePage: React.FC<{ routeId: AdminRouteId }> = ({ routeId }) => {
  const { role, t, pushToast } = useAdmin();
  const canForceEnd = routeId === 'live-streams' && (role === 'super_admin' || role === 'moderator');
  const isReadOnly =
    routeId === 'wallet-history' ||
    (role === 'support' && !SUPPORT_MANAGE_ROUTES.includes(routeId));
  const isApiBacked = API_BACKED_ROUTES.includes(routeId);

  const [forceEndTarget, setForceEndTarget] = useState<ModuleRow | null>(null);
  const meta = findNavItem(routeId);
  const title = meta ? t(meta.labelKey, meta.fallbackLabel) : routeId;
  const preset = MODULE_PRESETS[routeId] || {
    subtitle: `Manage ${title.toLowerCase()} records, statuses, and operational rules synced with the hugei backend.`,
    rows: [
      { id: `${routeId.slice(0, 3).toUpperCase()}-101`, primary: `${title} Primary Entry`, secondary: 'Configured via server adapter', metric: '1,240 refs', status: 'Active', updated: 'Today' },
      { id: `${routeId.slice(0, 3).toUpperCase()}-102`, primary: `${title} Secondary Entry`, secondary: 'Awaiting scheduled review', metric: '482 refs', status: 'Pending', updated: 'Yesterday' },
    ],
  };

  const [rows, setRows] = useState<ModuleRow[]>(preset.rows);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newRole, setNewRole] = useState<'super_admin' | 'moderator' | 'finance' | 'support'>('support');
  const [newCoins, setNewCoins] = useState('1000');
  const [newBonusCoins, setNewBonusCoins] = useState('100');
  const [newPriceUsd, setNewPriceUsd] = useState('9.99');
  const [newCoinPrice, setNewCoinPrice] = useState('100');

  const loadFromApi = useCallback(async () => {
    if (!isApiBacked) {
      setRows(preset.rows);
      return;
    }
    try {
      if (routeId === 'verification') {
        const res = await adminApi<CursorEnvelope<{ id: string; userName: string; username: string; category: string; followers: number; documentType: string; documentMeta: string; status: 'pending' | 'approved' | 'rejected' }>>('/verifications');
        setRows(
          res.data.map((v) => ({
            id: v.id,
            primary: v.userName,
            secondary: `@${v.username} · ${v.documentType} (${v.documentMeta})`,
            metric: `${v.followers.toLocaleString()} followers`,
            status: v.status === 'approved' ? 'Approved' : v.status === 'rejected' ? 'Rejected' : 'Pending',
            updated: v.category,
            raw: v as unknown as Record<string, unknown>,
          }))
        );
      } else if (routeId === 'staff') {
        const res = await adminApi<CursorEnvelope<{ id: string; name: string; email: string; role: string; status: string; lastActive: string }>>('/staff');
        setRows(
          res.data.map((s) => ({
            id: s.id,
            primary: s.name,
            secondary: s.email,
            metric: s.role,
            status: s.status === 'active' ? 'Active' : 'Review',
            updated: s.lastActive,
          }))
        );
      } else if (routeId === 'access-role') {
        const res = await adminApi<CursorEnvelope<{ id: string; name: string; permissionCount: number; staffCount: number }>>('/roles');
        setRows(
          res.data.map((r) => ({
            id: r.id,
            primary: r.name,
            secondary: `${r.staffCount} assigned staff`,
            metric: `${r.permissionCount} permissions`,
            status: 'Active',
            updated: 'Custom Claim',
          }))
        );
      } else if (routeId === 'live-streams') {
        const res = await adminApi<CursorEnvelope<{ streamId: string; title: string; hostName: string; viewers: number; giftsCoins: number; status: 'live' | 'ended' }>>('/live/active?includeEnded=true');
        setRows(
          res.data.map((l) => ({
            id: l.streamId,
            primary: l.title,
            secondary: `Host: ${l.hostName}`,
            metric: `${l.viewers.toLocaleString()} viewers · ${l.giftsCoins.toLocaleString()} coins`,
            status: l.status === 'live' ? 'Active' : 'Ended',
            updated: l.status === 'live' ? 'LIVE' : 'Terminated',
          }))
        );
      } else if (routeId === 'coin-plan') {
        const res = await adminApi<CursorEnvelope<{ id: string; name: string; coins: number; bonusCoins: number; priceUsd: number; active: boolean; soldCount: number }>>('/monetization/coin-plans');
        setRows(
          res.data.map((c) => ({
            id: c.id,
            primary: c.name,
            secondary: `${c.coins.toLocaleString()} coins + ${c.bonusCoins.toLocaleString()} bonus`,
            metric: `$${c.priceUsd.toFixed(2)}`,
            status: c.active ? 'Active' : 'Review',
            updated: `${c.soldCount.toLocaleString()} sold`,
          }))
        );
      } else if (routeId === 'gifts') {
        const res = await adminApi<CursorEnvelope<{ id: string; name: string; category: string; coinPrice: number; sentCount: number; active: boolean }>>('/monetization/gifts');
        setRows(
          res.data.map((g) => ({
            id: g.id,
            primary: g.name,
            secondary: g.category,
            metric: `${g.coinPrice.toLocaleString()} coins`,
            status: g.active ? 'Active' : 'Review',
            updated: `${g.sentCount.toLocaleString()} sent`,
          }))
        );
      } else if (routeId === 'wallet-history') {
        const res = await adminApi<CursorEnvelope<{ txId: string; userName: string; type: string; source: string; coins: number; amountUsd: number; referenceId: string }>>('/history/wallet');
        setRows(
          res.data.map((tx) => ({
            id: tx.txId,
            primary: `${tx.userName} · ${tx.type.toUpperCase()}`,
            secondary: `${tx.source} · Ref: ${tx.referenceId}`,
            metric: `$${tx.amountUsd.toFixed(2)} (${tx.coins.toLocaleString()} coins)`,
            status: tx.type === 'refund' ? 'Pending' : 'Active',
            updated: 'Immutable',
          }))
        );
      } else if (routeId === 'report-management') {
        const res = await adminApi<CursorEnvelope<{ id: string; reportId: string; targetType: string; targetId: string; reason: string; priority: string; reportCount: number; status: 'pending' | 'resolved' | 'dismissed' }>>('/reports');
        setRows(
          res.data.map((r) => ({
            id: r.reportId,
            primary: r.reason,
            secondary: `${r.targetType}: ${r.targetId} · ${r.reportCount} reports (anon)`,
            metric: r.priority.toUpperCase(),
            status: r.status === 'resolved' ? 'Resolved' : r.status === 'dismissed' ? 'Dismissed' : 'Pending',
            updated: r.status,
            raw: r as unknown as Record<string, unknown>,
          }))
        );
      }
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  }, [isApiBacked, routeId, pushToast]);

  useEffect(() => {
    setSearch('');
    void loadFromApi();
  }, [routeId, role, loadFromApi]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) => r.primary.toLowerCase().includes(q) || r.secondary.toLowerCase().includes(q) || r.id.toLowerCase().includes(q)
    );
  }, [rows, search]);

  const handleToggle = async (row: ModuleRow) => {
    try {
      if (routeId === 'coin-plan') {
        await adminApi(`/monetization/coin-plans/${row.id}`, {
          method: 'PATCH',
          body: { active: row.status !== 'Active' },
        });
        void loadFromApi();
      } else if (routeId === 'gifts') {
        await adminApi(`/monetization/gifts/${row.id}`, {
          method: 'PATCH',
          body: { active: row.status !== 'Active' },
        });
        void loadFromApi();
      } else if (routeId === 'staff') {
        await adminApi(`/staff/${row.id}`, {
          method: 'PATCH',
          body: { status: row.status === 'Active' ? 'disabled' : 'active' },
        });
        void loadFromApi();
      } else if (routeId === 'settings') {
        const nextActive = row.status !== 'Active';
        await adminApi('/settings', {
          method: 'PATCH',
          body: { key: row.id, name: row.primary, enabled: nextActive },
        });
        setRows((prev) =>
          prev.map((r) => (r.id === row.id ? { ...r, status: nextActive ? 'Active' : 'Review' } : r))
        );
      } else {
        setRows((prev) =>
          prev.map((r) => (r.id === row.id ? { ...r, status: r.status === 'Active' ? 'Review' : 'Active' } : r))
        );
      }
      pushToast(`Updated ${row.id} status.`, 'success');
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const handleVerificationDecision = async (row: ModuleRow, decision: 'approved' | 'rejected') => {
    try {
      await adminApi(`/verifications/${row.id}/decision`, {
        method: 'POST',
        body: { decision, reason: decision === 'approved' ? 'Identity documents verified' : 'Insufficient documentation' },
      });
      pushToast(`Verification ${row.id} ${decision} and user notified.`, 'success');
      void loadFromApi();
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const handleReportResolve = async (row: ModuleRow, status: 'resolved' | 'dismissed') => {
    try {
      await adminApi(`/reports/${row.id}/resolve`, {
        method: 'POST',
        body: { status, actionTaken: status === 'resolved' ? 'Action enforced by moderation' : 'Dismissed after review' },
      });
      pushToast(`Report ${row.id} marked ${status}.`, 'success');
      void loadFromApi();
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const confirmForceEnd = async () => {
    if (!forceEndTarget) return;
    try {
      await adminApi(`/live/${forceEndTarget.id}/terminate`, {
        method: 'POST',
        body: { reason: 'Terminated from HUGEI Admin Workspace' },
      });
      pushToast(`Live stream ${forceEndTarget.id} terminated and logged.`, 'success');
      setForceEndTarget(null);
      void loadFromApi();
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      if (routeId === 'staff') {
        await adminApi('/staff', {
          method: 'POST',
          body: { name: newName.trim(), email: newDesc.trim() || `${newName.trim().toLowerCase().replace(/\s+/g, '.')}@hugei.com`, role: newRole },
        });
        void loadFromApi();
      } else if (routeId === 'coin-plan') {
        await adminApi('/monetization/coin-plans', {
          method: 'POST',
          body: {
            name: newName.trim(),
            coins: Math.max(1, Math.floor(Number(newCoins) || 1000)),
            bonusCoins: Math.max(0, Math.floor(Number(newBonusCoins) || 0)),
            priceUsd: Math.max(0.01, Number(newPriceUsd) || 9.99),
            active: true,
          },
        });
        void loadFromApi();
      } else if (routeId === 'gifts') {
        await adminApi('/monetization/gifts', {
          method: 'POST',
          body: {
            name: newName.trim(),
            category: newDesc.trim() || 'Classic',
            coinPrice: Math.max(1, Math.floor(Number(newCoinPrice) || 100)),
            active: true,
          },
        });
        void loadFromApi();
      } else {
        setRows((prev) => [
          {
            id: `${routeId.slice(0, 3).toUpperCase()}-${Math.floor(400 + Math.random() * 500)}`,
            primary: newName.trim(),
            secondary: newDesc.trim() || 'Created from Admin Workspace',
            metric: 'New',
            status: 'Active',
            updated: 'Just now',
          },
          ...prev,
        ]);
      }
      setNewName('');
      setNewDesc('');
      setNewRole('support');
      setNewCoins('1000');
      setNewBonusCoins('100');
      setNewPriceUsd('9.99');
      setNewCoinPrice('100');
      setCreateOpen(false);
      pushToast(`Added new ${title} record.`, 'success');
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const showAddButton = !isReadOnly && routeId !== 'verification' && routeId !== 'report-management' && routeId !== 'live-streams' && routeId !== 'access-role';

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">{title}</h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            {preset.subtitle}{isReadOnly ? ' · Read-only' : ''}
          </p>
        </div>
        {showAddButton && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#5B6BFF] to-[#6366F1] text-white text-xs font-semibold hover:opacity-95 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Entry</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total records" value={String(rows.length)} icon={<Layers className="w-4 h-4" />} iconTone="indigo" />
        <KpiCard label="Active / Resolved" value={String(rows.filter((r) => r.status === 'Active' || r.status === 'Approved' || r.status === 'Resolved').length)} icon={<CheckCircle2 className="w-4 h-4" />} iconTone="emerald" />
        <KpiCard label="Pending / Review" value={String(rows.filter((r) => r.status === 'Pending' || r.status === 'Review').length)} icon={<Clock className="w-4 h-4" />} iconTone="amber" />
        <KpiCard label="API Mode" value={isApiBacked ? 'Live' : 'Ready'} icon={<Activity className="w-4 h-4" />} iconTone="cyan" />
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] overflow-hidden">
        <div className="p-4 border-b border-[#E5E7EB] dark:border-[#243047]">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#94A3B8] absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${title.toLowerCase()}...`}
              className="w-full ps-9 pe-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-xs outline-none focus:border-[#5B6BFF]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-[#E5E7EB] dark:border-[#243047] bg-[#F8FAFC] dark:bg-[#0B0F19] text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                <th className="py-3 px-4 text-start">ID</th>
                <th className="py-3 px-4 text-start">Name</th>
                <th className="py-3 px-4 text-start">Details</th>
                <th className="py-3 px-4 text-start">Metric</th>
                <th className="py-3 px-4 text-start">Status</th>
                <th className="py-3 px-4 text-end">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#243047] text-xs">
              {filtered.map((row) => (
                <tr key={row.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#1C2538]/50">
                  <td className="py-3 px-4 font-semibold text-[#64748B] tabular-nums">{row.id}</td>
                  <td className="py-3 px-4 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{row.primary}</td>
                  <td className="py-3 px-4 text-[#475569] dark:text-[#CBD5E1]">{row.secondary}</td>
                  <td className="py-3 px-4 tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">{row.metric}</td>
                  <td className="py-3 px-4">
                    <StatusText
                      tone={
                        row.status === 'Active' || row.status === 'Approved' || row.status === 'Resolved'
                          ? 'success'
                          : row.status === 'Pending'
                            ? 'warning'
                            : row.status === 'Rejected' || row.status === 'Ended'
                              ? 'danger'
                              : 'info'
                      }
                      label={row.status}
                    />
                  </td>
                  <td className="py-3 px-4 text-end">
                    <div className="inline-flex items-center gap-1.5">
                      {routeId === 'verification' && row.status === 'Pending' && (role === 'super_admin' || role === 'moderator') && (
                        <>
                          <button type="button" onClick={() => void handleVerificationDecision(row, 'approved')} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#16A34A] text-white text-[11px] font-semibold">
                            <Check className="w-3 h-3" /> Approve
                          </button>
                          <button type="button" onClick={() => void handleVerificationDecision(row, 'rejected')} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EF4444] text-white text-[11px] font-semibold">
                            <X className="w-3 h-3" /> Reject
                          </button>
                        </>
                      )}
                      {routeId === 'report-management' && row.status === 'Pending' && (
                        <>
                          <button type="button" onClick={() => void handleReportResolve(row, 'resolved')} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#16A34A] text-white text-[11px] font-semibold">
                            <Check className="w-3 h-3" /> Resolve
                          </button>
                          <button type="button" onClick={() => void handleReportResolve(row, 'dismissed')} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E5E7EB] dark:border-[#243047] text-[11px] font-semibold">
                            Dismiss
                          </button>
                        </>
                      )}
                      {canForceEnd && row.status === 'Active' && (
                        <button
                          type="button"
                          onClick={() => setForceEndTarget(row)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EF4444] text-white text-[11px] font-semibold hover:bg-[#DC2626]"
                        >
                          <StopCircle className="w-3 h-3" />
                          <span>Terminate</span>
                        </button>
                      )}
                      {!isReadOnly && !['verification', 'report-management', 'live-streams', 'access-role'].includes(routeId) && (
                        <button
                          type="button"
                          onClick={() => void handleToggle(row)}
                          className="px-3 py-1 rounded-lg border border-[#E5E7EB] dark:border-[#243047] text-[11px] font-semibold hover:border-[#5B6BFF] hover:text-[#5B6BFF]"
                        >
                          Toggle status
                        </button>
                      )}
                      {isReadOnly && !canForceEnd && (
                        <span className="text-[11px] text-[#94A3B8]">Read-only</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title={`Add ${title} Entry`}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Name / Title</label>
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-sm"
              required
            />
          </div>
          {routeId !== 'coin-plan' && (
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                {routeId === 'staff' ? 'Email' : routeId === 'gifts' ? 'Category' : 'Details'}
              </label>
              <input
                value={newDesc}
                type={routeId === 'staff' ? 'email' : 'text'}
                onChange={(e) => setNewDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-sm"
              />
            </div>
          )}
          {routeId === 'staff' && (
            <div>
              <label className="block text-xs font-semibold mb-1.5">Role</label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as 'super_admin' | 'moderator' | 'finance' | 'support')}
                className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-sm"
              >
                <option value="support">Support</option>
                <option value="moderator">Moderator</option>
                <option value="finance">Finance</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>
          )}
          {routeId === 'coin-plan' && (
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Coins</label>
                <input
                  type="number"
                  min={1}
                  value={newCoins}
                  onChange={(e) => setNewCoins(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-sm tabular-nums"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Bonus</label>
                <input
                  type="number"
                  min={0}
                  value={newBonusCoins}
                  onChange={(e) => setNewBonusCoins(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Price (USD)</label>
                <input
                  type="number"
                  min={0.01}
                  step="0.01"
                  value={newPriceUsd}
                  onChange={(e) => setNewPriceUsd(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-sm tabular-nums"
                  required
                />
              </div>
            </div>
          )}
          {routeId === 'gifts' && (
            <div>
              <label className="block text-xs font-semibold mb-1.5">Coin Price</label>
              <input
                type="number"
                min={1}
                value={newCoinPrice}
                onChange={(e) => setNewCoinPrice(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-sm tabular-nums"
                required
              />
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] text-xs font-semibold">
              {t('cancel')}
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#5B6BFF] to-[#6366F1] text-white text-xs font-semibold">
              {t('save')}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(forceEndTarget)}
        title="Terminate Live Stream"
        message={`Immediately terminate live stream ${forceEndTarget?.id} ("${forceEndTarget?.primary}") via RTC webhook? Viewers will be notified and this action is recorded in the Audit Log.`}
        confirmLabel="Terminate"
        onConfirm={() => void confirmForceEnd()}
        onCancel={() => setForceEndTarget(null)}
      />
    </div>
  );
};
