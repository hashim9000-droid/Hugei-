import type { NavGroupDef } from './types';

const ALL = ['super_admin', 'moderator', 'finance', 'support'] as const;

export const ADMIN_NAV_GROUPS: NavGroupDef[] = [
  {
    id: 'overview',
    labelKey: 'grp_overview',
    fallbackLabel: 'Overview',
    items: [
      { id: 'dashboard', labelKey: 'nav_dashboard', fallbackLabel: 'Dashboard', roles: [...ALL], icon: 'LayoutDashboard' },
      { id: 'analytics', labelKey: 'nav_analytics', fallbackLabel: 'Analytics', roles: ['super_admin', 'finance'], icon: 'BarChart3' },
    ],
  },
  {
    id: 'user_mgmt',
    labelKey: 'grp_users',
    fallbackLabel: 'User Management',
    items: [
      { id: 'users', labelKey: 'nav_users', fallbackLabel: 'Users', roles: [...ALL], icon: 'Users' },
      { id: 'verification', labelKey: 'nav_verification', fallbackLabel: 'Verification', roles: ['super_admin', 'moderator', 'support'], icon: 'BadgeCheck', badgeCount: 12 },
      { id: 'verification-documents', labelKey: 'nav_verification_docs', fallbackLabel: 'Verification Documents', roles: ['super_admin', 'moderator'], icon: 'FileCheck2' },
    ],
  },
  {
    id: 'staff_mgmt',
    labelKey: 'grp_staff',
    fallbackLabel: 'Staff Management',
    items: [
      { id: 'access-role', labelKey: 'nav_access_role', fallbackLabel: 'Access Role', roles: ['super_admin'], icon: 'ShieldCheck' },
      { id: 'staff', labelKey: 'nav_staff', fallbackLabel: 'Staff', roles: ['super_admin'], icon: 'UserCog' },
    ],
  },
  {
    id: 'social',
    labelKey: 'grp_social',
    fallbackLabel: 'Social & Community',
    items: [
      { id: 'group', labelKey: 'nav_group', fallbackLabel: 'Group', roles: ['super_admin', 'moderator', 'support'], icon: 'UsersRound' },
      { id: 'matches', labelKey: 'nav_matches', fallbackLabel: 'Matches', roles: ['super_admin', 'moderator', 'support'], icon: 'HeartHandshake' },
    ],
  },
  {
    id: 'content',
    labelKey: 'grp_content',
    fallbackLabel: 'Content Management',
    items: [
      { id: 'feed-posts', labelKey: 'nav_feed_posts', fallbackLabel: 'Feed & Posts', roles: ['super_admin', 'moderator', 'support'], icon: 'Image' },
      { id: 'stories', labelKey: 'nav_stories', fallbackLabel: 'Stories', roles: ['super_admin', 'moderator'], icon: 'CircleDashed' },
      { id: 'shorts-reels', labelKey: 'nav_shorts', fallbackLabel: 'Shorts & Reels', roles: ['super_admin', 'moderator', 'support'], icon: 'Clapperboard' },
      { id: 'songs', labelKey: 'nav_songs', fallbackLabel: 'Songs', roles: ['super_admin', 'moderator', 'support'], icon: 'Music2' },
      { id: 'hashtags', labelKey: 'nav_hashtags', fallbackLabel: 'Hashtags', roles: ['super_admin', 'moderator', 'support'], icon: 'Hash' },
      { id: 'interest-tags', labelKey: 'nav_interests', fallbackLabel: 'Interest & Tags', roles: ['super_admin', 'moderator', 'support'], icon: 'Tags' },
    ],
  },
  {
    id: 'live_comm',
    labelKey: 'grp_live',
    fallbackLabel: 'Live & Communication',
    items: [
      { id: 'live-streams', labelKey: 'nav_live_streams', fallbackLabel: 'Live Streams', roles: ['super_admin', 'moderator', 'support'], icon: 'Radio' },
      { id: 'stream-meet', labelKey: 'nav_stream_meet', fallbackLabel: 'Stream Meet', roles: ['super_admin', 'moderator', 'support'], icon: 'Video' },
      { id: 'live-history', labelKey: 'nav_live_history', fallbackLabel: 'Live History', roles: ['super_admin', 'moderator', 'support'], icon: 'History' },
      { id: 'call-history', labelKey: 'nav_call_history', fallbackLabel: 'Call History', roles: ['super_admin', 'moderator', 'support'], icon: 'PhoneCall' },
    ],
  },
  {
    id: 'engagement',
    labelKey: 'grp_engagement',
    fallbackLabel: 'Engagement',
    items: [
      { id: 'gifts', labelKey: 'nav_gifts', fallbackLabel: 'Gifts', roles: ['super_admin', 'finance', 'support'], icon: 'Gift' },
      { id: 'reactions', labelKey: 'nav_reactions', fallbackLabel: 'Reactions', roles: ['super_admin', 'moderator', 'support'], icon: 'SmilePlus' },
    ],
  },
  {
    id: 'monetization',
    labelKey: 'grp_monetization',
    fallbackLabel: 'Monetization',
    items: [
      { id: 'coin-plan', labelKey: 'nav_coin_plan', fallbackLabel: 'Coin Plan', roles: ['super_admin', 'finance', 'support'], icon: 'Coins' },
      { id: 'vip-plan', labelKey: 'nav_vip_plan', fallbackLabel: 'VIP Plan', roles: ['super_admin', 'finance', 'support'], icon: 'Crown' },
      { id: 'subscription-plan', labelKey: 'nav_sub_plan', fallbackLabel: 'Subscription Plan', roles: ['super_admin', 'finance', 'support'], icon: 'Sparkles' },
    ],
  },
  {
    id: 'finance',
    labelKey: 'grp_finance',
    fallbackLabel: 'Finance',
    items: [
      { id: 'currency', labelKey: 'nav_currency', fallbackLabel: 'Currency', roles: ['super_admin', 'finance'], icon: 'BadgeDollarSign' },
      { id: 'payment-method', labelKey: 'nav_payment_method', fallbackLabel: 'Payment Method', roles: ['super_admin', 'finance'], icon: 'CreditCard' },
      { id: 'withdraw-request', labelKey: 'nav_withdraw', fallbackLabel: 'Withdraw Request', roles: ['super_admin', 'finance'], icon: 'WalletCards', badgeCount: 3 },
    ],
  },
  {
    id: 'history',
    labelKey: 'grp_history',
    fallbackLabel: 'History & Transactions',
    items: [
      { id: 'wallet-history', labelKey: 'nav_wallet_history', fallbackLabel: 'Wallet History', roles: ['super_admin', 'finance', 'support'], icon: 'ReceiptText' },
      { id: 'subscription-history', labelKey: 'nav_sub_history', fallbackLabel: 'Subscription History', roles: ['super_admin', 'finance', 'support'], icon: 'ScrollText' },
      { id: 'plan-history', labelKey: 'nav_plan_history', fallbackLabel: 'Plan History', roles: ['super_admin', 'finance', 'support'], icon: 'FileSpreadsheet' },
    ],
  },
  {
    id: 'moderation',
    labelKey: 'grp_moderation',
    fallbackLabel: 'Moderation & Support',
    items: [
      { id: 'report-management', labelKey: 'nav_reports', fallbackLabel: 'Report Management', roles: ['super_admin', 'moderator', 'support'], icon: 'Flag', badgeCount: 5 },
      { id: 'flagged-content', labelKey: 'nav_flagged', fallbackLabel: 'Flagged Content', roles: ['super_admin', 'moderator', 'support'], icon: 'AlertTriangle' },
      { id: 'report-reasons', labelKey: 'nav_report_reasons', fallbackLabel: 'Report Reasons', roles: ['super_admin', 'moderator', 'support'], icon: 'ListChecks' },
      { id: 'feedback-types', labelKey: 'nav_feedback_types', fallbackLabel: 'Feedback Types', roles: ['super_admin', 'support'], icon: 'FolderKanban' },
      { id: 'feedback', labelKey: 'nav_feedback', fallbackLabel: 'Feedback', roles: ['super_admin', 'support'], icon: 'MessageSquareHeart' },
    ],
  },
  {
    id: 'localization',
    labelKey: 'grp_localization',
    fallbackLabel: 'Localization',
    items: [
      { id: 'app-language', labelKey: 'nav_app_lang', fallbackLabel: 'App Language', roles: ['super_admin', 'support'], icon: 'Languages' },
      { id: 'discover-language', labelKey: 'nav_discover_lang', fallbackLabel: 'Discover Language', roles: ['super_admin', 'support'], icon: 'Globe2' },
    ],
  },
  {
    id: 'administration',
    labelKey: 'grp_admin',
    fallbackLabel: 'Administration',
    items: [
      { id: 'audit-logs', labelKey: 'nav_audit_logs', fallbackLabel: 'Audit Logs', roles: ['super_admin', 'finance'], icon: 'ShieldAlert' },
      { id: 'settings', labelKey: 'nav_settings', fallbackLabel: 'Settings', roles: ['super_admin'], icon: 'Settings' },
      { id: 'profile', labelKey: 'nav_profile', fallbackLabel: 'Profile', roles: [...ALL], icon: 'CircleUserRound' },
    ],
  },
];

export const ALL_NAV_ITEMS = ADMIN_NAV_GROUPS.flatMap((g) => g.items);
export const findNavItem = (id: string) => ALL_NAV_ITEMS.find((i) => i.id === id);
