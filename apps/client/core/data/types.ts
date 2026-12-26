export type TabId = 'feed' | 'shorts' | 'live' | 'discover';

export type ScreenId =
  | 'splash'
  | 'onboarding'
  | 'login'
  | 'signup'
  | 'main'
  | 'search'
  | 'notifications'
  | 'chats'
  | 'chat_detail'
  | 'meet'
  | 'collaborators'
  | 'likes'
  | 'discover_prefs'
  | 'discover_profile'
  | 'match'
  | 'other_profile'
  | 'own_profile'
  | 'edit_profile'
  | 'settings'
  | 'subscreen';

export type SubscreenId =
  | 'subscription'
  | 'wallet'
  | 'premium'
  | 'privacy'
  | 'close_friends'
  | 'feedback'
  | 'analytics'
  | 'admin'
  | 'language'
  | 'notification_settings';

export type SheetId =
  | null
  | 'post_options'
  | 'comments'
  | 'share'
  | 'chat_plus'
  | 'create'
  | 'compose_content'
  | 'short_options'
  | 'leave_stream'
  | 'send_gift'
  | 'profile_options'
  | 'logout'
  | 'delete_account'
  | 'join_room'
  | 'about_account';

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  avatarUrl?: string;
  coverUrl?: string;
  accentGradient: string;
  bio: string;
  isVerified: boolean;
  followersCount: number;
  followingCount: number;
  gender: 'male' | 'female';
  isOnline?: boolean;
  isFollowing?: boolean;
  isSubscribed?: boolean;
  role?: 'user' | 'moderator' | 'admin';
}

export interface StoryItem {
  id: string;
  userId: string;
  name: string;
  avatarUrl?: string;
  accentGradient: string;
  isOwn?: boolean;
  isLive?: boolean;
  seen?: boolean;
}

export interface FeedPost {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorAvatar?: string;
  authorGradient: string;
  isVerified: boolean;
  caption: string;
  hashtags: string[];
  media: Array<{ url?: string; gradient: string; label: string }>;
  timeAgo: string;
  likesCount: number;
  commentsCount: number;
  isLiked: boolean;
  isSaved: boolean;
  isFollowing: boolean;
  feedTab: 'for_you' | 'following';
  visibility: 'public' | 'subscribers';
}

export interface CommentItem {
  id: string;
  postId: string;
  authorName: string;
  authorAvatar?: string;
  authorGradient: string;
  isVerified: boolean;
  text: string;
  likesCount: number;
  isLiked: boolean;
  timeAgo: string;
  replies?: CommentItem[];
}

export interface ShortItem {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorAvatar?: string;
  authorGradient: string;
  isVerified: boolean;
  isFollowing: boolean;
  caption: string;
  hashtags: string[];
  mediaUrl?: string;
  gradient: string;
  viewsCount: number;
  likesCount: number;
  commentsCount: number;
  isLiked: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  senderGradient: string;
  text?: string;
  type: 'text' | 'audio' | 'image';
  audioDurationSec?: number;
  timestamp: string;
  isOutgoing: boolean;
  status: 'sent' | 'delivered' | 'read';
}

export interface Conversation {
  id: string;
  isGroup: boolean;
  name: string;
  avatarUrl?: string;
  accentGradient: string;
  isVerified?: boolean;
  isOnline?: boolean;
  lastMessage: string;
  timeAgo: string;
  unreadCount: number;
  messages: ChatMessage[];
}

export interface MeetRoom {
  id: string;
  code: string;
  title: string;
  participants: number;
  status: 'live' | 'ended';
}

export interface NotificationItem {
  id: string;
  actorName: string;
  actorAvatar?: string;
  actorGradient: string;
  category:
    | 'likes'
    | 'comment'
    | 'follower'
    | 'subscribe'
    | 'report'
    | 'admin'
    | 'mention'
    | 'withdrawal'
    | 'verification'
    | 'deposit'
    | 'calls';
  title: string;
  subtitle: string;
  timeAgo: string;
  showFollowButton?: boolean;
  isFollowing?: boolean;
  isRead: boolean;
}

export interface SearchRecentItem {
  id: string;
  kind: 'hashtag' | 'user' | 'location';
  title: string;
  subtitle: string;
  avatarUrl?: string;
  accentGradient?: string;
}

export interface DiscoverCard {
  id: string;
  name: string;
  age: number;
  isVerified: boolean;
  matchPercent: number;
  photoUrl?: string;
  gradient: string;
  bio: string;
  distanceKm: number;
  interests: string[];
}

export interface GiftItem {
  id: string;
  name: string;
  cost: number;
  emoji: string;
  color: string;
}

export interface LiveComment {
  id: string;
  user: string;
  text: string;
  kind: 'comment' | 'follow' | 'join' | 'gift';
}

export interface RemoteConfig {
  ads_enabled: boolean;
  feed_ad_interval: number;
  shorts_ad_interval: number;
  ad_preload_ahead: number;
  ad_timeout_ms: number;
}
