import crypto from 'crypto';
import type { Request } from 'express';
import type { AdminPrincipal, AuditLogEntry } from './types.ts';
import { decodeCursor, encodeCursor } from './envelope.ts';

const MAX_AUDIT_LOGS = 2000;
const auditLogs: AuditLogEntry[] = [
  {
    logId: 'aud_init_01',
    id: 'aud_init_01',
    actorId: 'admin_root',
    actorName: 'Hashim Neama',
    actorRole: 'super_admin',
    action: 'VIP_PLAN_PRICE_VERIFIED',
    targetType: 'vip_plan',
    targetId: 'vip_gold',
    ip: '10.0.1.14',
    userAgent: 'HUGEI-Admin/1.0',
    before: { priceUsd: 24.99 },
    after: { priceUsd: 24.99, active: true },
    createdAt: new Date(Date.now() - 1000 * 60 * 48).toISOString(),
  },
  {
    logId: 'aud_init_02',
    id: 'aud_init_02',
    actorId: 'admin_mod_01',
    actorName: 'Lina Tariq',
    actorRole: 'moderator',
    action: 'POST_REVIEWED',
    targetType: 'post',
    targetId: 'PST-98412',
    ip: '10.0.1.22',
    userAgent: 'HUGEI-Admin/1.0',
    before: { status: 'active', reports: 4 },
    after: { status: 'hidden' },
    createdAt: new Date(Date.now() - 1000 * 60 * 92).toISOString(),
  },
  {
    logId: 'aud_init_03',
    id: 'aud_init_03',
    actorId: 'admin_fin_01',
    actorName: 'Omar Haddad',
    actorRole: 'finance',
    action: 'WITHDRAWAL_APPROVED',
    targetType: 'withdrawal',
    targetId: 'WD-4018',
    idempotencyKey: 'idem_wd_4018_seed',
    ip: '10.0.1.31',
    userAgent: 'HUGEI-Admin/1.0',
    before: { status: 'pending', amountUsd: 340 },
    after: { status: 'approved', amountUsd: 340 },
    createdAt: new Date(Date.now() - 1000 * 60 * 175).toISOString(),
  },
];

export function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  const raw = Array.isArray(fwd) ? fwd[0] : fwd?.split(',')[0];
  return (raw || req.socket.remoteAddress || '0.0.0.0').trim().slice(0, 64);
}

export function getUserAgent(req: Request): string {
  return String(req.headers['user-agent'] || 'Unknown').slice(0, 200);
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '***';
  const visible = local.length <= 2 ? local[0] : local.slice(0, 2);
  return `${visible}***@${domain}`;
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\s+/g, '');
  if (digits.length <= 4) return '****';
  return `${digits.slice(0, 3)}••••${digits.slice(-2)}`;
}

export function maskBank(account: string): string {
  const clean = account.trim();
  if (clean.length <= 4) return '••••';
  return `${clean.slice(0, 4)} •••• •••• ${clean.slice(-4)}`;
}

const FINANCE_TARGET_TYPES = new Set([
  'withdrawal',
  'vip_plan',
  'coin_plan',
  'gift',
  'subscription',
  'currency',
  'payment_method',
  'wallet',
  'analytics',
]);

export function recordAuditLog(params: {
  actor: AdminPrincipal;
  action: string;
  targetType: string;
  targetId: string;
  req: Request;
  idempotencyKey?: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
}): AuditLogEntry {
  const logId = `aud_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
  const entry: AuditLogEntry = {
    logId,
    id: logId,
    actorId: params.actor.uid,
    actorName: params.actor.name,
    actorRole: params.actor.role,
    action: params.action,
    targetType: params.targetType,
    targetId: params.targetId,
    ...(params.idempotencyKey ? { idempotencyKey: params.idempotencyKey } : {}),
    before: params.before,
    after: params.after,
    ip: getClientIp(params.req),
    userAgent: getUserAgent(params.req),
    createdAt: new Date().toISOString(),
  };

  // Immutable append-only prepend (freeze entry to prevent mutation)
  auditLogs.unshift(Object.freeze(entry));
  if (auditLogs.length > MAX_AUDIT_LOGS) {
    auditLogs.length = MAX_AUDIT_LOGS;
  }
  return entry;
}

export function listAuditLogs(params: {
  q?: string;
  actorId?: string;
  action?: string;
  cursor?: string;
  limit: number;
  financeOnly?: boolean;
}) {
  const query = (params.q || '').trim().toLowerCase();
  const actorFilter = (params.actorId || '').trim().toLowerCase();
  const actionFilter = (params.action || '').trim().toLowerCase();

  const filtered = auditLogs.filter((entry) => {
    if (params.financeOnly) {
      const upperAction = entry.action.toUpperCase();
      const isFinanceTarget = FINANCE_TARGET_TYPES.has(entry.targetType);
      const isFinanceAction =
        upperAction.startsWith('WITHDRAWAL_') ||
        upperAction.startsWith('VIP_PLAN_') ||
        upperAction.startsWith('COIN_PLAN_') ||
        upperAction.startsWith('GIFT_') ||
        upperAction.startsWith('ANALYTICS_EXPORT') ||
        upperAction === 'USER_PII_REVEALED_BANK';
      if (!isFinanceTarget && !isFinanceAction) return false;
    }
    if (actorFilter && !entry.actorId.toLowerCase().includes(actorFilter) && !entry.actorName.toLowerCase().includes(actorFilter)) {
      return false;
    }
    if (actionFilter && !entry.action.toLowerCase().includes(actionFilter)) return false;
    if (!query) return true;
    return (
      entry.logId.toLowerCase().includes(query) ||
      entry.actorId.toLowerCase().includes(query) ||
      entry.actorName.toLowerCase().includes(query) ||
      entry.action.toLowerCase().includes(query) ||
      entry.targetId.toLowerCase().includes(query) ||
      entry.targetType.toLowerCase().includes(query)
    );
  });

  const decoded = decodeCursor(params.cursor);
  let startIndex = 0;
  if (decoded) {
    if (typeof decoded.offset === 'number') {
      startIndex = Math.max(0, decoded.offset);
    } else if (decoded.id) {
      const idx = filtered.findIndex((e) => e.logId === decoded.id);
      if (idx !== -1) startIndex = idx + 1;
    }
  }

  const slice = filtered.slice(startIndex, startIndex + params.limit);
  const hasMore = startIndex + params.limit < filtered.length;
  const last = slice[slice.length - 1];
  const nextCursor =
    hasMore && last
      ? encodeCursor({ createdAt: last.createdAt, id: last.logId, offset: startIndex + params.limit })
      : null;

  return {
    data: slice,
    meta: {
      limit: params.limit,
      nextCursor,
      hasMore,
      total: filtered.length,
      scope: params.financeOnly ? 'finance_only' : 'all',
    },
  };
}
