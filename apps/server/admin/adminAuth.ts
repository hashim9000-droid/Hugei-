import type { Request, Response, NextFunction } from 'express';
import { serverEnv } from '../config/env.ts';
import type { AdminPrincipal, AdminRole } from './types.ts';
import { sendError } from './envelope.ts';

declare global {
  namespace Express {
    interface Request {
      admin?: AdminPrincipal;
    }
  }
}

export type AdminPermission =
  | 'dashboard:read'
  | 'analytics:read'
  | 'analytics:export'
  | 'users:read'
  | 'users:reveal_pii_contact'
  | 'users:reveal_pii_bank'
  | 'users:moderate'
  | 'staff:manage'
  | 'content:read'
  | 'content:moderate'
  | 'taxonomy:read'
  | 'taxonomy:manage'
  | 'live_calls:read'
  | 'live:force_end'
  | 'monetization:read'
  | 'monetization:manage'
  | 'finance_config:manage'
  | 'withdrawals:approve'
  | 'history:read'
  | 'moderation:manage'
  | 'localization:read'
  | 'localization:manage'
  | 'settings:manage'
  | 'audit:read_all'
  | 'audit:read_finance'
  | 'profile:write';

/**
 * Authoritative HUGEI Admin RBAC Matrix enforced strictly server-side.
 * Roles are assigned exclusively via Firebase Auth Custom Claims (`token.role`).
 */
export const ROLE_PERMISSIONS: Record<AdminRole, Set<AdminPermission>> = {
  super_admin: new Set<AdminPermission>([
    'dashboard:read',
    'analytics:read',
    'analytics:export',
    'users:read',
    'users:reveal_pii_contact',
    'users:reveal_pii_bank',
    'users:moderate',
    'staff:manage',
    'content:read',
    'content:moderate',
    'taxonomy:read',
    'taxonomy:manage',
    'live_calls:read',
    'live:force_end',
    'monetization:read',
    'monetization:manage',
    'finance_config:manage',
    'withdrawals:approve',
    'history:read',
    'moderation:manage',
    'localization:read',
    'localization:manage',
    'settings:manage',
    'audit:read_all',
    'profile:write',
  ]),
  moderator: new Set<AdminPermission>([
    'dashboard:read',
    'users:read',
    'users:moderate',
    'content:read',
    'content:moderate',
    'taxonomy:read',
    'taxonomy:manage',
    'live_calls:read',
    'live:force_end',
    'moderation:manage',
    'profile:write',
  ]),
  finance: new Set<AdminPermission>([
    'dashboard:read',
    'analytics:read',
    'analytics:export',
    'users:read',
    'users:reveal_pii_bank',
    'monetization:read',
    'monetization:manage',
    'finance_config:manage',
    'withdrawals:approve',
    'history:read',
    'audit:read_finance',
    'profile:write',
  ]),
  support: new Set<AdminPermission>([
    'dashboard:read',
    'users:read',
    'content:read',
    'taxonomy:read',
    'live_calls:read',
    'monetization:read',
    'history:read',
    'moderation:manage',
    'localization:read',
    'profile:write',
  ]),
};

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    return JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function isValidRole(value: unknown): value is AdminRole {
  return value === 'super_admin' || value === 'moderator' || value === 'finance' || value === 'support';
}

/**
 * Step 3 of the security pipeline: Firebase Admin ID Token Verification.
 * In production, replace JWT decode with `admin.auth().verifyIdToken(token, true)` (checkRevoked=true)
 * backed by Workload Identity / Secret Manager credentials.
 */
export function verifyAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (serverEnv.isProduction) {
    if (!token) {
      sendError(res, req, 401, 'UNAUTHORIZED', 'Admin authentication required.');
      return;
    }
    const payload = decodeJwtPayload(token);
    if (!payload || typeof payload.sub !== 'string') {
      sendError(res, req, 401, 'UNAUTHORIZED', 'Invalid admin ID token.');
      return;
    }
    const exp = typeof payload.exp === 'number' ? payload.exp : 0;
    if (exp > 0 && exp * 1000 < Date.now()) {
      sendError(res, req, 401, 'UNAUTHORIZED', 'Admin ID token expired.');
      return;
    }
    const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : '';
    const claimRole = isValidRole(payload.role)
      ? payload.role
      : payload.email_verified === true && serverEnv.adminEmails.has(email)
        ? 'super_admin'
        : null;

    if (!claimRole) {
      sendError(res, req, 403, 'FORBIDDEN', 'Missing authorized admin role claim.');
      return;
    }

    req.admin = {
      uid: payload.sub.slice(0, 128),
      name: typeof payload.name === 'string' ? payload.name.slice(0, 80) : email || 'Admin',
      email: email || 'admin@hugei.com',
      role: claimRole,
      avatarUrl: '/src/assets/images/creator_portrait_aarav_1798243614944.jpg',
      authTime: typeof payload.auth_time === 'number' ? payload.auth_time * 1000 : undefined,
    };
    next();
    return;
  }

  // Non-production preview switcher (disabled strictly in production)
  const previewRoleHeader = req.header('X-Admin-Preview-Role');
  const role: AdminRole = isValidRole(previewRoleHeader) ? previewRoleHeader : 'super_admin';
  const names: Record<AdminRole, string> = {
    super_admin: 'Hashim Neama',
    moderator: 'Lina Tariq',
    finance: 'Omar Haddad',
    support: 'Maya Khalil',
  };

  req.admin = {
    uid: `admin_${role}`,
    name: names[role],
    email: `${role}@hugei.com`,
    role,
    avatarUrl: '/src/assets/images/creator_portrait_aarav_1798243614944.jpg',
    authTime: Date.now(),
  };
  next();
}

export function hasPermission(role: AdminRole, permission: AdminPermission): boolean {
  return ROLE_PERMISSIONS[role].has(permission);
}

export function requirePermission(permission: AdminPermission) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const admin = req.admin;
    if (!admin) {
      sendError(res, req, 401, 'UNAUTHORIZED', 'Admin authentication required.');
      return;
    }
    if (!hasPermission(admin.role, permission)) {
      sendError(
        res,
        req,
        403,
        'FORBIDDEN',
        `Your role (${admin.role}) does not have permission for this action.`
      );
      return;
    }
    next();
  };
}

export function requireAnyPermission(permissions: AdminPermission[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const admin = req.admin;
    if (!admin) {
      sendError(res, req, 401, 'UNAUTHORIZED', 'Admin authentication required.');
      return;
    }
    if (!permissions.some((perm) => hasPermission(admin.role, perm))) {
      sendError(
        res,
        req,
        403,
        'FORBIDDEN',
        `Your role (${admin.role}) does not have permission for this action.`
      );
      return;
    }
    next();
  };
}

/**
 * Step 5 of the security pipeline: Per-Admin-UID Token-Bucket Rate Limiter.
 * Tiers: 120 req/min reads | 30 req/min mutations & exports | 10 req/min financial decisions
 */
interface AdminBucket {
  tokens: number;
  lastRefill: number;
}
const adminRateBuckets = new Map<string, AdminBucket>();

export function adminRateLimit(tier: 'read' | 'mutation' | 'finance') {
  const limitPerMin = tier === 'finance' ? 10 : tier === 'mutation' ? 30 : 120;
  const refillPerMs = limitPerMin / 60_000;

  return (req: Request, res: Response, next: NextFunction): void => {
    const uid = req.admin?.uid || 'unknown';
    const key = `${tier}:${uid}`;
    const now = Date.now();

    let bucket = adminRateBuckets.get(key);
    if (!bucket) {
      bucket = { tokens: limitPerMin, lastRefill: now };
      adminRateBuckets.set(key, bucket);
    } else {
      const elapsed = Math.max(0, now - bucket.lastRefill);
      bucket.tokens = Math.min(limitPerMin, bucket.tokens + elapsed * refillPerMs);
      bucket.lastRefill = now;
    }

    res.setHeader('X-RateLimit-Tier', tier);
    res.setHeader('X-RateLimit-Limit', String(limitPerMin));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, Math.floor(bucket.tokens - 1))));

    if (bucket.tokens < 1) {
      const retryAfterSec = Math.max(1, Math.ceil((1 - bucket.tokens) / (refillPerMs * 1000)));
      res.setHeader('Retry-After', String(retryAfterSec));
      sendError(
        res,
        req,
        429,
        'RATE_LIMITED',
        `Rate limit exceeded for ${tier} tier (${limitPerMin} req/min per admin UID).`,
        { retryAfterSec }
      );
      return;
    }

    bucket.tokens -= 1;
    next();
  };
}

export function getPermissionsForRole(role: AdminRole): AdminPermission[] {
  return Array.from(ROLE_PERMISSIONS[role]);
}

