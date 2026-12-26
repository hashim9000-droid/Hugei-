import crypto from 'crypto';
import type { Request } from 'express';
import type { AdminPrincipal, AuditLogEntry } from './types.ts';

const MAX_AUDIT_LOGS = 2000;
const auditLogs: AuditLogEntry[] = [
  {
    id: 'aud_init_01',
    actorUid: 'admin_root',
    actorName: 'Hashim Neama',
    actorRole: 'super_admin',
    action: 'vip_plan.price_verified',
    targetType: 'vip_plan',
    targetId: 'vip_gold',
    ip: '10.0.1.14',
    before: { priceUsd: 24.99 },
    after: { priceUsd: 24.99, active: true },
    createdAt: new Date(Date.now() - 1000 * 60 * 48).toISOString(),
  },
  {
    id: 'aud_init_02',
    actorUid: 'admin_mod_01',
    actorName: 'Lina Tariq',
    actorRole: 'moderator',
    action: 'post.reviewed',
    targetType: 'post',
    targetId: 'PST-98412',
    ip: '10.0.1.22',
    before: { status: 'active', reports: 4 },
    after: { status: 'hidden' },
    createdAt: new Date(Date.now() - 1000 * 60 * 92).toISOString(),
  },
  {
    id: 'aud_init_03',
    actorUid: 'admin_fin_01',
    actorName: 'Omar Haddad',
    actorRole: 'finance',
    action: 'withdrawal.approved',
    targetType: 'withdrawal',
    targetId: 'WD-4018',
    ip: '10.0.1.31',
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
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
}): AuditLogEntry {
  const entry: AuditLogEntry = {
    id: `aud_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    actorUid: params.actor.uid,
    actorName: params.actor.name,
    actorRole: params.actor.role,
    action: params.action,
    targetType: params.targetType,
    targetId: params.targetId,
    ip: getClientIp(params.req),
    before: params.before,
    after: params.after,
    createdAt: new Date().toISOString(),
  };

  auditLogs.unshift(entry);
  if (auditLogs.length > MAX_AUDIT_LOGS) {
    auditLogs.length = MAX_AUDIT_LOGS;
  }
  return entry;
}

export function listAuditLogs(params: {
  q?: string;
  action?: string;
  limit: number;
  offset: number;
  financeOnly?: boolean;
}) {
  const query = (params.q || '').trim().toLowerCase();
  const actionFilter = (params.action || '').trim().toLowerCase();

  const filtered = auditLogs.filter((entry) => {
    if (params.financeOnly) {
      const isFinanceTarget = FINANCE_TARGET_TYPES.has(entry.targetType);
      const isFinanceAction =
        entry.action.startsWith('withdrawal.') ||
        entry.action.startsWith('vip_plan.') ||
        entry.action.startsWith('analytics.export') ||
        entry.action.startsWith('currency.') ||
        entry.action.startsWith('payment_method.') ||
        entry.action === 'user.pii_revealed_bank';
      if (!isFinanceTarget && !isFinanceAction) return false;
    }
    if (actionFilter && !entry.action.toLowerCase().includes(actionFilter)) return false;
    if (!query) return true;
    return (
      entry.actorName.toLowerCase().includes(query) ||
      entry.action.toLowerCase().includes(query) ||
      entry.targetId.toLowerCase().includes(query) ||
      entry.targetType.toLowerCase().includes(query)
    );
  });

  const slice = filtered.slice(params.offset, params.offset + params.limit);
  const nextOffset = params.offset + params.limit;
  return {
    items: slice,
    total: filtered.length,
    scope: params.financeOnly ? 'finance_only' : 'all',
    nextCursor: nextOffset < filtered.length ? String(nextOffset) : null,
  };
}
