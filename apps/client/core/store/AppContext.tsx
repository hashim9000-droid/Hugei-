import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  CURRENT_USER_DEFAULT,
  USERS_SEED,
  STORIES_SEED,
  FEED_POSTS_SEED,
  COMMENTS_SEED,
  SHORTS_SEED,
  CONVERSATIONS_SEED,
  MEET_ROOMS_SEED,
  NOTIFICATIONS_SEED,
  RECENT_SEARCH_SEED,
  DISCOVER_DECK_SEED,
  INITIAL_LIVE_COMMENTS,
  GIFTS_SEED,
} from '../data/seed';
import type {
  TabId,
  ScreenId,
  SubscreenId,
  SheetId,
  UserProfile,
  StoryItem,
  FeedPost,
  CommentItem,
  ShortItem,
  Conversation,
  MeetRoom,
  NotificationItem,
  SearchRecentItem,
  DiscoverCard,
  LiveComment,
  RemoteConfig,
} from '../data/types';
import { applyThemeMode, getSavedThemeMode, resolveIsDark, type ThemeMode } from '../theme/theme';
import { applyLocale, detectInitialLocale, translate, RTL_LOCALES, type LocaleCode } from '../i18n/i18n';
import { apiRequest, createIdempotencyKey, setClientAuthToken } from '../api/client';
import { realtimeClient } from '../api/realtime';
import { testFirestoreConnection, signInWithGoogleFirebase, signOutFirebase } from '../api/firebase';
import { triggerHaptic } from '../resilience/ErrorBoundary';
import { clientEnv } from '../config/env';

interface DiscoverPrefs {
  ageMin: number;
  ageMax: number;
  distanceKm: number;
  verifiedOnly: boolean;
  interests: string[];
  gender: string;
  languages: string[];
  education: string;
  familyPlans: string;
}

interface AppContextValue {
  // Navigation
  screen: ScreenId;
  activeTab: TabId;
  activeSubscreen: SubscreenId;
  activeSheet: SheetId;
  navigate: (screen: ScreenId, opts?: { subscreen?: SubscreenId; tab?: TabId; profileId?: string; conversationId?: string }) => void;
  goBack: () => void;
  setActiveTab: (tab: TabId) => void;
  openSheet: (sheet: SheetId, context?: { postId?: string; shortId?: string; profileId?: string; composeKind?: 'story' | 'post' | 'short' | 'live' }) => void;
  closeSheet: () => void;
  sheetPostId: string | null;
  sheetShortId: string | null;
  composeKind: 'story' | 'post' | 'short' | 'live';

  // Theme & i18n
  themeMode: ThemeMode;
  isDark: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  locale: LocaleCode;
  isRtl: boolean;
  setLocale: (code: LocaleCode) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;

  // Auth & User
  isSignedIn: boolean;
  isGuest: boolean;
  currentUser: UserProfile;
  signInDemo: (provider: 'google' | 'facebook' | 'email' | 'guest') => Promise<void>;
  logOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  updateCurrentUser: (patch: Partial<UserProfile>) => void;

  // Data
  users: UserProfile[];
  selectedProfileId: string;
  stories: StoryItem[];
  posts: FeedPost[];
  commentsByPost: Record<string, CommentItem[]>;
  shorts: ShortItem[];
  conversations: Conversation[];
  activeConversationId: string;
  setActiveConversationId: (id: string) => void;
  meetRooms: MeetRoom[];
  activeMeetRoom: MeetRoom | null;
  setActiveMeetRoom: (room: MeetRoom | null) => void;
  notifications: NotificationItem[];
  unreadNotificationsCount: number;
  recentSearches: SearchRecentItem[];
  discoverDeck: DiscoverCard[];
  discoverHistory: DiscoverCard[];
  matches: DiscoverCard[];
  likedYouIds: string[];
  youLikedIds: string[];
  superLikedIds: string[];
  discoverPrefs: DiscoverPrefs;
  setDiscoverPrefs: (prefs: DiscoverPrefs) => void;
  liveComments: LiveComment[];
  liveCoins: number;
  coinBalance: number;
  remoteConfig: RemoteConfig;
  realtimeStatus: 'connected' | 'reconnecting';

  // Actions
  togglePostLike: (postId: string) => void;
  togglePostSave: (postId: string) => void;
  toggleFollowUser: (userId: string) => void;
  toggleSubscribeUser: (userId: string) => void;
  addComment: (postId: string, text: string, replyToId?: string) => void;
  toggleCommentLike: (postId: string, commentId: string) => void;
  toggleShortLike: (shortId: string) => void;
  createContent: (kind: 'story' | 'post' | 'short', caption: string) => void;
  sendMessage: (convId: string, text: string, type?: 'text' | 'audio', audioDurationSec?: number) => void;
  sendLiveComment: (text: string) => void;
  sendGift: (giftId: string) => Promise<boolean>;
  createOrJoinMeetRoom: (action: 'create' | 'join', payload?: { title?: string; code?: string }) => Promise<MeetRoom | null>;
  removeRecentSearch: (id: string) => void;
  clearRecentSearches: () => void;
  addRecentSearch: (query: string) => void;
  toggleNotificationFollow: (notifId: string) => void;
  swipeDiscover: (direction: 'like' | 'super_like' | 'pass') => void;
  rewindDiscover: () => void;
  reportContent: (targetType: 'post' | 'short' | 'user', targetId: string, reason?: string) => Promise<void>;
  blockUser: (userId: string) => void;

  // Toast
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [history, setHistory] = useState<ScreenId[]>(() => {
    try {
      if (localStorage.getItem('hugei_signed_in') === '1') return ['main'];
      if (localStorage.getItem('hugei_onboarded') === '1') return ['login'];
    } catch {
      // ignore storage errors
    }
    return ['splash'];
  });
  const screen = history[history.length - 1];

  const [activeTab, setActiveTabState] = useState<TabId>('feed');
  const [activeSubscreen, setActiveSubscreen] = useState<SubscreenId>('wallet');
  const [activeSheet, setActiveSheet] = useState<SheetId>(null);
  const [sheetPostId, setSheetPostId] = useState<string | null>(null);
  const [sheetShortId, setSheetShortId] = useState<string | null>(null);
  const [composeKind, setComposeKind] = useState<'story' | 'post' | 'short' | 'live'>('post');

  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => getSavedThemeMode());
  const [isDark, setIsDark] = useState<boolean>(() => resolveIsDark(getSavedThemeMode()));
  const [locale, setLocaleState] = useState<LocaleCode>(() => detectInitialLocale());
  const isRtl = RTL_LOCALES.has(locale);

  const [isSignedIn, setIsSignedIn] = useState<boolean>(() => {
    try {
      return localStorage.getItem('hugei_signed_in') === '1';
    } catch {
      return false;
    }
  });
  const [isGuest, setIsGuest] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile>(CURRENT_USER_DEFAULT);
  const [users, setUsers] = useState<UserProfile[]>(USERS_SEED);
  const [selectedProfileId, setSelectedProfileId] = useState<string>('sophia_m');
  const [stories, setStories] = useState<StoryItem[]>(STORIES_SEED);
  const [posts, setPosts] = useState<FeedPost[]>(FEED_POSTS_SEED);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, CommentItem[]>>(COMMENTS_SEED);
  const [shorts, setShorts] = useState<ShortItem[]>(SHORTS_SEED);
  const [conversations, setConversations] = useState<Conversation[]>(CONVERSATIONS_SEED);
  const [activeConversationId, setActiveConversationId] = useState<string>('conv_aarav');
  const [meetRooms, setMeetRooms] = useState<MeetRoom[]>(MEET_ROOMS_SEED);
  const [activeMeetRoom, setActiveMeetRoom] = useState<MeetRoom | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>(NOTIFICATIONS_SEED);
  const [recentSearches, setRecentSearches] = useState<SearchRecentItem[]>(RECENT_SEARCH_SEED);
  const [discoverDeck, setDiscoverDeck] = useState<DiscoverCard[]>(DISCOVER_DECK_SEED);
  const [discoverHistory, setDiscoverHistory] = useState<DiscoverCard[]>([]);
  const [matches, setMatches] = useState<DiscoverCard[]>([DISCOVER_DECK_SEED[0], DISCOVER_DECK_SEED[1]]);
  const [youLikedIds, setYouLikedIds] = useState<string[]>(['sophia_m', 'elena_style', 'aarav_s']);
  const [likedYouIds] = useState<string[]>(['aarav_s', 'elena_style', 'sophia_m']);
  const [superLikedIds, setSuperLikedIds] = useState<string[]>(['sophia_m']);
  const [discoverPrefs, setDiscoverPrefs] = useState<DiscoverPrefs>({
    ageMin: 18,
    ageMax: 35,
    distanceKm: 50,
    verifiedOnly: false,
    interests: ['Photography', 'Travel'],
    gender: 'Male, Female',
    languages: ['English'],
    education: 'Select',
    familyPlans: 'Select',
  });
  const [liveComments, setLiveComments] = useState<LiveComment[]>(INITIAL_LIVE_COMMENTS);
  const [liveCoins, setLiveCoins] = useState<number>(2840);
  const [coinBalance, setCoinBalance] = useState<number>(1200);
  const [remoteConfig, setRemoteConfig] = useState<RemoteConfig>({
    ads_enabled: true,
    feed_ad_interval: clientEnv.defaults.feedAdInterval,
    shorts_ad_interval: clientEnv.defaults.shortsAdInterval,
    ad_preload_ahead: 2,
    ad_timeout_ms: 3000,
  });
  const [realtimeStatus, setRealtimeStatus] = useState<'connected' | 'reconnecting'>('reconnecting');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const currentUserIdRef = useRef<string>(currentUser.id);
  const activeConversationIdRef = useRef<string>(activeConversationId);

  useEffect(() => {
    currentUserIdRef.current = currentUser.id;
  }, [currentUser.id]);

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId;
  }, [activeConversationId]);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => translate(locale, key, vars),
    [locale]
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2600);
  }, []);

  // Theme sync & system preference listener
  useEffect(() => {
    setIsDark(applyThemeMode(themeMode));
    if (themeMode !== 'system') return;
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const handler = () => setIsDark(applyThemeMode('system'));
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, [themeMode]);

  // Locale & RTL/LTR sync
  useEffect(() => {
    applyLocale(locale);
  }, [locale]);

  // Splash auto-advance
  useEffect(() => {
    if (screen !== 'splash') return;
    const id = window.setTimeout(() => {
      setHistory(['onboarding']);
    }, 1150);
    return () => window.clearTimeout(id);
  }, [screen]);

  // Initial Firestore testConnection, Remote Config, and WebSocket/SSE gateway bootstrap
  useEffect(() => {
    void testFirestoreConnection();
    apiRequest<RemoteConfig>('/v1/remote-config')
      .then((cfg) => {
        if (cfg && typeof cfg.feed_ad_interval === 'number') setRemoteConfig(cfg);
      })
      .catch(() => {});

    apiRequest<{ coinBalance: number }>('/v1/wallet')
      .then((res) => {
        if (typeof res?.coinBalance === 'number') setCoinBalance(res.coinBalance);
      })
      .catch(() => {});

    const unsubStatus = realtimeClient.onStatus(setRealtimeStatus);
    const unsubEvent = realtimeClient.onEvent((evt) => {
      if (evt.type === 'live_comment') {
        const user = String(evt.payload.user || 'Viewer');
        const text = String(evt.payload.text || '');
        if (!text) return;
        setLiveComments((prev) => {
          if (prev.some((c) => c.id === evt.id)) return prev;
          return [...prev.slice(-30), { id: evt.id, user, text, kind: 'comment' }];
        });
      } else if (evt.type === 'live_gift') {
        const giftName = String(evt.payload.giftName || 'Gift');
        const cost = Number(evt.payload.cost || 0);
        setLiveCoins((c) => c + cost);
        setLiveComments((prev) => [
          ...prev.slice(-30),
          { id: evt.id, user: 'Support received', text: `Sophia received a ${giftName}!`, kind: 'gift' },
        ]);
      } else if (evt.type === 'chat_message') {
        const convId = evt.channel.replace('chat:', '');
        const senderId = String(evt.payload.senderId || '');
        if (senderId === currentUserIdRef.current) return;
        const text = String(evt.payload.text || '');
        const senderName = String(evt.payload.senderName || 'User');
        if (!text) return;
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  lastMessage: text,
                  timeAgo: 'now',
                  unreadCount: c.id === activeConversationIdRef.current ? c.unreadCount : c.unreadCount + 1,
                  messages: [
                    ...c.messages,
                    {
                      id: evt.id,
                      senderId,
                      senderName,
                      senderGradient: 'from-[#0B63F6] to-[#38BDF8]',
                      text,
                      type: 'text',
                      timestamp: 'Now',
                      isOutgoing: false,
                      status: 'delivered',
                    },
                  ],
                }
              : c
          )
        );
      } else if (evt.type === 'notification') {
        const title = String(evt.payload.title || 'Update');
        const subtitle = String(evt.payload.subtitle || '');
        if (evt.payload.terminated === true) {
          setLiveComments((prev) => [
            ...prev.slice(-30),
            { id: evt.id, user: 'Moderation', text: subtitle || title, kind: 'comment' },
          ]);
        }
        setNotifications((prev) => [
          {
            id: evt.id,
            actorName: 'hugei',
            actorGradient: 'from-[#0B63F6] to-[#38BDF8]',
            category: 'admin',
            title,
            subtitle,
            timeAgo: 'now',
            isRead: false,
          },
          ...prev,
        ]);
        showToast(title);
      }
    });

    realtimeClient.setToken('hugei-local:user_alex');
    realtimeClient.connect();
    realtimeClient.subscribe('live:main');

    return () => {
      unsubStatus();
      unsubEvent();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const navigate = useCallback(
    (
      next: ScreenId,
      opts?: { subscreen?: SubscreenId; tab?: TabId; profileId?: string; conversationId?: string }
    ) => {
      triggerHaptic('light');
      if (opts?.subscreen) setActiveSubscreen(opts.subscreen);
      if (opts?.tab) setActiveTabState(opts.tab);
      if (opts?.profileId) setSelectedProfileId(opts.profileId);
      if (opts?.conversationId) {
        setActiveConversationId(opts.conversationId);
        realtimeClient.subscribe(`chat:${opts.conversationId}`);
        setConversations((prev) =>
          prev.map((c) => (c.id === opts.conversationId ? { ...c, unreadCount: 0 } : c))
        );
      }
      setActiveSheet(null);
      setHistory((prev) => {
        if (next === 'main' || next === 'login' || next === 'onboarding') {
          return [next];
        }
        return [...prev.slice(-12), next];
      });
    },
    []
  );

  const goBack = useCallback(() => {
    setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : ['main']));
  }, []);

  const setActiveTab = useCallback((tab: TabId) => {
    triggerHaptic('light');
    setActiveTabState(tab);
    setHistory(['main']);
  }, []);

  const openSheet = useCallback(
    (sheet: SheetId, context?: { postId?: string; shortId?: string; profileId?: string; composeKind?: 'story' | 'post' | 'short' | 'live' }) => {
      triggerHaptic('light');
      if (context?.postId) setSheetPostId(context.postId);
      if (context?.shortId) setSheetShortId(context.shortId);
      if (context?.profileId) setSelectedProfileId(context.profileId);
      if (context?.composeKind) setComposeKind(context.composeKind);
      setActiveSheet(sheet);
    },
    []
  );

  const closeSheet = useCallback(() => setActiveSheet(null), []);

  const signInDemo = useCallback(
    async (provider: 'google' | 'facebook' | 'email' | 'guest') => {
      try {
        if (provider === 'google') {
          try {
            const cred = await signInWithGoogleFirebase();
            if (cred.user) {
              setCurrentUser((prev) => ({
                ...prev,
                id: cred.user.uid,
                name: cred.user.displayName || prev.name,
                username: (cred.user.email || prev.username).split('@')[0],
              }));
              const idToken = await cred.user.getIdToken();
              setClientAuthToken(idToken);
              realtimeClient.setToken(`hugei-local:${cred.user.uid}`);
            }
          } catch {
            // Popup may be blocked in sandboxed iframes; fall back smoothly to local demo session
          }
        }
        if (provider === 'guest') {
          setCurrentUser(CURRENT_USER_DEFAULT);
          setClientAuthToken('hugei-local:demo_guest');
          realtimeClient.setToken('hugei-local:demo_guest');
        } else if (provider !== 'google') {
          setCurrentUser(CURRENT_USER_DEFAULT);
          setClientAuthToken('hugei-local:user_alex');
          realtimeClient.setToken('hugei-local:user_alex');
        }
        setIsGuest(provider === 'guest');
        setIsSignedIn(true);
        try {
          localStorage.setItem('hugei_onboarded', '1');
          localStorage.setItem('hugei_signed_in', '1');
        } catch {
          // ignore
        }
        await apiRequest<{ coinBalance?: number }>('/v1/auth/session', { method: 'POST' })
          .then((res) => {
            if (typeof res?.coinBalance === 'number') setCoinBalance(res.coinBalance);
          })
          .catch(() => {});
        setActiveTabState('feed');
        setHistory(['main']);
        showToast(provider === 'guest' ? 'Signed in as Guest' : 'Welcome to hugei');
      } catch {
        showToast('Unable to complete sign in');
      }
    },
    [showToast]
  );

  const logOut = useCallback(async () => {
    await signOutFirebase();
    setIsSignedIn(false);
    setIsGuest(false);
    setCurrentUser(CURRENT_USER_DEFAULT);
    setClientAuthToken('hugei-local:demo_guest');
    realtimeClient.setToken('hugei-local:demo_guest');
    setActiveSheet(null);
    try {
      localStorage.removeItem('hugei_signed_in');
    } catch {
      // ignore
    }
    setHistory(['login']);
    showToast('Signed out');
  }, [showToast]);

  const deleteAccount = useCallback(async () => {
    await apiRequest('/v1/account?confirm=true', { method: 'DELETE', body: { confirm: true } }).catch(() => {});
    await logOut();
    showToast('Account deletion completed');
  }, [logOut, showToast]);

  const updateCurrentUser = useCallback((patch: Partial<UserProfile>) => {
    setCurrentUser((prev) => ({ ...prev, ...patch }));
    showToast('Profile updated');
  }, [showToast]);

  const togglePostLike = useCallback(
    (postId: string) => {
      triggerHaptic('light');
      const snapshot = posts.find((p) => p.id === postId);
      setPosts((prev) =>
        prev.map((p) => {
          if (p.id !== postId) return p;
          const nextLiked = !p.isLiked;
          return {
            ...p,
            isLiked: nextLiked,
            likesCount: Math.max(0, p.likesCount + (nextLiked ? 1 : -1)),
          };
        })
      );
      apiRequest<{ liked: boolean; likesCount: number }>(`/v1/posts/${postId}/like`, {
        method: 'POST',
        body: { baseCount: snapshot?.likesCount ?? 0 },
      }).catch(() => {
        // Optimistic rollback on failure
        if (snapshot) {
          setPosts((prev) => prev.map((p) => (p.id === postId ? snapshot : p)));
        }
      });
    },
    [posts]
  );

  const togglePostSave = useCallback((postId: string) => {
    triggerHaptic('light');
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, isSaved: !p.isSaved } : p)));
  }, []);

  const toggleFollowUser = useCallback(
    (userId: string) => {
      triggerHaptic('light');
      setUsers((prev) =>
        prev.map((u) => {
          if (u.id !== userId) return u;
          const next = !u.isFollowing;
          return { ...u, isFollowing: next, followersCount: u.followersCount + (next ? 1 : -1) };
        })
      );
      setPosts((prev) =>
        prev.map((p) => (p.authorId === userId ? { ...p, isFollowing: !p.isFollowing } : p))
      );
      setShorts((prev) =>
        prev.map((s) => (s.authorId === userId ? { ...s, isFollowing: !s.isFollowing } : s))
      );
    },
    []
  );

  const toggleSubscribeUser = useCallback(
    (userId: string) => {
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, isSubscribed: !u.isSubscribed } : u))
      );
      showToast('Subscription updated');
    },
    [showToast]
  );

  const addComment = useCallback(
    (postId: string, text: string, replyToId?: string) => {
      const clean = text.trim();
      if (!clean) return;
      const newComment: CommentItem = {
        id: `c_${Date.now()}`,
        postId,
        authorName: currentUser.name,
        authorAvatar: currentUser.avatarUrl,
        authorGradient: currentUser.accentGradient,
        isVerified: currentUser.isVerified,
        text: clean,
        likesCount: 0,
        isLiked: false,
        timeAgo: 'now',
      };
      setCommentsByPost((prev) => {
        const list = prev[postId] || [];
        if (replyToId) {
          return {
            ...prev,
            [postId]: list.map((c) =>
              c.id === replyToId ? { ...c, replies: [...(c.replies || []), newComment] } : c
            ),
          };
        }
        return { ...prev, [postId]: [newComment, ...list] };
      });
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, commentsCount: p.commentsCount + 1 } : p))
      );
    },
    [currentUser]
  );

  const toggleCommentLike = useCallback((postId: string, commentId: string) => {
    setCommentsByPost((prev) => ({
      ...prev,
      [postId]: (prev[postId] || []).map((c) => {
        if (c.id === commentId) {
          const next = !c.isLiked;
          return { ...c, isLiked: next, likesCount: Math.max(0, c.likesCount + (next ? 1 : -1)) };
        }
        return {
          ...c,
          replies: c.replies?.map((r) =>
            r.id === commentId
              ? { ...r, isLiked: !r.isLiked, likesCount: Math.max(0, r.likesCount + (!r.isLiked ? 1 : -1)) }
              : r
          ),
        };
      }),
    }));
  }, []);

  const toggleShortLike = useCallback((shortId: string) => {
    triggerHaptic('light');
    setShorts((prev) =>
      prev.map((s) =>
        s.id === shortId
          ? { ...s, isLiked: !s.isLiked, likesCount: Math.max(0, s.likesCount + (!s.isLiked ? 1 : -1)) }
          : s
      )
    );
  }, []);

  const createContent = useCallback(
    (kind: 'story' | 'post' | 'short', caption: string) => {
      const clean = caption.trim() || 'New moment on hugei!';
      if (kind === 'story') {
        setStories((prev) => [
          prev[0],
          {
            id: `s_${Date.now()}`,
            userId: currentUser.id,
            name: currentUser.name,
            avatarUrl: currentUser.avatarUrl,
            accentGradient: 'from-[#FF3D7F] to-[#0B63F6]',
          },
          ...prev.slice(1),
        ]);
        showToast('Story published');
      } else if (kind === 'short') {
        setShorts((prev) => [
          {
            id: `sh_${Date.now()}`,
            authorId: currentUser.id,
            authorName: currentUser.name,
            authorHandle: currentUser.username,
            authorAvatar: currentUser.avatarUrl,
            authorGradient: currentUser.accentGradient,
            isVerified: currentUser.isVerified,
            isFollowing: false,
            caption: clean,
            hashtags: ['#hugei', '#shorts'],
            gradient: 'from-[#0B63F6] via-[#7C3AED] to-[#FF3D7F]',
            viewsCount: 1,
            likesCount: 0,
            commentsCount: 0,
            isLiked: false,
          },
          ...prev,
        ]);
        setActiveTabState('shorts');
        setHistory(['main']);
        showToast('Short published');
      } else {
        setPosts((prev) => [
          {
            id: `post_${Date.now()}`,
            authorId: currentUser.id,
            authorName: currentUser.name,
            authorHandle: currentUser.username,
            authorAvatar: currentUser.avatarUrl,
            authorGradient: currentUser.accentGradient,
            isVerified: currentUser.isVerified,
            caption: clean,
            hashtags: ['#hugei'],
            media: [{ gradient: 'from-[#0B63F6] via-[#4F46E5] to-[#FF3D7F]', label: 'New Post' }],
            timeAgo: 'now',
            likesCount: 0,
            commentsCount: 0,
            isLiked: false,
            isSaved: false,
            isFollowing: false,
            feedTab: 'for_you',
            visibility: 'public',
          },
          ...prev,
        ]);
        setActiveTabState('feed');
        setHistory(['main']);
        showToast('Post published');
      }
      setActiveSheet(null);
    },
    [currentUser, showToast]
  );

  const sendMessage = useCallback(
    (convId: string, text: string, type: 'text' | 'audio' = 'text', audioDurationSec?: number) => {
      const clean = text.trim();
      if (!clean && type === 'text') return;
      const nowStr = new Intl.DateTimeFormat(locale === 'ckb' ? 'ar' : locale, {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date());
      const msgText = type === 'audio' ? `Voice note (${audioDurationSec || 1}s)` : clean;
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                lastMessage: msgText,
                timeAgo: 'now',
                messages: [
                  ...c.messages,
                  {
                    id: `m_${Date.now()}`,
                    senderId: currentUser.id,
                    senderName: currentUser.name,
                    senderGradient: currentUser.accentGradient,
                    text: msgText,
                    type,
                    audioDurationSec,
                    timestamp: nowStr,
                    isOutgoing: true,
                    status: 'read',
                  },
                ],
              }
            : c
        )
      );
      const sentViaWs = realtimeClient.publish(`chat:${convId}`, 'chat_message', {
        text: msgText,
        senderName: currentUser.name,
      });
      if (!sentViaWs) {
        apiRequest(`/v1/chat/${convId}/messages`, {
          method: 'POST',
          body: { text: msgText, senderName: currentUser.name },
        }).catch(() => {});
      }
    },
    [currentUser, locale]
  );

  const sendLiveComment = useCallback(
    (text: string) => {
      const clean = text.trim();
      if (!clean) return;
      const localId = `lc_${Date.now()}`;
      setLiveComments((prev) => [
        ...prev.slice(-30),
        { id: localId, user: currentUser.name, text: clean, kind: 'comment' },
      ]);
      const sentViaWs = realtimeClient.publish('live:main', 'live_comment', {
        text: clean,
        senderName: currentUser.name,
      });
      if (!sentViaWs) {
        apiRequest('/v1/live/main/comments', {
          method: 'POST',
          body: { user: currentUser.name, text: clean },
        }).catch(() => {});
      }
    },
    [currentUser.name]
  );

  const sendGift = useCallback(
    async (giftId: string): Promise<boolean> => {
      const gift = GIFTS_SEED.find((g) => g.id === giftId);
      if (!gift) return false;
      if (coinBalance < gift.cost) {
        showToast('Insufficient coins');
        return false;
      }
      try {
        const result = await apiRequest<{
          senderBalance: number;
          hostBalance: number;
          cost: number;
        }>('/v1/wallet/gift', {
          method: 'POST',
          headers: { 'Idempotency-Key': createIdempotencyKey('gift') },
          body: { giftId, hostUid: 'sophia_m', streamId: 'main' },
        });
        setCoinBalance(result.senderBalance);
        setLiveCoins(result.hostBalance);
        triggerHaptic('success');
        showToast(`Sent ${gift.name} (-${gift.cost})`);
        setActiveSheet(null);
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Gift transfer failed');
        return false;
      }
    },
    [coinBalance, showToast]
  );

  const createOrJoinMeetRoom = useCallback(
    async (action: 'create' | 'join', payload?: { title?: string; code?: string }) => {
      try {
        const res = await apiRequest<{ room: MeetRoom }>('/v1/meet/rooms', {
          method: 'POST',
          body: { action, ...payload },
        });
        setMeetRooms((prev) => [res.room, ...prev.filter((r) => r.id !== res.room.id)]);
        setActiveMeetRoom(res.room);
        setActiveSheet(null);
        return res.room;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to enter room');
        return null;
      }
    },
    [showToast]
  );

  const removeRecentSearch = useCallback((id: string) => {
    setRecentSearches((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearRecentSearches = useCallback(() => setRecentSearches([]), []);

  const addRecentSearch = useCallback((query: string) => {
    const clean = query.trim();
    if (!clean) return;
    setRecentSearches((prev) => [
      {
        id: `sr_${Date.now()}`,
        kind: clean.startsWith('#') ? 'hashtag' : 'user',
        title: clean,
        subtitle: clean.startsWith('#') ? '12.4K posts' : 'Recent search',
      },
      ...prev.filter((r) => r.title.toLowerCase() !== clean.toLowerCase()).slice(0, 11),
    ]);
  }, []);

  const toggleNotificationFollow = useCallback((notifId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, isFollowing: !n.isFollowing } : n))
    );
  }, []);

  const swipeDiscover = useCallback(
    (direction: 'like' | 'super_like' | 'pass') => {
      const top = discoverDeck[0];
      if (!top) return;
      triggerHaptic(direction === 'pass' ? 'light' : 'medium');
      setDiscoverHistory((prev) => [top, ...prev.slice(0, 9)]);
      setDiscoverDeck((prev) => prev.slice(1));

      if (direction === 'like') setYouLikedIds((prev) => (prev.includes(top.id) ? prev : [top.id, ...prev]));
      if (direction === 'super_like') {
        setSuperLikedIds((prev) => (prev.includes(top.id) ? prev : [top.id, ...prev]));
        setYouLikedIds((prev) => (prev.includes(top.id) ? prev : [top.id, ...prev]));
      }

      apiRequest<{ matched: boolean }>('/v1/discover/swipe', {
        method: 'POST',
        body: { targetId: top.id, direction },
      })
        .then((res) => {
          if (res.matched) {
            setMatches((prev) => (prev.some((m) => m.id === top.id) ? prev : [top, ...prev]));
            triggerHaptic('success');
            navigate('match');
          }
        })
        .catch(() => {});
    },
    [discoverDeck, navigate]
  );

  const rewindDiscover = useCallback(() => {
    const last = discoverHistory[0];
    if (!last) return;
    setDiscoverHistory((prev) => prev.slice(1));
    setDiscoverDeck((prev) => [last, ...prev]);
  }, [discoverHistory]);

  const reportContent = useCallback(
    async (targetType: 'post' | 'short' | 'user', targetId: string, reason = 'Inappropriate content') => {
      await apiRequest('/v1/reports', {
        method: 'POST',
        body: { targetType, targetId, reason },
      }).catch(() => {});
      setActiveSheet(null);
      showToast('Report submitted anonymously');
    },
    [showToast]
  );

  const blockUser = useCallback(
    (userId: string) => {
      setPosts((prev) => prev.filter((p) => p.authorId !== userId));
      setShorts((prev) => prev.filter((s) => s.authorId !== userId));
      setActiveSheet(null);
      showToast('Account blocked');
    },
    [showToast]
  );

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      screen,
      activeTab,
      activeSubscreen,
      activeSheet,
      navigate,
      goBack,
      setActiveTab,
      openSheet,
      closeSheet,
      sheetPostId,
      sheetShortId,
      composeKind,
      themeMode,
      isDark,
      setThemeMode: setThemeModeState,
      locale,
      isRtl,
      setLocale: setLocaleState,
      t,
      isSignedIn,
      isGuest,
      currentUser,
      signInDemo,
      logOut,
      deleteAccount,
      updateCurrentUser,
      users,
      selectedProfileId,
      stories,
      posts,
      commentsByPost,
      shorts,
      conversations,
      activeConversationId,
      setActiveConversationId,
      meetRooms,
      activeMeetRoom,
      setActiveMeetRoom,
      notifications,
      unreadNotificationsCount,
      recentSearches,
      discoverDeck,
      discoverHistory,
      matches,
      likedYouIds,
      youLikedIds,
      superLikedIds,
      discoverPrefs,
      setDiscoverPrefs,
      liveComments,
      liveCoins,
      coinBalance,
      remoteConfig,
      realtimeStatus,
      togglePostLike,
      togglePostSave,
      toggleFollowUser,
      toggleSubscribeUser,
      addComment,
      toggleCommentLike,
      toggleShortLike,
      createContent,
      sendMessage,
      sendLiveComment,
      sendGift,
      createOrJoinMeetRoom,
      removeRecentSearch,
      clearRecentSearches,
      addRecentSearch,
      toggleNotificationFollow,
      swipeDiscover,
      rewindDiscover,
      reportContent,
      blockUser,
      toastMessage,
      showToast,
    }),
    [
      screen,
      activeTab,
      activeSubscreen,
      activeSheet,
      navigate,
      goBack,
      setActiveTab,
      openSheet,
      closeSheet,
      sheetPostId,
      sheetShortId,
      composeKind,
      themeMode,
      isDark,
      locale,
      isRtl,
      t,
      isSignedIn,
      isGuest,
      currentUser,
      signInDemo,
      logOut,
      deleteAccount,
      updateCurrentUser,
      users,
      selectedProfileId,
      stories,
      posts,
      commentsByPost,
      shorts,
      conversations,
      activeConversationId,
      meetRooms,
      activeMeetRoom,
      notifications,
      unreadNotificationsCount,
      recentSearches,
      discoverDeck,
      discoverHistory,
      matches,
      likedYouIds,
      youLikedIds,
      superLikedIds,
      discoverPrefs,
      liveComments,
      liveCoins,
      coinBalance,
      remoteConfig,
      realtimeStatus,
      togglePostLike,
      togglePostSave,
      toggleFollowUser,
      toggleSubscribeUser,
      addComment,
      toggleCommentLike,
      toggleShortLike,
      createContent,
      sendMessage,
      sendLiveComment,
      sendGift,
      createOrJoinMeetRoom,
      removeRecentSearch,
      clearRecentSearches,
      addRecentSearch,
      toggleNotificationFollow,
      swipeDiscover,
      rewindDiscover,
      reportContent,
      blockUser,
      toastMessage,
      showToast,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
