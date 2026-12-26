import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  Clapperboard,
  Heart,
  MessageSquare,
  Flag,
  Search,
  EyeOff,
  Trash2,
  Play,
  BadgeCheck,
  Music2,
  RotateCcw,
} from 'lucide-react';
import { useAdmin } from '../core/AdminContext';
import { adminApi, type CursorEnvelope } from '../core/apiClient';
import { formatDuration, formatNum } from '../core/i18n';
import {
  ConfirmDialog,
  CopyIdButton,
  DateRangeButton,
  EmptyState,
  FilterAccordion,
  KpiCard,
  Modal,
  StatusText,
  TableSkeleton,
} from '../components/AdminPrimitives';

interface PostItem {
  id: string;
  postId: string;
  userName: string;
  username: string;
  userAvatar: string;
  userVerified: boolean;
  imageUrl: string;
  caption: string;
  likes: number;
  comments: number;
  reports: number;
  privacy: 'Public' | 'Followers' | 'Subscribers';
  status: 'active' | 'hidden';
  createdAt: string;
}

interface ShortItem {
  id: string;
  shortId: string;
  userName: string;
  username: string;
  userAvatar: string;
  thumbnailUrl: string;
  caption: string;
  songTitle: string;
  durationSec: number;
  likes: number;
  comments: number;
  views: number;
  reports: number;
  status: 'active' | 'hidden';
  createdAt: string;
}

export const FeedPostsPage: React.FC = () => {
  const { role, locale, t, pushToast } = useAdmin();
  const canModerate = role === 'super_admin' || role === 'moderator';
  const [data, setData] = useState<CursorEnvelope<PostItem, Record<string, number>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [privacy, setPrivacy] = useState('');
  const [status, setStatus] = useState('');
  const [preview, setPreview] = useState<PostItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PostItem | null>(null);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (search.trim()) p.set('q', search.trim());
      if (privacy) p.set('privacy', privacy);
      if (status) p.set('status', status);
      const res = await adminApi<CursorEnvelope<PostItem, Record<string, number>>>(`/content/posts?${p.toString()}`);
      setData(res);
    } catch (err) {
      pushToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, privacy, status, pushToast]);

  useEffect(() => {
    const id = window.setTimeout(() => void loadPosts(), 180);
    return () => window.clearTimeout(id);
  }, [loadPosts]);

  const toggleHide = async (item: PostItem) => {
    try {
      const next = item.status === 'active' ? 'hidden' : 'active';
      await adminApi(`/content/posts/${item.id}`, { method: 'PATCH', body: { status: next } });
      pushToast(`Post ${item.postId} marked ${next}.`, 'success');
      void loadPosts();
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi(`/content/posts/${deleteTarget.id}`, {
        method: 'DELETE',
        body: { reason: 'Removed from Feed & Posts moderation queue' },
      });
      pushToast(`Post ${deleteTarget.postId} soft-deleted and author notified.`, 'success');
      setDeleteTarget(null);
      void loadPosts();
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const pk = data?.meta.kpis;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">{t('nav_feed_posts')}</h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">Moderate published posts, inspect attachments, and audit reported items</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="POSTS" value={pk ? formatNum(pk.posts, locale) : '—'} subtext="total" delta={pk ? `▲ +${pk.postsToday} today` : ''} icon={<Image className="w-4 h-4" />} iconTone="indigo" />
        <KpiCard label="LIKES" value={pk ? formatNum(pk.likes, locale) : '—'} subtext="total" delta={pk ? `▲ +${formatNum(pk.likesToday, locale)} today` : ''} icon={<Heart className="w-4 h-4" />} iconTone="rose" />
        <KpiCard label="COMMENTS" value={pk ? formatNum(pk.comments, locale) : '—'} subtext="total" delta={pk ? `▲ +${pk.commentsToday} today` : ''} icon={<MessageSquare className="w-4 h-4" />} iconTone="cyan" />
        <KpiCard label="REPORTS" value={pk ? formatNum(pk.reports, locale) : '—'} subtext="total" delta={pk ? `▲ +${pk.reportsToday} today` : ''} icon={<Flag className="w-4 h-4" />} iconTone="amber" />
      </div>

      <FilterAccordion>
        <select value={privacy} onChange={(e) => setPrivacy(e.target.value)} className="px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-xs">
          <option value="">All Privacy</option>
          <option value="Public">Public</option>
          <option value="Followers">Followers</option>
          <option value="Subscribers">Subscribers</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-xs">
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="hidden">Hidden</option>
        </select>
      </FilterAccordion>

      <div className="rounded-2xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] overflow-hidden">
        <div className="p-4 border-b border-[#E5E7EB] dark:border-[#243047] flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#94A3B8] absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, username, postId, caption"
              className="w-full ps-9 pe-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-xs outline-none focus:border-[#5B6BFF]"
            />
          </div>
          <DateRangeButton />
          <button type="button" onClick={() => void loadPosts()} className="p-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] text-[#64748B] hover:text-[#5B6BFF]">
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {loading ? <TableSkeleton rows={5} /> : !data?.data.length ? <EmptyState /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] dark:border-[#243047] bg-[#F8FAFC] dark:bg-[#0B0F19] text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  <th className="py-3 px-4 text-start">Post ID</th>
                  <th className="py-3 px-4 text-start">User</th>
                  <th className="py-3 px-4 text-start">Image</th>
                  <th className="py-3 px-4 text-start">Caption</th>
                  <th className="py-3 px-4 text-start">Interactions</th>
                  <th className="py-3 px-4 text-start">Privacy</th>
                  <th className="py-3 px-4 text-start">Status</th>
                  <th className="py-3 px-4 text-end">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#243047] text-xs">
                {data.data.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#1C2538]/50">
                    <td className="py-3 px-4"><CopyIdButton value={p.postId} /></td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5 min-w-[160px]">
                        <img src={p.userAvatar} alt={p.userName} referrerPolicy="no-referrer" className="w-8 h-8 rounded-full object-cover" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                            <span className="truncate">{p.userName}</span>
                            {p.userVerified && <BadgeCheck className="w-3.5 h-3.5 text-[#5B6BFF] shrink-0" />}
                          </div>
                          <span className="text-[11px] text-[#64748B]">@{p.username}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <button type="button" onClick={() => setPreview(p)} className="block rounded-lg overflow-hidden w-14 h-10 ring-1 ring-black/10 hover:opacity-90">
                        <img src={p.imageUrl} alt={p.caption} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      </button>
                    </td>
                    <td className="py-3 px-4 max-w-[260px]">
                      <p className="truncate text-[#334155] dark:text-[#CBD5E1]">{p.caption}</p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap tabular-nums text-[#475569] dark:text-[#CBD5E1]">
                      {formatNum(p.likes, locale)} ♥ · {formatNum(p.comments, locale)} 💬 · <span className={p.reports > 0 ? 'text-[#EF4444] font-semibold' : ''}>{p.reports} ⚑</span>
                    </td>
                    <td className="py-3 px-4">
                      <StatusText tone={p.privacy === 'Public' ? 'info' : p.privacy === 'Subscribers' ? 'warning' : 'neutral'} label={p.privacy} />
                    </td>
                    <td className="py-3 px-4">
                      <StatusText tone={p.status === 'active' ? 'success' : 'danger'} label={p.status === 'active' ? 'Active' : 'Hidden'} />
                    </td>
                    <td className="py-3 px-4">
                      {canModerate ? (
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => void toggleHide(p)} title={p.status === 'active' ? 'Hide post' : 'Restore post'} className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F59E0B]/10 hover:text-[#F59E0B]">
                            <EyeOff className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => setDeleteTarget(p)} title="Delete post" className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#EF4444]/10 hover:text-[#EF4444]">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="text-end text-[11px] text-[#94A3B8]">Read-only</div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={Boolean(preview)} onClose={() => setPreview(null)} title={preview ? `Post ${preview.postId}` : 'Preview'} maxWidth="max-w-xl">
        {preview && (
          <div className="space-y-3">
            <img src={preview.imageUrl} alt={preview.caption} referrerPolicy="no-referrer" className="w-full max-h-[420px] object-cover rounded-xl" />
            <p className="text-sm text-[#0F172A] dark:text-[#F8FAFC]">{preview.caption}</p>
            <p className="text-xs text-[#64748B]">By @{preview.username} · {preview.privacy} · {new Date(preview.createdAt).toLocaleString()}</p>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Post"
        message={`Permanently delete ${deleteTarget?.postId}? This action is recorded in the Audit Log.`}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export const ShortsReelsPage: React.FC = () => {
  const { role, locale, t, pushToast } = useAdmin();
  const canModerate = role === 'super_admin' || role === 'moderator';
  const [data, setData] = useState<CursorEnvelope<ShortItem, Record<string, number>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [preview, setPreview] = useState<ShortItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ShortItem | null>(null);

  const loadShorts = useCallback(async () => {
    setLoading(true);
    try {
      const q = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : '';
      const res = await adminApi<CursorEnvelope<ShortItem, Record<string, number>>>(`/content/shorts${q}`);
      setData(res);
    } catch (err) {
      pushToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, pushToast]);

  useEffect(() => {
    const id = window.setTimeout(() => void loadShorts(), 180);
    return () => window.clearTimeout(id);
  }, [loadShorts]);

  const toggleHide = async (item: ShortItem) => {
    try {
      const next = item.status === 'active' ? 'hidden' : 'active';
      await adminApi(`/content/shorts/${item.id}`, { method: 'PATCH', body: { status: next } });
      pushToast(`Short ${item.shortId} marked ${next}.`, 'success');
      void loadShorts();
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi(`/content/shorts/${deleteTarget.id}`, {
        method: 'DELETE',
        body: { reason: 'Removed from Shorts moderation queue' },
      });
      pushToast(`Short ${deleteTarget.shortId} soft-deleted.`, 'success');
      setDeleteTarget(null);
      void loadShorts();
    } catch (err) {
      pushToast((err as Error).message, 'error');
    }
  };

  const sk = data?.meta.kpis;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">{t('nav_shorts')}</h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">Vertical short-video review queue with audio attribution and engagement stats</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="POSTS" value={sk ? formatNum(sk.posts, locale) : '—'} subtext="total" delta={sk ? `▲ +${sk.postsToday} today` : ''} icon={<Clapperboard className="w-4 h-4" />} iconTone="violet" />
        <KpiCard label="LIKES" value={sk ? formatNum(sk.likes, locale) : '—'} subtext="total" delta={sk ? `▲ +${formatNum(sk.likesToday, locale)} today` : ''} icon={<Heart className="w-4 h-4" />} iconTone="rose" />
        <KpiCard label="COMMENTS" value={sk ? formatNum(sk.comments, locale) : '—'} subtext="total" delta={sk ? `▲ +${sk.commentsToday} today` : ''} icon={<MessageSquare className="w-4 h-4" />} iconTone="cyan" />
        <KpiCard label="REPORTS" value={sk ? formatNum(sk.reports, locale) : '—'} subtext="total" delta={sk ? `▲ +${sk.reportsToday} today` : ''} icon={<Flag className="w-4 h-4" />} iconTone="amber" />
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] overflow-hidden">
        <div className="p-4 border-b border-[#E5E7EB] dark:border-[#243047] flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#94A3B8] absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search short ID, creator, song, caption"
              className="w-full ps-9 pe-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-[#F4F6FB] dark:bg-[#0B0F19] text-xs outline-none focus:border-[#5B6BFF]"
            />
          </div>
          <DateRangeButton />
        </div>

        {loading ? <TableSkeleton rows={5} /> : !data?.data.length ? <EmptyState /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] dark:border-[#243047] bg-[#F8FAFC] dark:bg-[#0B0F19] text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  <th className="py-3 px-4 text-start">Short ID</th>
                  <th className="py-3 px-4 text-start">User</th>
                  <th className="py-3 px-4 text-start">Preview</th>
                  <th className="py-3 px-4 text-start">Caption & Song</th>
                  <th className="py-3 px-4 text-end">Duration</th>
                  <th className="py-3 px-4 text-start">Interactions</th>
                  <th className="py-3 px-4 text-start">Status</th>
                  <th className="py-3 px-4 text-end">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#243047] text-xs">
                {data.data.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#1C2538]/50">
                    <td className="py-3 px-4"><CopyIdButton value={s.shortId} /></td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <img src={s.userAvatar} alt={s.userName} referrerPolicy="no-referrer" className="w-8 h-8 rounded-full object-cover" />
                        <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap">{s.userName}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => setPreview(s)}
                        className="relative w-12 h-16 rounded-lg overflow-hidden group ring-1 ring-black/10"
                      >
                        <img src={s.thumbnailUrl} alt={s.caption} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                        <span className="absolute inset-0 bg-black/35 flex items-center justify-center text-white">
                          <Play className="w-4 h-4 fill-white" />
                        </span>
                      </button>
                    </td>
                    <td className="py-3 px-4 max-w-[260px]">
                      <p className="truncate font-medium text-[#0F172A] dark:text-[#F8FAFC]">{s.caption}</p>
                      <p className="text-[11px] text-[#64748B] flex items-center gap-1 mt-0.5 truncate">
                        <Music2 className="w-3 h-3 shrink-0" />
                        {s.songTitle}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-end tabular-nums text-[#475569] dark:text-[#CBD5E1]">{formatDuration(s.durationSec)}</td>
                    <td className="py-3 px-4 whitespace-nowrap tabular-nums text-[#475569] dark:text-[#CBD5E1]">
                      {formatNum(s.views, locale)} views · {formatNum(s.likes, locale)} ♥
                    </td>
                    <td className="py-3 px-4">
                      <StatusText tone={s.status === 'active' ? 'success' : 'danger'} label={s.status === 'active' ? 'Active' : 'Hidden'} />
                    </td>
                    <td className="py-3 px-4">
                      {canModerate ? (
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => void toggleHide(s)} className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F59E0B]/10 hover:text-[#F59E0B]">
                            <EyeOff className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => setDeleteTarget(s)} className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#EF4444]/10 hover:text-[#EF4444]">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="text-end text-[11px] text-[#94A3B8]">Read-only</div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={Boolean(preview)} onClose={() => setPreview(null)} title={preview ? `Reel ${preview.shortId}` : 'Preview'} maxWidth="max-w-sm">
        {preview && (
          <div className="space-y-3">
            <div className="relative rounded-xl overflow-hidden aspect-[9/14] bg-black">
              <img src={preview.thumbnailUrl} alt={preview.caption} referrerPolicy="no-referrer" className="w-full h-full object-cover opacity-90" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 flex flex-col justify-end p-4 text-white">
                <p className="text-sm font-semibold">{preview.caption}</p>
                <p className="text-xs text-white/80 mt-1">{preview.songTitle} · {formatDuration(preview.durationSec)}</p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Short"
        message={`Delete ${deleteTarget?.shortId}? This action is permanently logged.`}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
