import React, { useCallback, useEffect, useState } from 'react';
import {
  Users,
  UserCheck,
  UserX,
  BadgeCheck,
  Search,
  RotateCcw,
  X,
  Eye,
  ShieldBan,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAdmin } from '../core/AdminContext';
import { adminApi, type CursorEnvelope } from '../core/apiClient';
import { formatNum, formatUsd } from '../core/i18n';
import {
  CopyIdButton,
  DateRangeButton,
  EmptyState,
  FilterAccordion,
  KpiCard,
  Modal,
  StatusText,
  TableSkeleton,
} from '../components/AdminPrimitives';

interface UserRow {
  id: string;
  uniqueId: string;
  name: string;
  username: string;
  avatarUrl: string;
  gender: 'Male' | 'Female' | 'Other';
  email: string;
  mobile: string;
  bankAccount: string;
  country: string;
  countryFlag: string;
  earnedCoins: number;
  netAmount: number;
  reports: number;
  status: 'active' | 'blocked';
  verified: boolean;
  piiMasked: boolean;
  canRevealContact: boolean;
  canRevealBank: boolean;
  canModerate: boolean;
}

type UsersResponse = CursorEnvelope<UserRow, { total: number; active: number; blocked: number; verified: number }>;

export const UsersPage: React.FC = () => {
  const { locale, role, t, pushToast } = useAdmin();
  const [data, setData] = useState<UsersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [cursorStack, setCursorStack] = useState<string[]>([]);
  const activeCursor = cursorStack[cursorStack.length - 1] || '';
  const [statusFilter, setStatusFilter] = useState('');
  const [verifiedFilter, setVerifiedFilter] = useState('');
  const [genderFilter, setGenderFilter] = useState('');
  const [countryFilter, setCountryFilter] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);
  const [revealedPii, setRevealedPii] = useState<Record<string, { email?: string; mobile?: string; bankAccount?: string }>>({});

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedQ(search);
      setCursorStack([]);
    }, 220);
    return () => window.clearTimeout(id);
  }, [search]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: String(pageSize) });
      if (activeCursor) params.set('cursor', activeCursor);
      if (debouncedQ) params.set('q', debouncedQ);
      if (statusFilter) params.set('status', statusFilter);
      if (verifiedFilter) params.set('verified', verifiedFilter);
      if (genderFilter) params.set('gender', genderFilter);
      if (countryFilter) params.set('country', countryFilter);
      const res = await adminApi<UsersResponse>(`/users?${params.toString()}`);
      setData(res);
    } catch (err) {
      pushToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [pageSize, activeCursor, debouncedQ, statusFilter, verifiedFilter, genderFilter, countryFilter, pushToast]);

  useEffect(() => {
    setRevealedPii({});
    setSelectedUser(null);
  }, [role]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers, role]);

  const handleToggleVerify = async (u: UserRow) => {
    try {
      await adminApi(`/users/${u.id}/status`, {
        method: 'PATCH',
        body: { isVerified: !u.verified, reason: !u.verified ? 'Verified by admin' : 'Verification revoked' },
      });
      pushToast(`${u.name} ${!u.verified ? 'verified' : 'unverified'}.`, 'success');
      void loadUsers();
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const handleToggleBlock = async (u: UserRow) => {
    try {
      const willBlock = u.status !== 'blocked';
      await adminApi(`/users/${u.id}/status`, {
        method: 'PATCH',
        body: { isBlocked: willBlock, reason: willBlock ? 'Blocked via admin workspace' : 'Unblocked via admin workspace' },
      });
      pushToast(`${u.name} ${willBlock ? 'blocked' : 'unblocked'}.`, 'success');
      void loadUsers();
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const handleRevealPii = async (u: UserRow, scope: 'all' | 'bank') => {
    try {
      const res = await adminApi<{ email?: string; mobile?: string; bankAccount?: string }>(`/users/${u.id}/reveal-pii`, {
        method: 'POST',
        body: { scope },
      });
      setRevealedPii((prev) => ({ ...prev, [u.id]: { ...prev[u.id], ...res } }));
      pushToast(
        scope === 'bank'
          ? 'Bank details revealed (Finance scope) and logged to Audit Log.'
          : 'Contact & bank details revealed and logged to Audit Log.',
        'info'
      );
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setVerifiedFilter('');
    setGenderFilter('');
    setCountryFilter('');
    setCursorStack([]);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">{t('nav_users')}</h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
          Cursor-paginated directory with RBAC-masked contact details and audited moderation actions
        </p>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Total users" value={data?.meta.kpis ? formatNum(data.meta.kpis.total, locale) : '—'} icon={<Users className="w-4 h-4" />} iconTone="indigo" />
        <KpiCard label="Total active users" value={data?.meta.kpis ? formatNum(data.meta.kpis.active, locale) : '—'} icon={<UserCheck className="w-4 h-4" />} iconTone="emerald" />
        <KpiCard label="Total blocked users" value={data?.meta.kpis ? formatNum(data.meta.kpis.blocked, locale) : '—'} icon={<UserX className="w-4 h-4" />} iconTone="rose" />
        <KpiCard label="Total verified users" value={data?.meta.kpis ? formatNum(data.meta.kpis.verified, locale) : '—'} icon={<BadgeCheck className="w-4 h-4" />} iconTone="cyan" />
      </div>

      {/* Collapsible Filters */}
      <FilterAccordion>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setCursorStack([]); }}
          className="px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-xs text-[#0F172A] dark:text-[#F8FAFC]"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="blocked">Blocked</option>
        </select>
        <select
          value={verifiedFilter}
          onChange={(e) => { setVerifiedFilter(e.target.value); setCursorStack([]); }}
          className="px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-xs text-[#0F172A] dark:text-[#F8FAFC]"
        >
          <option value="">All Verification</option>
          <option value="true">Verified Only</option>
          <option value="false">Unverified Only</option>
        </select>
        <select
          value={genderFilter}
          onChange={(e) => { setGenderFilter(e.target.value); setCursorStack([]); }}
          className="px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-xs text-[#0F172A] dark:text-[#F8FAFC]"
        >
          <option value="">All Genders</option>
          <option value="Female">Female</option>
          <option value="Male">Male</option>
        </select>
        <select
          value={countryFilter}
          onChange={(e) => { setCountryFilter(e.target.value); setCursorStack([]); }}
          className="px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-xs text-[#0F172A] dark:text-[#F8FAFC]"
        >
          <option value="">All Countries</option>
          <option value="United States">United States</option>
          <option value="Iraq">Iraq</option>
          <option value="India">India</option>
          <option value="Germany">Germany</option>
          <option value="Turkey">Turkey</option>
          <option value="Japan">Japan</option>
          <option value="UAE">UAE</option>
        </select>
      </FilterAccordion>

      {/* Data Table Card */}
      <div className="rounded-2xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-[#E5E7EB] dark:border-[#243047] flex flex-wrap items-center gap-2.5">
          <select
            value={pageSize}
            onChange={(e) => { setPageSize(Number(e.target.value)); setCursorStack([]); }}
            className="px-2.5 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] tabular-nums"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>

          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#94A3B8] absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by user, username, uniqueId, email, mobile"
              className="w-full ps-9 pe-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-xs text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#94A3B8] outline-none focus:border-[#5B6BFF]"
            />
          </div>

          <DateRangeButton />

          <button
            type="button"
            onClick={resetFilters}
            title={t('clear')}
            className="p-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] text-[#64748B] hover:text-[#0F172A] dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => void loadUsers()}
            title={t('refresh')}
            className="p-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] text-[#64748B] hover:text-[#5B6BFF]"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Table */}
        {loading ? (
          <TableSkeleton rows={6} />
        ) : !data?.data.length ? (
          <EmptyState actionLabel={t('clear')} onAction={resetFilters} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] dark:border-[#243047] bg-[#F8FAFC] dark:bg-[#0B0F19] text-[11px] font-semibold tracking-wider text-[#64748B] dark:text-[#94A3B8] uppercase">
                  <th className="py-3 px-4 text-start">User</th>
                  <th className="py-3 px-4 text-start">Gender</th>
                  <th className="py-3 px-4 text-start">Email / Mobile</th>
                  <th className="py-3 px-4 text-start">Country</th>
                  <th className="py-3 px-4 text-end">Earned Coins</th>
                  <th className="py-3 px-4 text-end">Net Amount</th>
                  <th className="py-3 px-4 text-end">Reports</th>
                  <th className="py-3 px-4 text-start">Status</th>
                  <th className="py-3 px-4 text-end">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#243047] text-xs">
                {data.data.map((u) => {
                  const pii = revealedPii[u.id];
                  return (
                    <tr key={u.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#1C2538]/50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-[210px]">
                          <img src={u.avatarUrl} alt={u.name} referrerPolicy="no-referrer" className="w-9 h-9 rounded-full object-cover shrink-0" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">{u.name}</span>
                              {u.verified && <BadgeCheck className="w-3.5 h-3.5 text-[#5B6BFF] shrink-0" />}
                            </div>
                            <p className="text-[11px] text-[#64748B] truncate">@{u.username}</p>
                            <CopyIdButton value={u.uniqueId} />
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#475569] dark:text-[#CBD5E1]">{u.gender}</td>
                      <td className="py-3 px-4">
                        <div className="text-[#0F172A] dark:text-[#F8FAFC]">{pii?.email || u.email}</div>
                        <div className="text-[11px] text-[#64748B] tabular-nums">{pii?.mobile || u.mobile}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-[#475569] dark:text-[#CBD5E1]">
                        <span className="me-1.5">{u.countryFlag}</span>
                        {u.country}
                      </td>
                      <td className="py-3 px-4 text-end font-semibold text-[#D97706] dark:text-[#F59E0B] tabular-nums">
                        {formatNum(u.earnedCoins, locale)}
                      </td>
                      <td className="py-3 px-4 text-end font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                        {formatUsd(u.netAmount, locale)}
                      </td>
                      <td className={`py-3 px-4 text-end font-semibold tabular-nums ${u.reports > 0 ? 'text-[#EF4444]' : 'text-[#64748B]'}`}>
                        {u.reports}
                      </td>
                      <td className="py-3 px-4">
                        <StatusText tone={u.status === 'active' ? 'success' : 'danger'} label={u.status === 'active' ? 'Active' : 'Blocked'} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => setSelectedUser(u)} title="View profile" className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#5B6BFF]/10 hover:text-[#5B6BFF]">
                            <Eye className="w-4 h-4" />
                          </button>
                          {u.canModerate && (
                            <>
                              <button type="button" onClick={() => void handleToggleVerify(u)} title={u.verified ? 'Remove verification' : 'Verify user'} className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#06B6D4]/10 hover:text-[#06B6D4]">
                                <CheckCircle2 className="w-4 h-4" />
                              </button>
                              <button type="button" onClick={() => void handleToggleBlock(u)} title={u.status === 'blocked' ? 'Unblock user' : 'Block user'} className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#EF4444]/10 hover:text-[#EF4444]">
                                <ShieldBan className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {data && (
          <div className="px-4 py-3 border-t border-[#E5E7EB] dark:border-[#243047] flex items-center justify-between text-xs text-[#64748B] dark:text-[#94A3B8]">
            <span className="tabular-nums">
              {t('showing')} {data.data.length} {t('of')} {data.meta.total ?? data.data.length} · Page {cursorStack.length + 1}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={cursorStack.length === 0}
                onClick={() => setCursorStack((s) => s.slice(0, -1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#243047] disabled:opacity-40 hover:bg-[#F4F6FB] dark:hover:bg-[#1C2538]"
              >
                <ChevronLeft className="w-3.5 h-3.5 rtl-mirror" />
                <span>{t('previous')}</span>
              </button>
              <button
                type="button"
                disabled={!data.meta.hasMore || !data.meta.nextCursor}
                onClick={() => {
                  const next = data.meta.nextCursor;
                  if (next) setCursorStack((s) => [...s, next]);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-[#243047] disabled:opacity-40 hover:bg-[#F4F6FB] dark:hover:bg-[#1C2538]"
              >
                <span>{t('next')}</span>
                <ChevronRight className="w-3.5 h-3.5 rtl-mirror" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* User Inspection Modal */}
      <Modal open={Boolean(selectedUser)} onClose={() => setSelectedUser(null)} title="User Profile Summary">
        {selectedUser && (
          <div className="space-y-4">
            <div className="flex items-center gap-3.5">
              <img src={selectedUser.avatarUrl} alt={selectedUser.name} referrerPolicy="no-referrer" className="w-14 h-14 rounded-full object-cover" />
              <div>
                <div className="flex items-center gap-1.5">
                  <h4 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">{selectedUser.name}</h4>
                  {selectedUser.verified && <BadgeCheck className="w-4 h-4 text-[#5B6BFF]" />}
                </div>
                <p className="text-xs text-[#64748B]">@{selectedUser.username} · {selectedUser.uniqueId}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#F4F6FB] dark:bg-[#0B0F19]">
                <p className="text-[#64748B]">Email</p>
                <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5 break-all">
                  {revealedPii[selectedUser.id]?.email || selectedUser.email}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#F4F6FB] dark:bg-[#0B0F19]">
                <p className="text-[#64748B]">Mobile</p>
                <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5 tabular-nums">
                  {revealedPii[selectedUser.id]?.mobile || selectedUser.mobile}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#F4F6FB] dark:bg-[#0B0F19]">
                <p className="text-[#64748B]">Earned Coins</p>
                <p className="font-bold text-[#D97706] dark:text-[#F59E0B] mt-0.5 tabular-nums">{formatNum(selectedUser.earnedCoins, locale)}</p>
              </div>
              <div className="p-3 rounded-xl bg-[#F4F6FB] dark:bg-[#0B0F19]">
                <p className="text-[#64748B]">Net Amount</p>
                <p className="font-bold text-[#16A34A] mt-0.5 tabular-nums">{formatUsd(selectedUser.netAmount, locale)}</p>
              </div>
              <div className="col-span-2 p-3 rounded-xl bg-[#F4F6FB] dark:bg-[#0B0F19]">
                <p className="text-[#64748B]">Bank Account (Masked by Default)</p>
                <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5 tabular-nums">
                  {revealedPii[selectedUser.id]?.bankAccount || selectedUser.bankAccount}
                </p>
              </div>
            </div>
            {selectedUser.canRevealContact && !revealedPii[selectedUser.id]?.email && (
              <button
                type="button"
                onClick={() => void handleRevealPii(selectedUser, 'all')}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#5B6BFF] to-[#6366F1] text-white text-xs font-semibold"
              >
                Reveal Contact & Bank Details (Audit Logged)
              </button>
            )}
            {!selectedUser.canRevealContact && selectedUser.canRevealBank && !revealedPii[selectedUser.id]?.bankAccount && (
              <button
                type="button"
                onClick={() => void handleRevealPii(selectedUser, 'bank')}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#5B6BFF] to-[#6366F1] text-white text-xs font-semibold"
              >
                Reveal Bank Account Only — Finance Scope (Audit Logged)
              </button>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
