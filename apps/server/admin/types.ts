export type AdminRole = 'super_admin' | 'moderator' | 'finance' | 'support';

export interface AdminPrincipal {
  uid: string;
  name: string;
  email: string;
  role: AdminRole;
  avatarUrl: string;
  authTime?: number;
}

export interface AuditLogEntry {
  logId: string;
  id: string;
  actorId: string;
  actorName: string;
  actorRole: AdminRole;
  action: string;
  targetType: string;
  targetId: string;
  idempotencyKey?: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  ip: string;
  userAgent: string;
  createdAt: string;
}

export interface CursorPageResponse<T> {
  data: T[];
  meta: {
    limit: number;
    nextCursor: string | null;
    hasMore: boolean;
    total?: number;
    kpis?: Record<string, unknown>;
    scope?: string;
  };
}

export interface AdminUserRecord {
  id: string;
  uniqueId: string;
  name: string;
  username: string;
  avatarUrl: string;
  gender: 'Male' | 'Female' | 'Other';
  email: string;
  mobile: string;
  bankAccount?: string;
  country: string;
  countryFlag: string;
  earnedCoins: number;
  netAmount: number;
  reports: number;
  status: 'active' | 'blocked';
  verified: boolean;
  createdAt: string;
}

export interface AdminPostRecord {
  id: string;
  postId: string;
  userId: string;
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
  status: 'active' | 'hidden' | 'deleted';
  moderationReason?: string;
  createdAt: string;
}

export interface AdminShortRecord {
  id: string;
  shortId: string;
  userId: string;
  userName: string;
  username: string;
  userAvatar: string;
  thumbnailUrl: string;
  videoPreviewUrl?: string;
  caption: string;
  songTitle: string;
  durationSec: number;
  likes: number;
  comments: number;
  views: number;
  reports: number;
  status: 'active' | 'hidden' | 'deleted';
  moderationReason?: string;
  createdAt: string;
}

export interface AdminInterestRecord {
  id: string;
  name: string;
  category: string;
  usageCount: number;
  usagePercent: number;
  active: boolean;
  createdAt: string;
}

export interface AdminCallRecord {
  id: string;
  historyId: string;
  callId: string;
  callerName: string;
  callerAvatar: string;
  receiverName: string;
  receiverAvatar: string;
  type: 'Audio' | 'Video';
  status: 'Connected' | 'Missed' | 'Ongoing';
  durationSec: number;
  startedAt: string;
}

export interface AdminVipPlanRecord {
  id: string;
  name: string;
  durationLabel: string;
  durationMonths: number;
  priceUsd: number;
  coinBonus: number;
  description: string;
  perks?: string[];
  tone: 'sky' | 'indigo' | 'amber' | 'violet' | 'emerald' | 'rose' | 'cyan' | 'orange' | 'slate' | 'fuchsia';
  active: boolean;
  isActive?: boolean;
  soldCount: number;
  createdAt: string;
}

export interface AdminWithdrawalRecord {
  id: string;
  requestId: string;
  userId: string;
  userName: string;
  userAvatar: string;
  amountUsd: number;
  coins: number;
  method: string;
  accountMasked: string;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
  processedAt?: string;
  processedBy?: string;
  note?: string;
}

export interface AdminVerificationRecord {
  id: string;
  userId: string;
  userName: string;
  username: string;
  avatarUrl: string;
  category: string;
  followers: number;
  documentType: 'Passport' | 'National ID' | 'Driver License';
  documentMeta: string;
  status: 'pending' | 'approved' | 'rejected';
  note?: string;
  createdAt: string;
  decidedAt?: string;
  decidedBy?: string;
}

export interface AdminStaffRecord {
  id: string;
  uid: string;
  name: string;
  email: string;
  role: AdminRole;
  status: 'active' | 'disabled';
  lastActive: string;
  createdAt: string;
}

export interface AdminLiveStreamRecord {
  id: string;
  streamId: string;
  hostId: string;
  hostName: string;
  hostAvatar: string;
  title: string;
  viewers: number;
  giftsCoins: number;
  status: 'live' | 'ended';
  startedAt: string;
  endedAt?: string;
  endReason?: string;
}

export interface AdminCoinPlanRecord {
  id: string;
  name: string;
  coins: number;
  bonusCoins: number;
  priceUsd: number;
  soldCount: number;
  active: boolean;
  createdAt: string;
}

export interface AdminGiftRecord {
  id: string;
  name: string;
  category: string;
  coinPrice: number;
  sentCount: number;
  active: boolean;
  createdAt: string;
}

export interface AdminWalletTxRecord {
  id: string;
  txId: string;
  userId: string;
  userName: string;
  type: 'credit' | 'debit' | 'refund';
  source: string;
  coins: number;
  amountUsd: number;
  balanceAfter: number;
  referenceId: string;
  createdAt: string;
}

export interface AdminReportRecord {
  id: string;
  reportId: string;
  targetType: 'user' | 'post' | 'short' | 'live';
  targetId: string;
  targetLabel: string;
  reason: string;
  priority: 'high' | 'medium' | 'low';
  reportCount: number;
  status: 'pending' | 'resolved' | 'dismissed';
  actionTaken?: string;
  resolvedBy?: string;
  resolvedAt?: string;
  createdAt: string;
}
