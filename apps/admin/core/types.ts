export type AdminRole = 'super_admin' | 'moderator' | 'finance' | 'support';

export type AdminRouteId =
  | 'dashboard'
  | 'analytics'
  | 'users'
  | 'verification'
  | 'verification-documents'
  | 'access-role'
  | 'staff'
  | 'group'
  | 'matches'
  | 'feed-posts'
  | 'stories'
  | 'shorts-reels'
  | 'songs'
  | 'hashtags'
  | 'interest-tags'
  | 'live-streams'
  | 'stream-meet'
  | 'live-history'
  | 'call-history'
  | 'gifts'
  | 'reactions'
  | 'coin-plan'
  | 'vip-plan'
  | 'subscription-plan'
  | 'currency'
  | 'payment-method'
  | 'withdraw-request'
  | 'wallet-history'
  | 'subscription-history'
  | 'plan-history'
  | 'report-management'
  | 'flagged-content'
  | 'report-reasons'
  | 'feedback-types'
  | 'feedback'
  | 'app-language'
  | 'discover-language'
  | 'audit-logs'
  | 'settings'
  | 'profile';

export interface NavItemDef {
  id: AdminRouteId;
  labelKey: string;
  fallbackLabel: string;
  roles: AdminRole[];
  icon: string;
  badgeCount?: number;
}

export interface NavGroupDef {
  id: string;
  labelKey: string;
  fallbackLabel: string;
  items: NavItemDef[];
}

export interface DateRangeFilter {
  from: string;
  to: string;
  label: string;
}

export const ROLE_META: Record<AdminRole, { label: string; badgeClass: string }> = {
  super_admin: { label: 'Super Admin', badgeClass: 'text-[#5B6BFF]' },
  moderator: { label: 'Moderator', badgeClass: 'text-[#06B6D4]' },
  finance: { label: 'Finance', badgeClass: 'text-[#16A34A]' },
  support: { label: 'Support', badgeClass: 'text-[#F59E0B]' },
};
