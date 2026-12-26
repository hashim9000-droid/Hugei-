import React, { useMemo, useState } from 'react';
import { Search, Plus, Layers, Activity, CheckCircle2, Clock, StopCircle } from 'lucide-react';
import { useAdmin } from '../core/AdminContext';
import { adminApi } from '../core/apiClient';
import { findNavItem } from '../core/navConfig';
import type { AdminRouteId } from '../core/types';
import { ConfirmDialog, KpiCard, Modal, StatusText } from '../components/AdminPrimitives';

interface ModuleRow {
  id: string;
  primary: string;
  secondary: string;
  metric: string;
  status: 'Active' | 'Pending' | 'Review';
  updated: string;
}

const MODULE_PRESETS: Partial<Record<AdminRouteId, { subtitle: string; rows: ModuleRow[] }>> = {
  verification: {
    subtitle: 'Review creator identity requests and issue verified checkmarks',
    rows: [
      { id: 'VER-301', primary: 'Tariq Al-Mansoor', secondary: '@tariq_live · Creator ID', metric: '48K followers', status: 'Pending', updated: '12m ago' },
      { id: 'VER-302', primary: 'Zara Khan', secondary: '@zara_k · Public Figure', metric: '92K followers', status: 'Review', updated: '1h ago' },
      { id: 'VER-303', primary: 'Nadia Karim', secondary: '@nadia_erbil · Musician', metric: '114K followers', status: 'Active', updated: '3h ago' },
    ],
  },
  'verification-documents': {
    subtitle: 'Encrypted KYC document review queue stored behind signed URLs',
    rows: [
      { id: 'DOC-811', primary: 'Passport Scan #811', secondary: 'Tariq Al-Mansoor · Verified hash', metric: 'Expires 2031', status: 'Pending', updated: '25m ago' },
      { id: 'DOC-810', primary: 'National ID #810', secondary: 'Emre Kaya · Masked preview', metric: 'Region: TR', status: 'Review', updated: '2h ago' },
    ],
  },
  'access-role': {
    subtitle: 'Configure server-enforced RBAC roles and granular API permissions',
    rows: [
      { id: 'ROLE-01', primary: 'super_admin', secondary: 'Full workspace + financial + staff management', metric: '15 permissions', status: 'Active', updated: 'System' },
      { id: 'ROLE-02', primary: 'moderator', secondary: 'Users, content review, reports, call logs', metric: '9 permissions', status: 'Active', updated: 'System' },
      { id: 'ROLE-03', primary: 'finance', secondary: 'Analytics, VIP plans, withdrawals, audit logs', metric: '10 permissions', status: 'Active', updated: 'System' },
      { id: 'ROLE-04', primary: 'support', secondary: 'Read-only directory, calls, feedback, tickets', metric: '6 permissions', status: 'Active', updated: 'System' },
    ],
  },
  staff: {
    subtitle: 'Manage internal operators and Firebase custom claim assignments',
    rows: [
      { id: 'STF-01', primary: 'Hashim Neama', secondary: 'hashim.neama.996zx@gmail.com', metric: 'super_admin', status: 'Active', updated: 'Online' },
      { id: 'STF-02', primary: 'Lina Tariq', secondary: 'lina@hugei.com', metric: 'moderator', status: 'Active', updated: '18m ago' },
      { id: 'STF-03', primary: 'Omar Haddad', secondary: 'omar@hugei.com', metric: 'finance', status: 'Active', updated: '1h ago' },
      { id: 'STF-04', primary: 'Maya Khalil', secondary: 'maya@hugei.com', metric: 'support', status: 'Active', updated: '2h ago' },
    ],
  },
  'live-streams': {
    subtitle: 'Monitor active SFU broadcast rooms, viewer concurrency, and gift flow',
    rows: [
      { id: 'LIV-901', primary: 'Tokyo Midnight Walk', secondary: 'Host: Yuki Tanaka', metric: '1,420 viewers', status: 'Active', updated: 'Live 42m' },
      { id: 'LIV-902', primary: 'Alpine Shoot Q&A', secondary: 'Host: Sophia Martinez', metric: '980 viewers', status: 'Active', updated: 'Live 18m' },
      { id: 'LIV-903', primary: 'Acoustic Rooftop Set', secondary: 'Host: Emre Kaya', metric: '612 viewers', status: 'Review', updated: 'Live 1h 05m' },
    ],
  },
  'coin-plan': {
    subtitle: 'Manage purchasable coin packs and platform commission margins',
    rows: [
      { id: 'CN-100', primary: 'Starter Pack', secondary: '100 Coins + 10 bonus', metric: '$0.99', status: 'Active', updated: '14,200 sold' },
      { id: 'CN-500', primary: 'Creator Pack', secondary: '500 Coins + 75 bonus', metric: '$4.99', status: 'Active', updated: '8,910 sold' },
      { id: 'CN-2500', primary: 'Spotlight Pack', secondary: '2,500 Coins + 500 bonus', metric: '$19.99', status: 'Active', updated: '3,412 sold' },
    ],
  },
  'report-management': {
    subtitle: 'Prioritized safety moderation queue across posts, reels, live rooms, and accounts',
    rows: [
      { id: 'RPT-512', primary: 'Spam / Misleading Link', secondary: 'Target: PST-98414 · 6 reports', metric: 'High priority', status: 'Pending', updated: '8m ago' },
      { id: 'RPT-511', primary: 'Copyright Audio Claim', secondary: 'Target: SHR-5505 · 5 reports', metric: 'Medium', status: 'Review', updated: '34m ago' },
      { id: 'RPT-510', primary: 'Harassment Report', secondary: 'Target: @lucas_vibe · 4 reports', metric: 'Escalated', status: 'Pending', updated: '1h ago' },
    ],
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

const SUPPORT_MANAGE_ROUTES: AdminRouteId[] = [
  'report-management',
  'flagged-content',
  'report-reasons',
  'feedback-types',
  'feedback',
];

export const SecondaryModulePage: React.FC<{ routeId: AdminRouteId }> = ({ routeId }) => {
  const { role, t, pushToast } = useAdmin();
  const canForceEnd = routeId === 'live-streams' && (role === 'super_admin' || role === 'moderator');
  const isReadOnly = role === 'support' && !SUPPORT_MANAGE_ROUTES.includes(routeId);
  const [forceEndTarget, setForceEndTarget] = useState<ModuleRow | null>(null);
  const meta = findNavItem(routeId);
  const title = meta ? t(meta.labelKey, meta.fallbackLabel) : routeId;
  const preset = MODULE_PRESETS[routeId] || {
    subtitle: `Manage ${title.toLowerCase()} records, statuses, and operational rules synced with the hugei backend.`,
    rows: [
      { id: `${routeId.slice(0, 3).toUpperCase()}-101`, primary: `${title} Primary Entry`, secondary: 'Configured via server adapter', metric: '1,240 refs', status: 'Active', updated: 'Today' },
      { id: `${routeId.slice(0, 3).toUpperCase()}-102`, primary: `${title} Secondary Entry`, secondary: 'Awaiting scheduled review', metric: '482 refs', status: 'Pending', updated: 'Yesterday' },
      { id: `${routeId.slice(0, 3).toUpperCase()}-103`, primary: `${title} Regional Rule`, secondary: 'Multi-locale enabled (12 langs)', metric: '96% coverage', status: 'Active', updated: '2d ago' },
    ],
  };

  const [rows, setRows] = useState<ModuleRow[]>(preset.rows);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  React.useEffect(() => {
    setRows(preset.rows);
    setSearch('');
  }, [routeId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) => r.primary.toLowerCase().includes(q) || r.secondary.toLowerCase().includes(q) || r.id.toLowerCase().includes(q)
    );
  }, [rows, search]);

  const handleToggle = (id: string) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: r.status === 'Active' ? 'Review' : 'Active' } : r))
    );
    pushToast(`Updated ${id} status.`, 'success');
  };

  const confirmForceEnd = async () => {
    if (!forceEndTarget) return;
    try {
      await adminApi(`/live/${forceEndTarget.id}/force-end`, {
        method: 'POST',
        body: { reason: 'Ended from HUGEI Admin Workspace' },
      });
      setRows((prev) =>
        prev.map((r) => (r.id === forceEndTarget.id ? { ...r, status: 'Review', updated: 'Ended' } : r))
      );
      pushToast(`Live stream ${forceEndTarget.id} force-ended and logged.`, 'success');
      setForceEndTarget(null);
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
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
    setNewName('');
    setNewDesc('');
    setCreateOpen(false);
    pushToast(`Added new ${title} record.`, 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">{title}</h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            {preset.subtitle}{isReadOnly ? ' · Read-only' : ''}
          </p>
        </div>
        {!isReadOnly && (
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
        <KpiCard label="Active" value={String(rows.filter((r) => r.status === 'Active').length)} icon={<CheckCircle2 className="w-4 h-4" />} iconTone="emerald" />
        <KpiCard label="Pending / Review" value={String(rows.filter((r) => r.status !== 'Active').length)} icon={<Clock className="w-4 h-4" />} iconTone="amber" />
        <KpiCard label="Sync health" value="Ready" icon={<Activity className="w-4 h-4" />} iconTone="cyan" />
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
                    <StatusText tone={row.status === 'Active' ? 'success' : row.status === 'Pending' ? 'warning' : 'info'} label={row.status} />
                  </td>
                  <td className="py-3 px-4 text-end">
                    <div className="inline-flex items-center gap-1.5">
                      {canForceEnd && row.status === 'Active' && (
                        <button
                          type="button"
                          onClick={() => setForceEndTarget(row)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EF4444] text-white text-[11px] font-semibold hover:bg-[#DC2626]"
                        >
                          <StopCircle className="w-3 h-3" />
                          <span>Force End</span>
                        </button>
                      )}
                      {!isReadOnly ? (
                        <button
                          type="button"
                          onClick={() => handleToggle(row.id)}
                          className="px-3 py-1 rounded-lg border border-[#E5E7EB] dark:border-[#243047] text-[11px] font-semibold hover:border-[#5B6BFF] hover:text-[#5B6BFF]"
                        >
                          Toggle status
                        </button>
                      ) : !canForceEnd ? (
                        <span className="text-[11px] text-[#94A3B8]">Read-only</span>
                      ) : null}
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
          <div>
            <label className="block text-xs font-semibold mb-1.5">Details</label>
            <input
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-sm"
            />
          </div>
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
        title="Force-End Live Stream"
        message={`Immediately terminate live stream ${forceEndTarget?.id} ("${forceEndTarget?.primary}")? Viewers will be notified and this action is recorded in the Audit Log.`}
        confirmLabel="Force End"
        onConfirm={() => void confirmForceEnd()}
        onCancel={() => setForceEndTarget(null)}
      />
    </div>
  );
};
