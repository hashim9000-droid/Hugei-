import { Router, type Request, type Response } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { serverEnv } from '../config/env.ts';
import { verifyAppCheck } from '../middleware/verifyAppCheck.ts';
import { publishRealtimeEvent } from '../sockets/realtimeGateway.ts';
import {
  verifyAdminAuth,
  requirePermission,
  requireAnyPermission,
  hasPermission,
  adminRateLimit,
  getPermissionsForRole,
  ROLE_PERMISSIONS,
} from './adminAuth.ts';
import { listAuditLogs, maskBank, maskEmail, maskPhone, recordAuditLog } from './auditLogger.ts';
import {
  adminPasswordHashes,
  adminStore,
  exportDownloadStore,
  idempotencyCache,
} from './adminStore.ts';
import { getRequestId, paginateWithCursor, sendError, sendPaginated } from './envelope.ts';
import type { AdminRole } from './types.ts';

export const adminRouter = Router();

const SIGNING_SECRET =
  serverEnv.media.signingSecret || crypto.createHash('sha256').update(serverEnv.auth.jwtSessionSecret).digest('hex');

function signTempToken(resourceId: string, expiresAtMs: number): string {
  const payload = `${resourceId}.${expiresAtMs}`;
  const sig = crypto.createHmac('sha256', SIGNING_SECRET).update(payload).digest('base64url');
  return `${expiresAtMs}.${sig}`;
}

function verifyTempToken(resourceId: string, token: string): boolean {
  const [expStr, sig] = token.split('.');
  const exp = Number(expStr);
  if (!exp || !sig || Date.now() > exp) return false;
  const expected = crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(`${resourceId}.${exp}`)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function sanitizeId(raw: string): string {
  return String(raw || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

function inDateRange(iso: string, from?: string, to?: string): boolean {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return true;
  if (from) {
    const f = Date.parse(from);
    if (!Number.isNaN(f) && ts < f) return false;
  }
  if (to) {
    const t = Date.parse(to);
    if (!Number.isNaN(t) && ts > t + 86400000) return false;
  }
  return true;
}

function getDemoBankAccount(userId: string): string {
  const tail = userId.replace(/\D/g, '').padStart(4, '0').slice(-4);
  return `US8800129944${tail}`;
}

// Attach requestId header to every response
adminRouter.use((req, res, next) => {
  const requestId = getRequestId(req);
  res.setHeader('X-Request-Id', requestId);
  next();
});

// Public signed export download route (validates HMAC signature + 15-min TTL)
adminRouter.get('/analytics/export/download', (req, res) => {
  const jobId = sanitizeId(String(req.query.jobId || ''));
  const token = String(req.query.sig || '');
  if (!jobId || !token || !verifyTempToken(jobId, token)) {
    sendError(res, req, 403, 'FORBIDDEN', 'Invalid or expired export download URL.');
    return;
  }
  const job = exportDownloadStore.get(jobId);
  if (!job || Date.now() > job.expiresAt) {
    sendError(res, req, 404, 'NOT_FOUND', 'Export artifact expired or not found.');
    return;
  }
  res.setHeader('Content-Type', job.format === 'pdf' ? 'text/plain; charset=utf-8' : 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="hugei-analytics-${jobId}.${job.format === 'pdf' ? 'txt' : 'csv'}"`);
  res.send(job.csv);
});

/**
 * 6-Step Security Pipeline enforced on every authenticated Admin API request:
 * 1. TLS 1.3 + Strict CORS allowlist (mounted in server.ts)
 * 2. Firebase App Check verification (verifyAppCheck)
 * 3. Firebase Admin ID Token verification (verifyAdminAuth)
 * 4. Granular RBAC Matrix permission check
 * 5. Tiered per-admin-UID token-bucket rate limit (120 read / 30 mutation / 10 finance)
 * 6. Mandatory immutable Audit Log on mutations, PII reveals, and exports
 */
adminRouter.use(verifyAppCheck);
adminRouter.use(verifyAdminAuth);

const readLimit = adminRateLimit('read');
const mutationLimit = adminRateLimit('mutation');
const financeLimit = adminRateLimit('finance');

// Authoritative server RBAC permission set for the signed-in admin
adminRouter.get('/rbac/matrix', readLimit, (req, res) => {
  res.json({
    role: req.admin!.role,
    permissions: getPermissionsForRole(req.admin!.role),
  });
});

// =========================================================================
// A. Overview & Analytics
// =========================================================================
adminRouter.get('/dashboard/summary', readLimit, requirePermission('dashboard:read'), (req, res) => {
  const from = typeof req.query.from === 'string' ? req.query.from : undefined;
  const to = typeof req.query.to === 'string' ? req.query.to : undefined;

  const totalUsers = 1284920;
  const pendingVerifications = adminStore.verifications.filter((v) => v.status === 'pending').length + 339;
  const pendingWithdrawals = adminStore.withdrawals.filter((w) => w.status === 'pending').length;
  const totalReports =
    adminStore.reports.filter((r) => r.status === 'pending').reduce((acc, r) => acc + r.reportCount, 0) + 124;

  const fromStr = from || '2026-11-26';
  const toStr = to || '2026-12-25';
  const fromTs = Date.parse(fromStr);
  const toTs = Date.parse(toStr);
  const rawDays =
    !Number.isNaN(fromTs) && !Number.isNaN(toTs) && toTs >= fromTs
      ? Math.max(1, Math.round((toTs - fromTs) / 86400000) + 1)
      : 30;
  const windowDays = Math.min(365, rawDays);
  const seriesPoints = Math.min(14, Math.max(5, windowDays));
  const rangeScale = windowDays / 30;
  const endTs = !Number.isNaN(toTs) ? toTs : Date.parse('2026-12-25');

  const earningsSeries = Array.from({ length: seriesPoints }, (_, idx) => {
    const stepDays = seriesPoints > 1 ? ((seriesPoints - 1 - idx) * Math.max(1, windowDays - 1)) / (seriesPoints - 1) : 0;
    const d = new Date(endTs - stepDays * 86400000);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    const coins = Math.round((24000 + Math.sin(idx * 0.85) * 9500 + idx * 1400) * Math.max(0.6, Math.min(3, rangeScale)));
    const commission = Number(((coins / 100) * 1.85 + Math.cos(idx * 0.6) * 120).toFixed(2));
    return {
      date: label,
      coinsEarned: coins,
      commissionEarned: Math.max(180, commission),
    };
  });

  const totalCoins = earningsSeries.reduce((sum, row) => sum + row.coinsEarned, 0);
  const totalAmount = Number(earningsSeries.reduce((sum, row) => sum + row.commissionEarned, 0).toFixed(2));

  res.json({
    dateRange: {
      from: fromStr,
      to: toStr,
      label: from && to ? `${fromStr} – ${toStr}` : 'Last 30 Days',
    },
    avatars: adminStore.users.slice(0, 5).map((u) => ({ id: u.id, name: u.name, avatarUrl: u.avatarUrl })),
    kpis: [
      { key: 'total_users', value: totalUsers, delta: '+2,840', target: 'users' },
      {
        key: 'posts_shorts',
        value:
          412890 +
          adminStore.posts.filter((p) => p.status !== 'deleted').length +
          adminStore.shorts.filter((s) => s.status !== 'deleted').length,
        delta: '+1,490',
        target: 'feed-posts',
      },
      { key: 'live_streams', value: adminStore.liveStreams.filter((l) => l.status === 'live').length + 1837, delta: '+84', target: 'live-streams' },
      { key: 'verification_requests', value: pendingVerifications, delta: '+28', target: 'verification' },
      { key: 'withdrawal_requests', value: 46 + pendingWithdrawals, delta: `+${pendingWithdrawals}`, target: 'withdraw-request' },
      { key: 'reports', value: totalReports, delta: '+19', target: 'report-management' },
      { key: 'feedback', value: 1294, delta: '+62', target: 'feedback' },
      { key: 'subscribers', value: 64810, delta: '+412', target: 'subscription-history' },
    ],
    earnings: {
      totalAmount,
      totalCoins,
      activeDays: seriesPoints,
      windowDays,
      series: earningsSeries,
    },
    earningsSeries,
  });
});

adminRouter.get('/analytics/revenue', readLimit, requirePermission('analytics:read'), (req, res) => {
  const from = typeof req.query.from === 'string' ? req.query.from : '2026-11-26';
  const to = typeof req.query.to === 'string' ? req.query.to : '2026-12-25';

  const coinSales = 184620.5;
  const subscriptions = 96480.25;
  const totalRevenue = Number((coinSales + subscriptions).toFixed(2));

  res.json({
    dateRange: { from, to, label: `${from} – ${to}` },
    kpis: {
      mau: 482910,
      mauDelta: '+12.4%',
      avgSessionMin: 24.8,
      avgSessionDelta: '+3.1m',
      day7RetentionPct: 41.6,
      retentionDelta: '+2.4%',
      arpuUsd: 3.42,
      arpuDelta: '+$0.28',
    },
    contentPerformance: {
      liveAvgViewers: 382,
      postAvgViews: 4820,
      postAvgLikes: 318,
      postAvgComments: 46,
      shortAvgViews: 19450,
      shortAvgLikes: 1420,
      shortAvgComments: 128,
    },
    revenueBreakdown: {
      coinSales,
      coinSalesPct: Number(((coinSales / totalRevenue) * 100).toFixed(1)),
      subscriptions,
      subscriptionsPct: Number(((subscriptions / totalRevenue) * 100).toFixed(1)),
      totalRevenue,
    },
    topCountries: [
      { rank: 1, country: 'United States', flag: '🇺🇸', users: 284120, sharePct: 22.1 },
      { rank: 2, country: 'Iraq', flag: '🇮🇶', users: 198440, sharePct: 15.4 },
      { rank: 3, country: 'India', flag: '🇮🇳', users: 176800, sharePct: 13.8 },
      { rank: 4, country: 'Germany', flag: '🇩🇪', users: 112350, sharePct: 8.7 },
      { rank: 5, country: 'Turkey', flag: '🇹🇷', users: 98420, sharePct: 7.7 },
      { rank: 6, country: 'Brazil', flag: '🇧🇷', users: 86290, sharePct: 6.7 },
      { rank: 7, country: 'UAE', flag: '🇦🇪', users: 74180, sharePct: 5.8 },
    ],
  });
});

const exportSchema = z.object({
  format: z.enum(['csv', 'pdf']).default('csv'),
  from: z.string().max(32).optional(),
  to: z.string().max(32).optional(),
});

adminRouter.post('/analytics/export', mutationLimit, requirePermission('analytics:export'), (req, res) => {
  const parsed = exportSchema.safeParse(req.body || {});
  if (!parsed.success) {
    sendError(res, req, 400, 'BAD_REQUEST', 'Invalid export request payload.');
    return;
  }

  const jobId = `exp_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
  const expiresAtMs = Date.now() + 15 * 60 * 1000;
  const sig = signTempToken(jobId, expiresAtMs);
  const csv = [
    'metric,value',
    'mau,482910',
    'avg_session_min,24.8',
    'day7_retention_pct,41.6',
    'arpu_usd,3.42',
    'coin_sales_usd,184620.50',
    'subscriptions_usd,96480.25',
    'total_revenue_usd,281100.75',
  ].join('\n');

  exportDownloadStore.set(jobId, {
    csv,
    format: parsed.data.format,
    expiresAt: expiresAtMs,
    createdBy: req.admin!.uid,
  });

  const audit = recordAuditLog({
    actor: req.admin!,
    action: 'ANALYTICS_EXPORTED',
    targetType: 'analytics',
    targetId: jobId,
    req,
    after: { format: parsed.data.format, from: parsed.data.from, to: parsed.data.to, ttlMinutes: 15 },
  });

  res.status(202).json({
    approved: true,
    jobId,
    auditId: audit.logId,
    downloadUrl: `/api/admin/v1/analytics/export/download?jobId=${jobId}&sig=${encodeURIComponent(sig)}`,
    expiresAt: new Date(expiresAtMs).toISOString(),
    ttlSeconds: 900,
    exportedAt: new Date().toISOString(),
  });
});

// =========================================================================
// B. User Management, Verifications & Staff / Roles
// =========================================================================
adminRouter.get('/users', readLimit, requirePermission('users:read'), (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const status = String(req.query.status || '').trim();
  const verified = String(req.query.verified || '').trim();
  const gender = String(req.query.gender || '').trim();
  const country = String(req.query.country || '').trim();
  const from = typeof req.query.from === 'string' ? req.query.from : undefined;
  const to = typeof req.query.to === 'string' ? req.query.to : undefined;

  const filtered = adminStore.users.filter((u) => {
    if (status && u.status !== status) return false;
    if (verified === 'true' && !u.verified) return false;
    if (verified === 'false' && u.verified) return false;
    if (gender && u.gender !== gender) return false;
    if (country && u.country !== country) return false;
    if (!inDateRange(u.createdAt, from, to)) return false;
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.uniqueId.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.mobile.toLowerCase().includes(q)
    );
  });

  const canRevealContact = hasPermission(req.admin!.role, 'users:reveal_pii_contact');
  const canRevealBank = hasPermission(req.admin!.role, 'users:reveal_pii_bank');
  const canModerate = hasPermission(req.admin!.role, 'users:moderate');

  const masked = filtered.map((u) => ({
    ...u,
    email: maskEmail(u.email),
    mobile: maskPhone(u.mobile),
    bankAccount: maskBank(u.bankAccount || getDemoBankAccount(u.id)),
    piiMasked: true,
    canRevealContact,
    canRevealBank,
    canModerate,
  }));

  const page = paginateWithCursor(masked, req.query as Record<string, unknown>, (u) => u.createdAt, 10);
  sendPaginated(res, page.data, {
    ...page.meta,
    kpis: {
      total: adminStore.users.length,
      active: adminStore.users.filter((u) => u.status === 'active').length,
      blocked: adminStore.users.filter((u) => u.status === 'blocked').length,
      verified: adminStore.users.filter((u) => u.verified).length,
    },
  });
});

const userStatusSchema = z.object({
  status: z.enum(['active', 'blocked']).optional(),
  verified: z.boolean().optional(),
  isBlocked: z.boolean().optional(),
  isVerified: z.boolean().optional(),
  reason: z.string().trim().max(240).optional(),
});

adminRouter.patch('/users/:id/status', mutationLimit, requirePermission('users:moderate'), (req, res) => {
  const parsed = userStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, req, 400, 'BAD_REQUEST', 'Invalid status update payload.');
    return;
  }
  const user = adminStore.users.find((u) => u.id === req.params.id);
  if (!user) {
    sendError(res, req, 404, 'NOT_FOUND', 'User not found.');
    return;
  }
  const before = { status: user.status, verified: user.verified };
  if (parsed.data.status !== undefined) user.status = parsed.data.status;
  if (parsed.data.isBlocked !== undefined) user.status = parsed.data.isBlocked ? 'blocked' : 'active';
  if (parsed.data.verified !== undefined) user.verified = parsed.data.verified;
  if (parsed.data.isVerified !== undefined) user.verified = parsed.data.isVerified;

  const audit = recordAuditLog({
    actor: req.admin!,
    action: 'USER_STATUS_UPDATED',
    targetType: 'user',
    targetId: user.uniqueId,
    req,
    before,
    after: { status: user.status, verified: user.verified, reason: parsed.data.reason || 'Admin action' },
  });

  res.json({
    ...user,
    email: maskEmail(user.email),
    mobile: maskPhone(user.mobile),
    bankAccount: maskBank(user.bankAccount || getDemoBankAccount(user.id)),
    piiMasked: true,
    auditId: audit.logId,
  });
});

const revealPiiSchema = z.object({
  scope: z.enum(['all', 'bank']).optional(),
});

adminRouter.post(
  '/users/:id/reveal-pii',
  mutationLimit,
  requireAnyPermission(['users:reveal_pii_contact', 'users:reveal_pii_bank']),
  (req, res) => {
    const parsed = revealPiiSchema.safeParse(req.body || {});
    if (!parsed.success) {
      sendError(res, req, 400, 'BAD_REQUEST', 'Invalid reveal scope.');
      return;
    }

    const user = adminStore.users.find((u) => u.id === req.params.id);
    if (!user) {
      sendError(res, req, 404, 'NOT_FOUND', 'User not found.');
      return;
    }

    const canContact = hasPermission(req.admin!.role, 'users:reveal_pii_contact');
    const requestedScope = parsed.data.scope || (canContact ? 'all' : 'bank');

    if (requestedScope === 'all' && !canContact) {
      sendError(res, req, 403, 'FORBIDDEN', `Your role (${req.admin!.role}) may reveal bank details only.`);
      return;
    }

    const fullBank = user.bankAccount || getDemoBankAccount(user.id);
    const revealedFields = requestedScope === 'bank' ? ['bank'] : ['email', 'mobile', 'bank'];

    const audit = recordAuditLog({
      actor: req.admin!,
      action: requestedScope === 'bank' ? 'USER_PII_REVEALED_BANK' : 'USER_PII_REVEALED',
      targetType: 'user',
      targetId: user.uniqueId,
      req,
      after: { fields: revealedFields },
    });

    if (requestedScope === 'bank') {
      res.json({ id: user.id, scope: 'bank', bankAccount: fullBank, auditId: audit.logId });
      return;
    }
    res.json({ id: user.id, scope: 'all', email: user.email, mobile: user.mobile, bankAccount: fullBank, auditId: audit.logId });
  }
);

// Verifications
adminRouter.get('/verifications', readLimit, requirePermission('users:moderate'), (req, res) => {
  const status = String(req.query.status || '').trim();
  const filtered = adminStore.verifications.filter((v) => !status || v.status === status);
  const enriched = filtered.map((v) => {
    const exp = Date.now() + 10 * 60 * 1000;
    return {
      ...v,
      documentSignedUrl: `/api/admin/v1/verifications/${v.id}/doc?sig=${encodeURIComponent(signTempToken(v.id, exp))}`,
    };
  });
  const page = paginateWithCursor(enriched, req.query as Record<string, unknown>, (v) => v.createdAt, 10);
  sendPaginated(res, page.data, {
    ...page.meta,
    kpis: {
      total: adminStore.verifications.length,
      pending: adminStore.verifications.filter((v) => v.status === 'pending').length,
      approved: adminStore.verifications.filter((v) => v.status === 'approved').length,
      rejected: adminStore.verifications.filter((v) => v.status === 'rejected').length,
    },
  });
});

const verificationDecisionSchema = z.object({
  decision: z.enum(['approved', 'rejected']),
  reason: z.string().trim().min(2).max(240),
});

adminRouter.post('/verifications/:id/decision', mutationLimit, requirePermission('users:moderate'), async (req, res) => {
  const parsed = verificationDecisionSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, req, 400, 'BAD_REQUEST', 'Decision and reason are required.');
    return;
  }
  const item = adminStore.verifications.find((v) => v.id === req.params.id);
  if (!item) {
    sendError(res, req, 404, 'NOT_FOUND', 'Verification request not found.');
    return;
  }
  if (item.status !== 'pending') {
    sendError(res, req, 409, 'CONFLICT', `Verification request already ${item.status}.`);
    return;
  }

  const before = { status: item.status };
  item.status = parsed.data.decision;
  item.note = parsed.data.reason;
  item.decidedAt = new Date().toISOString();
  item.decidedBy = req.admin!.name;

  if (parsed.data.decision === 'approved') {
    const user = adminStore.users.find((u) => u.id === item.userId);
    if (user) user.verified = true;
  }

  await publishRealtimeEvent(`notifications:${item.userId}`, 'notification', {
    title: parsed.data.decision === 'approved' ? 'Account verified' : 'Verification update',
    subtitle: parsed.data.reason,
    category: 'verification',
  });

  const audit = recordAuditLog({
    actor: req.admin!,
    action: parsed.data.decision === 'approved' ? 'VERIFICATION_APPROVED' : 'VERIFICATION_REJECTED',
    targetType: 'verification',
    targetId: item.id,
    req,
    before,
    after: { status: item.status, reason: item.note },
  });

  res.json({ item, auditId: audit.logId, notificationDispatched: true });
});

// Staff & Roles (super_admin ONLY)
const staffCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  role: z.enum(['super_admin', 'moderator', 'finance', 'support']),
});

adminRouter.get('/staff', readLimit, requirePermission('staff:manage'), (req, res) => {
  const page = paginateWithCursor(adminStore.staff, req.query as Record<string, unknown>, (s) => s.createdAt, 20);
  sendPaginated(res, page.data, {
    ...page.meta,
    kpis: {
      total: adminStore.staff.length,
      active: adminStore.staff.filter((s) => s.status === 'active').length,
    },
  });
});

adminRouter.post('/staff', mutationLimit, requirePermission('staff:manage'), (req, res) => {
  const parsed = staffCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, req, 400, 'BAD_REQUEST', 'Valid name, email, and role are required.');
    return;
  }
  const existing = adminStore.staff.find((s) => s.email.toLowerCase() === parsed.data.email.toLowerCase());
  if (existing) {
    sendError(res, req, 409, 'CONFLICT', 'Staff member with this email already exists.');
    return;
  }
  const record = {
    id: `stf_${Date.now().toString(36)}`,
    uid: `admin_${crypto.randomBytes(4).toString('hex')}`,
    name: parsed.data.name,
    email: parsed.data.email.toLowerCase(),
    role: parsed.data.role,
    status: 'active' as const,
    lastActive: 'Invited',
    createdAt: new Date().toISOString(),
  };
  adminStore.staff.push(record);
  const audit = recordAuditLog({
    actor: req.admin!,
    action: 'STAFF_CREATED',
    targetType: 'staff',
    targetId: record.id,
    req,
    after: { email: record.email, role: record.role },
  });
  res.status(201).json({ item: record, auditId: audit.logId });
});

const staffUpdateSchema = z.object({
  role: z.enum(['super_admin', 'moderator', 'finance', 'support']).optional(),
  status: z.enum(['active', 'disabled']).optional(),
  name: z.string().trim().min(2).max(80).optional(),
});

adminRouter.patch('/staff/:id', mutationLimit, requirePermission('staff:manage'), (req, res) => {
  const parsed = staffUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, req, 400, 'BAD_REQUEST', 'Invalid staff update payload.');
    return;
  }
  const member = adminStore.staff.find((s) => s.id === req.params.id);
  if (!member) {
    sendError(res, req, 404, 'NOT_FOUND', 'Staff member not found.');
    return;
  }
  const before = { role: member.role, status: member.status, name: member.name };
  Object.assign(member, parsed.data);
  const audit = recordAuditLog({
    actor: req.admin!,
    action: 'STAFF_UPDATED',
    targetType: 'staff',
    targetId: member.id,
    req,
    before,
    after: { role: member.role, status: member.status, name: member.name },
  });
  res.json({ item: member, auditId: audit.logId });
});

adminRouter.get('/roles', readLimit, requirePermission('staff:manage'), (_req, res) => {
  const roles = (Object.keys(ROLE_PERMISSIONS) as AdminRole[]).map((role) => ({
    id: role,
    name: role,
    permissions: Array.from(ROLE_PERMISSIONS[role]),
    permissionCount: ROLE_PERMISSIONS[role].size,
    staffCount: adminStore.staff.filter((s) => s.role === role).length,
  }));
  res.json({ data: roles, meta: { limit: 10, nextCursor: null, hasMore: false, total: roles.length } });
});

adminRouter.patch('/roles/:id', mutationLimit, requirePermission('staff:manage'), (req, res) => {
  const roleId = String(req.params.id) as AdminRole;
  if (!(roleId in ROLE_PERMISSIONS)) {
    sendError(res, req, 404, 'NOT_FOUND', 'Role not found.');
    return;
  }
  const audit = recordAuditLog({
    actor: req.admin!,
    action: 'ROLE_POLICY_REVIEWED',
    targetType: 'role',
    targetId: roleId,
    req,
    after: { note: 'Role claims remain server-locked via custom claims.' },
  });
  res.json({ id: roleId, permissions: Array.from(ROLE_PERMISSIONS[roleId]), auditId: audit.logId });
});

// =========================================================================
// C. Content, Interests & Discovery
// =========================================================================
adminRouter.get('/content/posts', readLimit, requirePermission('content:read'), (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const privacy = String(req.query.privacy || '').trim();
  const status = String(req.query.status || '').trim();
  const from = typeof req.query.from === 'string' ? req.query.from : undefined;
  const to = typeof req.query.to === 'string' ? req.query.to : undefined;

  const activePosts = adminStore.posts.filter((p) => p.status !== 'deleted');
  const filtered = activePosts.filter((p) => {
    if (privacy && p.privacy !== privacy) return false;
    if (status && p.status !== status) return false;
    if (!inDateRange(p.createdAt, from, to)) return false;
    if (!q) return true;
    return (
      p.postId.toLowerCase().includes(q) ||
      p.userName.toLowerCase().includes(q) ||
      p.username.toLowerCase().includes(q) ||
      p.caption.toLowerCase().includes(q)
    );
  });

  const page = paginateWithCursor(filtered, req.query as Record<string, unknown>, (p) => p.createdAt, 10);
  sendPaginated(res, page.data, {
    ...page.meta,
    kpis: {
      total: activePosts.length,
      todayDelta: 2,
      posts: activePosts.length,
      postsToday: 2,
      likes: activePosts.reduce((s, p) => s + p.likes, 0),
      likesToday: 1840,
      comments: activePosts.reduce((s, p) => s + p.comments, 0),
      commentsToday: 142,
      reports: activePosts.reduce((s, p) => s + p.reports, 0),
      reportsToday: 3,
    },
  });
});

adminRouter.patch('/content/posts/:id', mutationLimit, requirePermission('content:moderate'), (req, res) => {
  const post = adminStore.posts.find((p) => p.id === req.params.id);
  if (!post) {
    sendError(res, req, 404, 'NOT_FOUND', 'Post not found.');
    return;
  }
  const status = req.body?.status === 'hidden' ? 'hidden' : 'active';
  const before = { status: post.status };
  post.status = status;
  if (typeof req.body?.reason === 'string') {
    post.moderationReason = req.body.reason.trim().slice(0, 200);
  }
  recordAuditLog({
    actor: req.admin!,
    action: status === 'hidden' ? 'POST_HIDDEN' : 'POST_RESTORED',
    targetType: 'post',
    targetId: post.postId,
    req,
    before,
    after: { status, reason: post.moderationReason },
  });
  res.json(post);
});

adminRouter.delete('/content/posts/:id', mutationLimit, requirePermission('content:moderate'), async (req, res) => {
  const post = adminStore.posts.find((p) => p.id === req.params.id);
  if (!post) {
    sendError(res, req, 404, 'NOT_FOUND', 'Post not found.');
    return;
  }
  const reason = String(req.body?.reason || req.query.reason || 'Removed by moderation').trim().slice(0, 200);
  const before = { status: post.status, caption: post.caption };
  post.status = 'deleted';
  post.moderationReason = reason;

  await publishRealtimeEvent(`notifications:${post.userId}`, 'notification', {
    title: 'Post removed',
    subtitle: reason,
    category: 'moderation',
  });

  const audit = recordAuditLog({
    actor: req.admin!,
    action: 'POST_SOFT_DELETED',
    targetType: 'post',
    targetId: post.postId,
    req,
    before,
    after: { status: 'deleted', reason },
  });
  res.json({ deleted: true, softDeleted: true, id: post.id, reason, auditId: audit.logId });
});

adminRouter.get('/content/shorts', readLimit, requirePermission('content:read'), (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const status = String(req.query.status || '').trim();
  const from = typeof req.query.from === 'string' ? req.query.from : undefined;
  const to = typeof req.query.to === 'string' ? req.query.to : undefined;

  const activeShorts = adminStore.shorts.filter((s) => s.status !== 'deleted');
  const filtered = activeShorts.filter((s) => {
    if (status && s.status !== status) return false;
    if (!inDateRange(s.createdAt, from, to)) return false;
    if (!q) return true;
    return (
      s.shortId.toLowerCase().includes(q) ||
      s.userName.toLowerCase().includes(q) ||
      s.username.toLowerCase().includes(q) ||
      s.caption.toLowerCase().includes(q) ||
      s.songTitle.toLowerCase().includes(q)
    );
  });

  const enriched = filtered.map((s) => {
    const exp = Date.now() + 15 * 60 * 1000;
    return {
      ...s,
      videoPreviewUrl: `${s.thumbnailUrl}?sig=${encodeURIComponent(signTempToken(s.id, exp))}`,
    };
  });

  const page = paginateWithCursor(enriched, req.query as Record<string, unknown>, (s) => s.createdAt, 10);
  sendPaginated(res, page.data, {
    ...page.meta,
    kpis: {
      total: activeShorts.length,
      todayDelta: 1,
      posts: activeShorts.length,
      postsToday: 1,
      likes: activeShorts.reduce((s, r) => s + r.likes, 0),
      likesToday: 4210,
      comments: activeShorts.reduce((s, r) => s + r.comments, 0),
      commentsToday: 318,
      reports: activeShorts.reduce((s, r) => s + r.reports, 0),
      reportsToday: 2,
    },
  });
});

adminRouter.patch('/content/shorts/:id', mutationLimit, requirePermission('content:moderate'), (req, res) => {
  const short = adminStore.shorts.find((s) => s.id === req.params.id);
  if (!short) {
    sendError(res, req, 404, 'NOT_FOUND', 'Short video not found.');
    return;
  }
  const status = req.body?.status === 'hidden' ? 'hidden' : 'active';
  const before = { status: short.status };
  short.status = status;
  recordAuditLog({
    actor: req.admin!,
    action: status === 'hidden' ? 'SHORT_HIDDEN' : 'SHORT_RESTORED',
    targetType: 'short',
    targetId: short.shortId,
    req,
    before,
    after: { status },
  });
  res.json(short);
});

adminRouter.delete('/content/shorts/:id', mutationLimit, requirePermission('content:moderate'), (req, res) => {
  const short = adminStore.shorts.find((s) => s.id === req.params.id);
  if (!short) {
    sendError(res, req, 404, 'NOT_FOUND', 'Short video not found.');
    return;
  }
  const reason = String(req.body?.reason || req.query.reason || 'Removed by moderation').trim().slice(0, 200);
  const before = { status: short.status, caption: short.caption };
  short.status = 'deleted';
  short.moderationReason = reason;

  const audit = recordAuditLog({
    actor: req.admin!,
    action: 'SHORT_SOFT_DELETED',
    targetType: 'short',
    targetId: short.shortId,
    req,
    before,
    after: { status: 'deleted', reason },
  });
  res.json({ deleted: true, softDeleted: true, id: short.id, reason, auditId: audit.logId });
});

// Interests & Tags
const interestSchema = z.object({
  name: z.string().trim().min(2).max(40),
  category: z.string().trim().min(2).max(32),
  active: z.boolean().default(true),
});

adminRouter.get('/interests', readLimit, requirePermission('taxonomy:read'), (req, res) => {
  const sorted = [...adminStore.interests].sort((a, b) => b.usageCount - a.usageCount);
  const page = paginateWithCursor(sorted, req.query as Record<string, unknown>, (i) => i.createdAt, 50);
  sendPaginated(res, page.data, {
    ...page.meta,
    kpis: {
      activeCount: sorted.filter((i) => i.active).length,
      inactiveCount: sorted.filter((i) => !i.active).length,
      total: sorted.length,
    },
  });
});

adminRouter.post('/interests', mutationLimit, requirePermission('taxonomy:manage'), (req, res) => {
  const parsed = interestSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, req, 400, 'BAD_REQUEST', 'Invalid interest tag data.');
    return;
  }
  const record = {
    id: `int_${Date.now().toString(36)}`,
    ...parsed.data,
    usageCount: 0,
    usagePercent: 0,
    createdAt: new Date().toISOString(),
  };
  adminStore.interests.push(record);
  const audit = recordAuditLog({
    actor: req.admin!,
    action: 'INTEREST_CREATED',
    targetType: 'interest',
    targetId: record.id,
    req,
    after: parsed.data,
  });
  res.status(201).json({ ...record, auditId: audit.logId });
});

adminRouter.patch('/interests/:id', mutationLimit, requirePermission('taxonomy:manage'), (req, res) => {
  const item = adminStore.interests.find((i) => i.id === req.params.id);
  if (!item) {
    sendError(res, req, 404, 'NOT_FOUND', 'Interest not found.');
    return;
  }
  const parsed = interestSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    sendError(res, req, 400, 'BAD_REQUEST', 'Invalid interest update payload.');
    return;
  }
  const before = { name: item.name, category: item.category, active: item.active };
  Object.assign(item, parsed.data);
  recordAuditLog({
    actor: req.admin!,
    action: 'INTEREST_UPDATED',
    targetType: 'interest',
    targetId: item.id,
    req,
    before,
    after: { name: item.name, category: item.category, active: item.active },
  });
  res.json(item);
});

adminRouter.delete('/interests/:id', mutationLimit, requirePermission('taxonomy:manage'), (req, res) => {
  const idx = adminStore.interests.findIndex((i) => i.id === req.params.id);
  if (idx === -1) {
    sendError(res, req, 404, 'NOT_FOUND', 'Interest not found.');
    return;
  }
  const [removed] = adminStore.interests.splice(idx, 1);
  recordAuditLog({
    actor: req.admin!,
    action: 'INTEREST_DELETED',
    targetType: 'interest',
    targetId: removed.id,
    req,
    before: { name: removed.name },
  });
  res.json({ deleted: true, id: removed.id });
});

// =========================================================================
// D. Live, Meet & Call Records
// =========================================================================
adminRouter.get('/calls/history', readLimit, requirePermission('live_calls:read'), (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const status = String(req.query.status || '').trim();
  const type = String(req.query.type || '').trim();
  const from = typeof req.query.from === 'string' ? req.query.from : undefined;
  const to = typeof req.query.to === 'string' ? req.query.to : undefined;

  const filtered = adminStore.calls.filter((c) => {
    if (status && c.status !== status) return false;
    if (type && c.type !== type) return false;
    if (!inDateRange(c.startedAt, from, to)) return false;
    if (!q) return true;
    return (
      c.historyId.toLowerCase().includes(q) ||
      c.callId.toLowerCase().includes(q) ||
      c.callerName.toLowerCase().includes(q) ||
      c.receiverName.toLowerCase().includes(q)
    );
  });

  const page = paginateWithCursor(filtered, req.query as Record<string, unknown>, (c) => c.startedAt, 10);
  sendPaginated(res, page.data, {
    ...page.meta,
    kpis: {
      total: adminStore.calls.length,
      audio: adminStore.calls.filter((c) => c.type === 'Audio').length,
      video: adminStore.calls.filter((c) => c.type === 'Video').length,
      connected: adminStore.calls.filter((c) => c.status === 'Connected').length,
      missed: adminStore.calls.filter((c) => c.status === 'Missed').length,
      ongoing: adminStore.calls.filter((c) => c.status === 'Ongoing').length,
    },
  });
});

adminRouter.get('/live/active', readLimit, requirePermission('live_calls:read'), (req, res) => {
  const liveRows = adminStore.liveStreams.filter((l) => req.query.includeEnded === 'true' || l.status === 'live');
  const page = paginateWithCursor(liveRows, req.query as Record<string, unknown>, (l) => l.startedAt, 20);
  sendPaginated(res, page.data, {
    ...page.meta,
    kpis: {
      liveCount: adminStore.liveStreams.filter((l) => l.status === 'live').length,
      totalViewers: adminStore.liveStreams.filter((l) => l.status === 'live').reduce((s, l) => s + l.viewers, 0),
      totalGiftCoins: adminStore.liveStreams.reduce((s, l) => s + l.giftsCoins, 0),
    },
  });
});

async function handleTerminateLive(req: Request, res: Response) {
  const streamId = sanitizeId(req.params.streamId);
  if (!streamId) {
    sendError(res, req, 400, 'BAD_REQUEST', 'Valid streamId is required.');
    return;
  }
  const reason = String(req.body?.reason || 'Moderator intervention').trim().slice(0, 200);
  const stream = adminStore.liveStreams.find((s) => s.streamId === streamId || s.id === streamId);
  const before = stream ? { status: stream.status, viewers: stream.viewers } : undefined;
  if (stream) {
    stream.status = 'ended';
    stream.endedAt = new Date().toISOString();
    stream.endReason = reason;
  }

  await publishRealtimeEvent(`live:${streamId}`, 'notification', {
    title: 'Broadcast ended by moderator',
    subtitle: reason,
    category: 'admin',
    terminated: true,
    forceEnded: true,
  });

  const audit = recordAuditLog({
    actor: req.admin!,
    action: 'LIVE_STREAM_TERMINATED',
    targetType: 'live_stream',
    targetId: streamId,
    req,
    before,
    after: { status: 'ended', reason },
  });

  res.json({ terminated: true, ended: true, streamId, auditId: audit.logId });
}

adminRouter.post('/live/:streamId/terminate', mutationLimit, requirePermission('live:force_end'), handleTerminateLive);
adminRouter.post('/live/:streamId/force-end', mutationLimit, requirePermission('live:force_end'), handleTerminateLive);

// =========================================================================
// E. Monetization & Finance (Atomic + Idempotent)
// =========================================================================
const vipPlanSchema = z.object({
  name: z.string().trim().min(2).max(40),
  durationLabel: z.string().trim().min(2).max(32),
  durationMonths: z.number().int().min(0).max(120).default(3),
  priceUsd: z.number().positive().max(10000),
  coinBonus: z.number().int().min(0).max(1000000).default(0),
  description: z.string().trim().min(4).max(180),
  perks: z.array(z.string().max(80)).optional(),
  tone: z.enum(['sky', 'indigo', 'amber', 'violet', 'emerald', 'rose', 'cyan', 'orange', 'slate', 'fuchsia']).default('indigo'),
  active: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

adminRouter.get('/monetization/vip-plans', readLimit, requirePermission('monetization:read'), (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const activeOnly = req.query.active === 'true';
  const filtered = adminStore.vipPlans.filter((p) => {
    if (activeOnly && !p.active) return false;
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
  });

  const totalSold = adminStore.vipPlans.reduce((sum, p) => sum + p.soldCount, 0);
  const totalEarned = Number(adminStore.vipPlans.reduce((sum, p) => sum + p.soldCount * p.priceUsd, 0).toFixed(2));
  const page = paginateWithCursor(filtered, req.query as Record<string, unknown>, (p) => p.createdAt, 50);

  sendPaginated(res, page.data, {
    ...page.meta,
    kpis: { totalSold, soldToday: 84, totalEarned, earnedToday: 2841.5 },
  });
});

adminRouter.post('/monetization/vip-plans', mutationLimit, requirePermission('monetization:manage'), (req, res) => {
  const parsed = vipPlanSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, req, 400, 'BAD_REQUEST', 'Invalid VIP plan payload.');
    return;
  }
  const activeVal = parsed.data.active ?? parsed.data.isActive ?? true;
  const plan = {
    id: `vip_${Date.now().toString(36)}`,
    name: parsed.data.name,
    durationLabel: parsed.data.durationLabel,
    durationMonths: parsed.data.durationMonths,
    priceUsd: parsed.data.priceUsd,
    coinBonus: parsed.data.coinBonus,
    description: parsed.data.description,
    perks: parsed.data.perks,
    tone: parsed.data.tone,
    active: activeVal,
    isActive: activeVal,
    soldCount: 0,
    createdAt: new Date().toISOString(),
  };
  adminStore.vipPlans.unshift(plan);
  recordAuditLog({
    actor: req.admin!,
    action: 'VIP_PLAN_CREATED',
    targetType: 'vip_plan',
    targetId: plan.id,
    req,
    after: { name: plan.name, priceUsd: plan.priceUsd, active: plan.active },
  });
  res.status(201).json(plan);
});

adminRouter.patch('/monetization/vip-plans/:id', mutationLimit, requirePermission('monetization:manage'), (req, res) => {
  const plan = adminStore.vipPlans.find((p) => p.id === req.params.id);
  if (!plan) {
    sendError(res, req, 404, 'NOT_FOUND', 'VIP plan not found.');
    return;
  }
  const parsed = vipPlanSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    sendError(res, req, 400, 'BAD_REQUEST', 'Invalid VIP plan update.');
    return;
  }
  const before = { name: plan.name, priceUsd: plan.priceUsd, active: plan.active };
  Object.assign(plan, parsed.data);
  if (parsed.data.isActive !== undefined) plan.active = parsed.data.isActive;
  plan.isActive = plan.active;
  recordAuditLog({
    actor: req.admin!,
    action: 'VIP_PLAN_UPDATED',
    targetType: 'vip_plan',
    targetId: plan.id,
    req,
    before,
    after: { name: plan.name, priceUsd: plan.priceUsd, active: plan.active },
  });
  res.json(plan);
});

adminRouter.delete('/monetization/vip-plans/:id', mutationLimit, requirePermission('monetization:manage'), (req, res) => {
  const idx = adminStore.vipPlans.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    sendError(res, req, 404, 'NOT_FOUND', 'VIP plan not found.');
    return;
  }
  const [removed] = adminStore.vipPlans.splice(idx, 1);
  recordAuditLog({
    actor: req.admin!,
    action: 'VIP_PLAN_DELETED',
    targetType: 'vip_plan',
    targetId: removed.id,
    req,
    before: { name: removed.name, priceUsd: removed.priceUsd },
  });
  res.json({ deleted: true, id: removed.id });
});

// Coin Plans CRUD
const coinPlanSchema = z.object({
  name: z.string().trim().min(2).max(50),
  coins: z.number().int().positive().max(10_000_000),
  bonusCoins: z.number().int().min(0).max(5_000_000).default(0),
  priceUsd: z.number().positive().max(10_000),
  active: z.boolean().default(true),
});

adminRouter.get('/monetization/coin-plans', readLimit, requirePermission('monetization:read'), (req, res) => {
  const page = paginateWithCursor(adminStore.coinPlans, req.query as Record<string, unknown>, (p) => p.createdAt, 50);
  sendPaginated(res, page.data, {
    ...page.meta,
    kpis: {
      total: adminStore.coinPlans.length,
      active: adminStore.coinPlans.filter((p) => p.active).length,
      totalSold: adminStore.coinPlans.reduce((s, p) => s + p.soldCount, 0),
    },
  });
});

adminRouter.post('/monetization/coin-plans', mutationLimit, requirePermission('monetization:manage'), (req, res) => {
  const parsed = coinPlanSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, req, 400, 'BAD_REQUEST', 'Invalid coin plan payload.');
    return;
  }
  const record = { id: `cn_${Date.now().toString(36)}`, ...parsed.data, soldCount: 0, createdAt: new Date().toISOString() };
  adminStore.coinPlans.push(record);
  recordAuditLog({ actor: req.admin!, action: 'COIN_PLAN_CREATED', targetType: 'coin_plan', targetId: record.id, req, after: parsed.data });
  res.status(201).json(record);
});

adminRouter.patch('/monetization/coin-plans/:id', mutationLimit, requirePermission('monetization:manage'), (req, res) => {
  const plan = adminStore.coinPlans.find((p) => p.id === req.params.id);
  if (!plan) {
    sendError(res, req, 404, 'NOT_FOUND', 'Coin plan not found.');
    return;
  }
  const parsed = coinPlanSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    sendError(res, req, 400, 'BAD_REQUEST', 'Invalid coin plan update.');
    return;
  }
  const before = { name: plan.name, priceUsd: plan.priceUsd, active: plan.active };
  Object.assign(plan, parsed.data);
  recordAuditLog({ actor: req.admin!, action: 'COIN_PLAN_UPDATED', targetType: 'coin_plan', targetId: plan.id, req, before, after: { name: plan.name, priceUsd: plan.priceUsd, active: plan.active } });
  res.json(plan);
});

adminRouter.delete('/monetization/coin-plans/:id', mutationLimit, requirePermission('monetization:manage'), (req, res) => {
  const idx = adminStore.coinPlans.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    sendError(res, req, 404, 'NOT_FOUND', 'Coin plan not found.');
    return;
  }
  const [removed] = adminStore.coinPlans.splice(idx, 1);
  recordAuditLog({ actor: req.admin!, action: 'COIN_PLAN_DELETED', targetType: 'coin_plan', targetId: removed.id, req, before: { name: removed.name } });
  res.json({ deleted: true, id: removed.id });
});

// Gifts CRUD
const giftSchema = z.object({
  name: z.string().trim().min(2).max(40),
  category: z.string().trim().min(2).max(32),
  coinPrice: z.number().int().positive().max(1_000_000),
  active: z.boolean().default(true),
});

adminRouter.get('/monetization/gifts', readLimit, requirePermission('monetization:read'), (req, res) => {
  const page = paginateWithCursor(adminStore.gifts, req.query as Record<string, unknown>, (g) => g.createdAt, 50);
  sendPaginated(res, page.data, {
    ...page.meta,
    kpis: {
      total: adminStore.gifts.length,
      active: adminStore.gifts.filter((g) => g.active).length,
      totalSent: adminStore.gifts.reduce((s, g) => s + g.sentCount, 0),
    },
  });
});

adminRouter.post('/monetization/gifts', mutationLimit, requirePermission('monetization:manage'), (req, res) => {
  const parsed = giftSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, req, 400, 'BAD_REQUEST', 'Invalid gift payload.');
    return;
  }
  const record = { id: `gft_${Date.now().toString(36)}`, ...parsed.data, sentCount: 0, createdAt: new Date().toISOString() };
  adminStore.gifts.push(record);
  recordAuditLog({ actor: req.admin!, action: 'GIFT_CREATED', targetType: 'gift', targetId: record.id, req, after: parsed.data });
  res.status(201).json(record);
});

adminRouter.patch('/monetization/gifts/:id', mutationLimit, requirePermission('monetization:manage'), (req, res) => {
  const gift = adminStore.gifts.find((g) => g.id === req.params.id);
  if (!gift) {
    sendError(res, req, 404, 'NOT_FOUND', 'Gift not found.');
    return;
  }
  const parsed = giftSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    sendError(res, req, 400, 'BAD_REQUEST', 'Invalid gift update.');
    return;
  }
  const before = { name: gift.name, coinPrice: gift.coinPrice, active: gift.active };
  Object.assign(gift, parsed.data);
  recordAuditLog({ actor: req.admin!, action: 'GIFT_UPDATED', targetType: 'gift', targetId: gift.id, req, before, after: { name: gift.name, coinPrice: gift.coinPrice, active: gift.active } });
  res.json(gift);
});

adminRouter.delete('/monetization/gifts/:id', mutationLimit, requirePermission('monetization:manage'), (req, res) => {
  const idx = adminStore.gifts.findIndex((g) => g.id === req.params.id);
  if (idx === -1) {
    sendError(res, req, 404, 'NOT_FOUND', 'Gift not found.');
    return;
  }
  const [removed] = adminStore.gifts.splice(idx, 1);
  recordAuditLog({ actor: req.admin!, action: 'GIFT_DELETED', targetType: 'gift', targetId: removed.id, req, before: { name: removed.name } });
  res.json({ deleted: true, id: removed.id });
});

// Withdraw Requests (Atomic + Idempotent + Auto-Refund on Rejection)
adminRouter.get('/finance/withdrawals', readLimit, requirePermission('withdrawals:approve'), (req, res) => {
  const status = String(req.query.status || '').trim();
  const filtered = adminStore.withdrawals.filter((w) => !status || w.status === status);
  const page = paginateWithCursor(filtered, req.query as Record<string, unknown>, (w) => w.requestedAt, 20);

  sendPaginated(res, page.data, {
    ...page.meta,
    pendingCount: adminStore.withdrawals.filter((w) => w.status === 'pending').length,
    pendingAmountUsd: Number(
      adminStore.withdrawals
        .filter((w) => w.status === 'pending')
        .reduce((s, w) => s + w.amountUsd, 0)
        .toFixed(2)
    ),
  });
});

const withdrawalDecisionSchema = z.object({
  decision: z.enum(['approved', 'rejected']),
  note: z.string().trim().max(240).optional(),
});

adminRouter.post(
  '/finance/withdrawals/:id/decision',
  financeLimit,
  requirePermission('withdrawals:approve'),
  (req, res) => {
    const idemKey = (req.header('Idempotency-Key') || '').trim();
    if (!idemKey || idemKey.length < 8) {
      sendError(res, req, 400, 'BAD_REQUEST', 'A unique Idempotency-Key header is required for financial decisions.');
      return;
    }

    const cached = idempotencyCache.get(idemKey);
    if (cached) {
      res.status(cached.status).json({ ...cached.body, deduplicated: true });
      return;
    }

    const parsed = withdrawalDecisionSchema.safeParse(req.body);
    if (!parsed.success) {
      sendError(res, req, 400, 'BAD_REQUEST', 'Invalid withdrawal decision payload.');
      return;
    }

    const wd = adminStore.withdrawals.find((w) => w.id === req.params.id);
    if (!wd) {
      sendError(res, req, 404, 'NOT_FOUND', 'Withdrawal request not found.');
      return;
    }
    if (wd.status !== 'pending') {
      sendError(res, req, 409, 'CONFLICT', `Withdrawal request already ${wd.status}.`);
      return;
    }

    const before = { status: wd.status, amountUsd: wd.amountUsd };
    wd.status = parsed.data.decision;
    wd.processedAt = new Date().toISOString();
    wd.processedBy = req.admin!.name;
    if (parsed.data.note) wd.note = parsed.data.note;

    // Atomic wallet ledger refund on rejection
    let refundTxId: string | undefined;
    if (parsed.data.decision === 'rejected') {
      const user = adminStore.users.find((u) => u.id === wd.userId);
      const balanceAfter = user ? user.earnedCoins + wd.coins : wd.coins;
      if (user) {
        user.earnedCoins = balanceAfter;
        user.netAmount = Number((user.netAmount + wd.amountUsd).toFixed(2));
      }
      refundTxId = `TX-${Date.now().toString().slice(-5)}`;
      adminStore.walletLedger.unshift({
        id: `wtx_${Date.now().toString(36)}`,
        txId: refundTxId,
        userId: wd.userId,
        userName: wd.userName,
        type: 'refund',
        source: 'withdrawal_rejected_refund',
        coins: wd.coins,
        amountUsd: wd.amountUsd,
        balanceAfter,
        referenceId: wd.requestId,
        createdAt: new Date().toISOString(),
      });
    }

    const audit = recordAuditLog({
      actor: req.admin!,
      action: parsed.data.decision === 'approved' ? 'WITHDRAWAL_APPROVED' : 'WITHDRAWAL_REJECTED',
      targetType: 'withdrawal',
      targetId: wd.requestId,
      idempotencyKey: idemKey,
      req,
      before,
      after: { status: wd.status, note: wd.note, ...(refundTxId ? { refundTxId } : {}) },
    });

    const body = { item: wd, refundTxId, auditId: audit.logId, deduplicated: false };
    idempotencyCache.set(idemKey, { status: 200, body });
    res.json(body);
  }
);

// Wallet Transaction History (Read-only immutable ledger)
adminRouter.get('/history/wallet', readLimit, requirePermission('history:read'), (req, res) => {
  const userId = String(req.query.userId || '').trim();
  const filtered = adminStore.walletLedger.filter((tx) => !userId || tx.userId === userId);
  const page = paginateWithCursor(filtered, req.query as Record<string, unknown>, (tx) => tx.createdAt, 20);
  sendPaginated(res, page.data, {
    ...page.meta,
    kpis: {
      total: adminStore.walletLedger.length,
      refunds: adminStore.walletLedger.filter((t) => t.type === 'refund').length,
      credits: adminStore.walletLedger.filter((t) => t.type === 'credit').length,
      debits: adminStore.walletLedger.filter((t) => t.type === 'debit').length,
    },
  });
});

// =========================================================================
// F. Moderation Reports, Localization, Settings, Audit & Admin Profile
// =========================================================================
adminRouter.get('/reports', readLimit, requirePermission('moderation:manage'), (req, res) => {
  const status = String(req.query.status || '').trim();
  const type = String(req.query.type || '').trim();
  const filtered = adminStore.reports.filter((r) => {
    if (status && r.status !== status) return false;
    if (type && r.targetType !== type) return false;
    return true;
  });
  // Reporter anonymity strictly preserved (no reporter UID/email/IP in response)
  const page = paginateWithCursor(filtered, req.query as Record<string, unknown>, (r) => r.createdAt, 20);
  sendPaginated(res, page.data, {
    ...page.meta,
    kpis: {
      total: adminStore.reports.length,
      pending: adminStore.reports.filter((r) => r.status === 'pending').length,
      resolved: adminStore.reports.filter((r) => r.status === 'resolved').length,
      dismissed: adminStore.reports.filter((r) => r.status === 'dismissed').length,
    },
  });
});

const resolveReportSchema = z.object({
  status: z.enum(['resolved', 'dismissed']),
  actionTaken: z.string().trim().min(2).max(200),
});

adminRouter.post('/reports/:id/resolve', mutationLimit, requirePermission('moderation:manage'), (req, res) => {
  const parsed = resolveReportSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, req, 400, 'BAD_REQUEST', 'Resolution status and actionTaken are required.');
    return;
  }
  const report = adminStore.reports.find((r) => r.id === req.params.id || r.reportId === req.params.id);
  if (!report) {
    sendError(res, req, 404, 'NOT_FOUND', 'Report not found.');
    return;
  }
  const before = { status: report.status };
  report.status = parsed.data.status;
  report.actionTaken = parsed.data.actionTaken;
  report.resolvedBy = req.admin!.name;
  report.resolvedAt = new Date().toISOString();

  const audit = recordAuditLog({
    actor: req.admin!,
    action: parsed.data.status === 'resolved' ? 'REPORT_RESOLVED' : 'REPORT_DISMISSED',
    targetType: 'report',
    targetId: report.reportId,
    req,
    before,
    after: { status: report.status, actionTaken: report.actionTaken },
  });
  res.json({ item: report, auditId: audit.logId });
});

adminRouter.patch('/settings', mutationLimit, requirePermission('settings:manage'), (req, res) => {
  const audit = recordAuditLog({
    actor: req.admin!,
    action: 'SETTINGS_UPDATED',
    targetType: 'settings',
    targetId: 'remote_config',
    req,
    after: typeof req.body === 'object' && req.body ? (req.body as Record<string, unknown>) : {},
  });
  res.json({ updated: true, auditId: audit.logId });
});

// Audit Logs (super_admin = ALL; finance = FINANCE ONLY; moderator/support = 403)
adminRouter.get(
  '/audit-logs',
  readLimit,
  requireAnyPermission(['audit:read_all', 'audit:read_finance']),
  (req, res) => {
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || req.query.pageSize) || 20));
    const q = String(req.query.q || '');
    const actorId = String(req.query.actorId || '');
    const action = String(req.query.action || '');
    const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : undefined;
    const financeOnly = !hasPermission(req.admin!.role, 'audit:read_all');
    res.json(listAuditLogs({ q, actorId, action, cursor, limit, financeOnly }));
  }
);

// Admin Profile (/profile/me + legacy /profile alias)
function getProfileHandler(_req: Request, res: Response) {
  res.json(adminStore.profile);
}
adminRouter.get('/profile/me', readLimit, requirePermission('profile:write'), getProfileHandler);
adminRouter.get('/profile', readLimit, requirePermission('profile:write'), getProfileHandler);

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: z.string().trim().email().optional(),
  avatarUrl: z.string().trim().max(1_200_000).optional(),
  notifyWithdrawals: z.boolean().optional(),
  notifyReports: z.boolean().optional(),
  notifyDailyDigest: z.boolean().optional(),
  notifySecurityAlerts: z.boolean().optional(),
});

function patchProfileHandler(req: Request, res: Response) {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, req, 400, 'BAD_REQUEST', 'Invalid profile update payload.');
    return;
  }
  const safeAvatar = parsed.data.avatarUrl;
  if (safeAvatar) {
    const isAllowedPrefix =
      safeAvatar.startsWith('/src/') ||
      safeAvatar.startsWith('https://') ||
      /^data:image\/(jpeg|jpg|png|gif);base64,/i.test(safeAvatar);
    if (!isAllowedPrefix) {
      sendError(res, req, 400, 'BAD_REQUEST', 'Avatar must be JPG, PNG, or GIF (max 800 KB).');
      return;
    }
    if (safeAvatar.startsWith('data:image/')) {
      const approxBytes = Math.ceil((safeAvatar.length - safeAvatar.indexOf(',') - 1) * 0.75);
      if (approxBytes > 800 * 1024) {
        sendError(res, req, 413, 'PAYLOAD_TOO_LARGE', 'Avatar image exceeds 800 KB limit.');
        return;
      }
    }
  }

  const before = { name: adminStore.profile.name, email: adminStore.profile.email };
  Object.assign(adminStore.profile, parsed.data);
  recordAuditLog({
    actor: req.admin!,
    action: 'ADMIN_PROFILE_UPDATED',
    targetType: 'admin_profile',
    targetId: req.admin!.uid,
    req,
    before,
    after: { name: adminStore.profile.name, email: adminStore.profile.email },
  });
  res.json(adminStore.profile);
}
adminRouter.patch('/profile/me', mutationLimit, requirePermission('profile:write'), patchProfileHandler);
adminRouter.patch('/profile', mutationLimit, requirePermission('profile:write'), patchProfileHandler);

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(6).max(128),
  newPassword: z.string().min(8).max(128),
  confirmPassword: z.string().min(8).max(128),
});

function changePasswordHandler(req: Request, res: Response) {
  const parsed = passwordChangeSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, req, 400, 'BAD_REQUEST', 'Password must be at least 8 characters.');
    return;
  }
  if (parsed.data.newPassword !== parsed.data.confirmPassword) {
    sendError(res, req, 400, 'BAD_REQUEST', 'New passwords do not match.');
    return;
  }
  // Enforce recent auth check (15 minutes) in production
  if (serverEnv.isProduction && (!req.admin?.authTime || Date.now() - req.admin.authTime > 15 * 60 * 1000)) {
    sendError(res, req, 401, 'UNAUTHORIZED', 'Recent authentication required to change password.');
    return;
  }

  const existing = adminPasswordHashes.get(req.admin!.uid);
  if (existing) {
    const checkHash = crypto.scryptSync(parsed.data.currentPassword, existing.salt, 32);
    const storedHash = Buffer.from(existing.hashHex, 'hex');
    if (checkHash.length !== storedHash.length || !crypto.timingSafeEqual(checkHash, storedHash)) {
      sendError(res, req, 401, 'UNAUTHORIZED', 'Current password verification failed.');
      return;
    }
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const nextHash = crypto.scryptSync(parsed.data.newPassword, salt, 32).toString('hex');
  adminPasswordHashes.set(req.admin!.uid, { salt, hashHex: nextHash });

  const audit = recordAuditLog({
    actor: req.admin!,
    action: 'ADMIN_PASSWORD_CHANGED',
    targetType: 'admin_profile',
    targetId: req.admin!.uid,
    req,
    after: { reauthenticated: true },
  });
  res.json({ updated: true, auditId: audit.logId, updatedAt: new Date().toISOString() });
}
adminRouter.post('/profile/change-password', mutationLimit, requirePermission('profile:write'), changePasswordHandler);
adminRouter.post('/profile/password', mutationLimit, requirePermission('profile:write'), changePasswordHandler);
