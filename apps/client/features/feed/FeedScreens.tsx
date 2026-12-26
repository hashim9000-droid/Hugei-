import React, { useState } from 'react';
import {
  Search,
  Bell,
  MessageSquare,
  Plus,
  MoreVertical,
  Heart,
  MessageCircle,
  Bookmark,
  Send,
  UserMinus,
  Info,
  AlertCircle,
  Ban,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useApp } from '../../core/store/AppContext';
import { Avatar, VerifiedBadge } from '../../components/Avatar';
import { BottomSheet } from '../../components/BottomSheet';
import { AdSlot } from '../../core/ads/ads';
import { formatCompactNumber } from '../../core/i18n/i18n';
import { safeMediaUrl } from '../../core/resilience/ErrorBoundary';
import type { FeedPost } from '../../core/data/types';

const PostCard: React.FC<{ post: FeedPost }> = ({ post }) => {
  const { togglePostLike, togglePostSave, toggleFollowUser, openSheet, navigate, locale, t } = useApp();
  const [mediaIdx, setMediaIdx] = useState(0);
  const [expanded, setExpanded] = useState(false);

  const currentMedia = post.media[mediaIdx] || post.media[0];
  const validImg = safeMediaUrl(currentMedia?.url);
  const shouldTruncate = post.caption.length > 96 && !expanded;

  return (
    <article
      data-testid={`feed-post-${post.id}`}
      className="bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] rounded-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3">
        <button
          type="button"
          onClick={() => navigate('other_profile', { profileId: post.authorId })}
          className="flex items-center gap-3 min-w-0 text-start"
        >
          <Avatar name={post.authorName} src={post.authorAvatar} gradient={post.authorGradient} size="sm" />
          <div className="flex items-center gap-1 min-w-0">
            <span className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
              {post.authorName}
            </span>
            {post.isVerified && <VerifiedBadge className="w-3.5 h-3.5" />}
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => toggleFollowUser(post.authorId)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
              post.isFollowing
                ? 'bg-[#F7F8FA] dark:bg-slate-800 border border-[#E5E7EB] dark:border-[#243047] text-[#0F172A] dark:text-[#F8FAFC]'
                : 'bg-[#0B63F6] text-white hover:bg-[#0952CC]'
            }`}
          >
            {post.isFollowing ? t('btn_unfollow') : t('btn_follow')}
          </button>
          <button
            type="button"
            aria-label="Post options"
            onClick={() => openSheet('post_options', { postId: post.id, profileId: post.authorId })}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Caption */}
      <div className="px-4 pb-2.5 space-y-1">
        <p className="text-[13.5px] leading-relaxed text-[#0F172A] dark:text-[#F8FAFC]">
          {shouldTruncate ? `${post.caption.slice(0, 96)}... ` : `${post.caption} `}
          {post.caption.length > 96 && (
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              className="font-semibold text-[#64748B] dark:text-[#94A3B8] hover:text-[#0B63F6]"
            >
              {expanded ? t('show_less') : t('read_more')}
            </button>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-x-2 text-xs">
          {post.hashtags.map((tag) => (
            <span key={tag} className="font-semibold text-[#0B63F6]">
              {tag}
            </span>
          ))}
          <span className="text-[#64748B] dark:text-[#94A3B8]">{post.timeAgo}</span>
        </div>
      </div>

      {/* Media Carousel */}
      <div className={`relative w-full aspect-[4/3] bg-gradient-to-br ${currentMedia?.gradient || 'from-[#0B63F6] to-[#0F172A]'}`}>
        {validImg ? (
          <img
            src={validImg}
            alt={currentMedia.label}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-white/90 font-bold text-lg">
            {currentMedia?.label}
          </div>
        )}

        {post.media.length > 1 && (
          <>
            <span className="absolute top-3 end-3 px-2.5 py-0.5 rounded-full bg-black/55 backdrop-blur text-white text-xs font-semibold tabular-nums">
              {mediaIdx + 1}/{post.media.length}
            </span>
            {mediaIdx > 0 && (
              <button
                type="button"
                aria-label="Previous image"
                onClick={() => setMediaIdx((i) => Math.max(0, i - 1))}
                className="absolute start-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 text-white flex items-center justify-center hover:bg-black/65"
              >
                <ChevronLeft className="w-4 h-4 rtl-mirror" />
              </button>
            )}
            {mediaIdx < post.media.length - 1 && (
              <button
                type="button"
                aria-label="Next image"
                onClick={() => setMediaIdx((i) => Math.min(post.media.length - 1, i + 1))}
                className="absolute end-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 text-white flex items-center justify-center hover:bg-black/65"
              >
                <ChevronRight className="w-4 h-4 rtl-mirror" />
              </button>
            )}
          </>
        )}
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => togglePostLike(post.id)}
            className="flex items-center gap-1.5 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums"
          >
            <Heart
              className={`w-5 h-5 transition-transform active:scale-125 ${
                post.isLiked ? 'text-[#EF1F2D] fill-[#EF1F2D]' : 'text-[#0F172A] dark:text-[#F8FAFC]'
              }`}
            />
            <span>{formatCompactNumber(post.likesCount, locale)} {t('likes_label')}</span>
          </button>

          <button
            type="button"
            onClick={() => openSheet('comments', { postId: post.id })}
            className="flex items-center gap-1.5 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums"
          >
            <MessageCircle className="w-5 h-5" />
            <span>{post.commentsCount}</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Share post"
            onClick={() => openSheet('share', { postId: post.id })}
            className="text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#0B63F6] transition-colors"
          >
            <Send className="w-[18px] h-[18px]" />
          </button>
          <button
            type="button"
            aria-label="Save post"
            onClick={() => togglePostSave(post.id)}
            className="transition-colors"
          >
            <Bookmark
              className={`w-5 h-5 ${
                post.isSaved ? 'text-[#0B63F6] fill-[#0B63F6]' : 'text-[#0F172A] dark:text-[#F8FAFC]'
              }`}
            />
          </button>
        </div>
      </div>
    </article>
  );
};

// 5. Home Feed Screen
export const HomeFeedScreen: React.FC = () => {
  const {
    currentUser,
    stories,
    posts,
    unreadNotificationsCount,
    remoteConfig,
    navigate,
    openSheet,
    t,
  } = useApp();
  const [feedTab, setFeedTab] = useState<'for_you' | 'following'>('for_you');

  const visiblePosts =
    feedTab === 'for_you' ? posts : posts.filter((p) => p.isFollowing || p.feedTab === 'following');

  const feedItems: Array<{ type: 'post'; post: FeedPost } | { type: 'ad'; slotIndex: number }> = [];
  visiblePosts.forEach((post, idx) => {
    feedItems.push({ type: 'post', post });
    const interval = Math.max(2, remoteConfig.feed_ad_interval || 4);
    if (remoteConfig.ads_enabled && (idx + 1) % interval === 0) {
      feedItems.push({ type: 'ad', slotIndex: Math.floor((idx + 1) / interval) - 1 });
    }
  });

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0F19] pb-24 lg:pb-10">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0B0F19]/95 backdrop-blur-md border-b border-[#E5E7EB]/70 dark:border-[#243047]">
        <div className="max-w-xl mx-auto flex items-center justify-between px-4 h-14">
          <button
            type="button"
            onClick={() => navigate('own_profile')}
            className="flex items-center gap-2.5 min-w-0 text-start"
          >
            <Avatar name={currentUser.name} src={currentUser.avatarUrl} gradient={currentUser.accentGradient} size="sm" />
            <div className="min-w-0 leading-tight">
              <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                {currentUser.name}
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                @{currentUser.username}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label={t('nav_search')}
              onClick={() => navigate('search')}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label={t('nav_notifications')}
              onClick={() => navigate('notifications')}
              className="relative w-9 h-9 rounded-full flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Bell className="w-5 h-5" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute top-1 end-1 min-w-[16px] h-4 px-1 rounded-full bg-[#EF1F2D] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>
            <button
              type="button"
              aria-label={t('nav_chats')}
              onClick={() => navigate('chats')}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <MessageSquare className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* For you | Following tabs */}
        <div className="max-w-xl mx-auto grid grid-cols-2 border-t border-[#E5E7EB]/60 dark:border-[#243047]">
          {(['for_you', 'following'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFeedTab(tab)}
              className={`py-2.5 text-sm font-semibold transition-colors border-b-2 ${
                feedTab === tab
                  ? 'border-[#0F172A] dark:border-white text-[#0F172A] dark:text-white'
                  : 'border-transparent text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              {tab === 'for_you' ? t('tab_for_you') : t('tab_following')}
            </button>
          ))}
        </div>
      </header>

      <div className="max-w-xl mx-auto px-3 pt-3 space-y-4">
        {/* Horizontal Stories Strip */}
        <div className="flex items-start gap-3 overflow-x-auto no-scrollbar pb-1">
          {stories.map((story) => (
            <button
              key={story.id}
              type="button"
              onClick={() =>
                story.isOwn
                  ? openSheet('compose_content', { composeKind: 'story' })
                  : navigate('other_profile', { profileId: story.userId })
              }
              className="flex flex-col items-center gap-1.5 shrink-0 w-[68px]"
            >
              <div className="relative">
                <Avatar
                  name={story.name}
                  src={story.avatarUrl}
                  gradient={story.accentGradient}
                  size="lg"
                  ring={!story.isOwn}
                />
                {story.isOwn && (
                  <span className="absolute bottom-0 end-0 w-5 h-5 rounded-full bg-[#0B63F6] text-white border-2 border-white dark:border-[#0B0F19] flex items-center justify-center">
                    <Plus className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
                {story.isLive && (
                  <span className="absolute -bottom-1 start-1/2 -translate-x-1/2 px-1.5 rounded bg-[#EF1F2D] text-white text-[9px] font-bold">
                    LIVE
                  </span>
                )}
              </div>
              <span className="text-[11px] font-medium text-[#0F172A] dark:text-[#F8FAFC] truncate w-full text-center">
                {story.isOwn ? t('your_story') : story.name.split(' ')[0]}
              </span>
            </button>
          ))}
        </div>

        {/* Feed Stream with AdMob Native Ad after every 4th post */}
        <div className="space-y-4">
          {feedItems.map((item) =>
            item.type === 'post' ? (
              <PostCard key={item.post.id} post={item.post} />
            ) : (
              <AdSlot key={`ad_feed_${item.slotIndex}`} placement="feed_native" slotIndex={item.slotIndex} />
            )
          )}
        </div>
      </div>
    </div>
  );
};

// 6. Post Options Bottom Sheet
export const PostOptionsSheet: React.FC = () => {
  const { activeSheet, closeSheet, sheetPostId, selectedProfileId, posts, toggleFollowUser, reportContent, blockUser, openSheet, t } = useApp();
  const post = posts.find((p) => p.id === sheetPostId);

  return (
    <BottomSheet open={activeSheet === 'post_options'} onClose={closeSheet} title={post?.authorName || 'Post'}>
      <div className="p-4 space-y-2.5">
        <button
          type="button"
          onClick={() => {
            if (post) toggleFollowUser(post.authorId);
            closeSheet();
          }}
          className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-[#F7F8FA] dark:bg-slate-800/80 text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-slate-700"
        >
          <UserMinus className="w-5 h-5 text-[#64748B]" />
          {t('btn_unfollow')}
        </button>
        <button
          type="button"
          onClick={() => openSheet('about_account', { profileId: post?.authorId || selectedProfileId })}
          className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-[#F7F8FA] dark:bg-slate-800/80 text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-slate-700"
        >
          <Info className="w-5 h-5 text-[#64748B]" />
          {t('about_account')}
        </button>
        <button
          type="button"
          onClick={() => void reportContent('post', sheetPostId || 'unknown')}
          className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-[#F7F8FA] dark:bg-slate-800/80 text-sm font-medium text-[#EF1F2D] hover:bg-red-50 dark:hover:bg-red-950/30"
        >
          <AlertCircle className="w-5 h-5" />
          {t('report_post')}
        </button>
        <button
          type="button"
          onClick={() => blockUser(post?.authorId || selectedProfileId)}
          className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-[#F7F8FA] dark:bg-slate-800/80 text-sm font-medium text-[#EF1F2D] hover:bg-red-50 dark:hover:bg-red-950/30"
        >
          <Ban className="w-5 h-5" />
          {t('block_account')}
        </button>
      </div>
    </BottomSheet>
  );
};

// 7. Comments Bottom Sheet
export const CommentsSheet: React.FC = () => {
  const { activeSheet, closeSheet, sheetPostId, commentsByPost, addComment, toggleCommentLike, t } = useApp();
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<{ id: string; name: string } | null>(null);
  const [openReplies, setOpenReplies] = useState<Record<string, boolean>>({});

  const postId = sheetPostId || 'post_1';
  const comments = commentsByPost[postId] || commentsByPost.post_1 || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    addComment(postId, text, replyTo?.id);
    setText('');
    if (replyTo) setOpenReplies((prev) => ({ ...prev, [replyTo.id]: true }));
    setReplyTo(null);
  };

  return (
    <BottomSheet
      open={activeSheet === 'comments'}
      onClose={closeSheet}
      title={t('comments_title')}
      showBlueClose
      maxHeightClass="max-h-[82vh]"
    >
      <div className="flex flex-col h-full min-h-[420px]">
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {comments.map((comment) => (
            <div key={comment.id} className="space-y-3">
              <div className="flex items-start gap-3">
                <Avatar name={comment.authorName} src={comment.authorAvatar} gradient={comment.authorGradient} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {comment.authorName}
                    </span>
                    {comment.isVerified && <VerifiedBadge className="w-3.5 h-3.5" />}
                  </div>
                  <p className="text-sm text-[#0F172A] dark:text-slate-200 mt-0.5 leading-snug">
                    {comment.text}
                  </p>
                  <div className="flex items-center gap-4 mt-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <button
                      type="button"
                      onClick={() => setReplyTo({ id: comment.id, name: comment.authorName })}
                      className="font-semibold hover:text-[#0B63F6]"
                    >
                      {t('reply')}
                    </button>
                    {comment.replies && comment.replies.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setOpenReplies((p) => ({ ...p, [comment.id]: !p[comment.id] }))}
                        className="font-semibold hover:text-[#0B63F6]"
                      >
                        {t('view_replies')} ({comment.replies.length})
                      </button>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleCommentLike(postId, comment.id)}
                  className="flex flex-col items-center gap-0.5 text-xs text-[#64748B] shrink-0"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      comment.isLiked ? 'text-[#EF1F2D] fill-[#EF1F2D]' : ''
                    }`}
                  />
                  <span className="tabular-nums">{comment.likesCount}</span>
                </button>
              </div>

              {openReplies[comment.id] && comment.replies && (
                <div className="ps-11 space-y-3">
                  {comment.replies.map((rep) => (
                    <div key={rep.id} className="flex items-start gap-2.5">
                      <Avatar name={rep.authorName} src={rep.authorAvatar} gradient={rep.authorGradient} size="xs" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                            {rep.authorName}
                          </span>
                          {rep.isVerified && <VerifiedBadge className="w-3 h-3" />}
                        </div>
                        <p className="text-xs text-[#0F172A] dark:text-slate-200 mt-0.5">{rep.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Sticky Composer */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-[#E5E7EB] dark:border-[#243047] px-4 py-3 bg-white dark:bg-[#131A2A]"
        >
          {replyTo && (
            <div className="flex items-center justify-between text-xs text-[#0B63F6] mb-1.5 px-1">
              <span>Replying to {replyTo.name}</span>
              <button type="button" onClick={() => setReplyTo(null)} className="font-semibold">
                Cancel
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t('say_something')}
              className="flex-1 h-10 px-4 rounded-full bg-[#F7F8FA] dark:bg-slate-800 text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:ring-2 focus:ring-[#0B63F6]"
            />
            <button
              type="submit"
              aria-label={t('btn_send')}
              className="w-10 h-10 rounded-full bg-[#0B63F6] text-white flex items-center justify-center hover:bg-[#0952CC] transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </BottomSheet>
  );
};

// 8. Share To Bottom Sheet
export const ShareToSheet: React.FC = () => {
  const { activeSheet, closeSheet, users, showToast, t } = useApp();
  const [query, setQuery] = useState('');
  const [sentIds, setSentIds] = useState<Set<string>>(new Set());

  const filtered = users.filter(
    (u) =>
      u.name.toLowerCase().includes(query.toLowerCase()) ||
      u.username.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <BottomSheet open={activeSheet === 'share'} onClose={closeSheet} title={t('share_to')}>
      <div className="p-4 space-y-4">
        <div className="flex items-center gap-2.5 h-11 px-4 rounded-full bg-[#F7F8FA] dark:bg-slate-800">
          <Search className="w-4 h-4 text-[#64748B]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search_contacts')}
            className="flex-1 bg-transparent text-sm outline-none text-[#0F172A] dark:text-[#F8FAFC]"
          />
        </div>

        <div className="space-y-3">
          {filtered.map((user) => {
            const isSent = sentIds.has(user.id);
            return (
              <div key={user.id} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={user.name} src={user.avatarUrl} gradient={user.accentGradient} size="md" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                      {user.name}
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                      @{user.username}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSentIds((prev) => new Set(prev).add(user.id));
                    showToast(`Shared with ${user.name}`);
                  }}
                  className={`px-5 py-2 rounded-full text-xs font-semibold transition-colors shrink-0 ${
                    isSent
                      ? 'bg-[#F7F8FA] dark:bg-slate-800 text-[#64748B]'
                      : 'bg-[#0B63F6] text-white hover:bg-[#0952CC]'
                  }`}
                >
                  {isSent ? t('btn_sent') : t('btn_send')}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </BottomSheet>
  );
};
