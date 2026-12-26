export type AdminRole = 'super_admin' | 'moderator' | 'finance' | 'support';

export interface AdminPrincipal {
  uid: string;
  name: string;
  email: string;
  role: AdminRole;
  avatarUrl: string;
}

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  actorName: string;
  actorRole: AdminRole;
  action: string;
  targetType: string;
  targetId: string;
  ip: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  pageSize: number;
  cursor: string | null;
  nextCursor: string | null;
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
  status: 'active' | 'hidden';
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
  tone: 'sky' | 'indigo' | 'amber' | 'violet' | 'emerald' | 'rose' | 'cyan' | 'orange' | 'slate' | 'fuchsia';
  active: boolean;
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
