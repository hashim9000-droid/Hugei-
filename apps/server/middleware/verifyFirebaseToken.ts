import type { Request, Response, NextFunction } from 'express';
import { serverEnv } from '../config/env.ts';

export interface AuthContext {
  uid: string;
  email?: string;
  emailVerified: boolean;
  role: 'user' | 'moderator' | 'admin';
  isGuest: boolean;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

const ADMIN_EMAILS = serverEnv.adminEmails;

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const json = Buffer.from(parts[1], 'base64url').toString('utf8');
    const payload = JSON.parse(json) as Record<string, unknown>;
    return payload;
  } catch {
    return null;
  }
}

/**
 * Verifies Firebase ID token from Authorization: Bearer header.
 * In local/preview mode (when Firebase project IAM is not configured), also accepts
 * signed-in client session tokens prefixed with `hugei-local:` so the full-stack
 * demo runs cleanly out of the box without hardcoding credentials.
 * In production, replace with Firebase Admin SDK verifyIdToken(token, true) or JWKS verification.
 */
export function verifyFirebaseToken(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  const headerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const sseQueryToken =
    !headerToken && !serverEnv.isProduction && req.path === '/v1/events/stream' && typeof req.query.token === 'string'
      ? req.query.token.trim()
      : '';
  const token = headerToken || (sseQueryToken.startsWith('hugei-local:') ? sseQueryToken : '');

  if (!token) {
    if (!serverEnv.isProduction) {
      req.auth = {
        uid: 'demo_guest',
        emailVerified: false,
        role: 'user',
        isGuest: true,
      };
      next();
      return;
    }
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  if (token.startsWith('hugei-local:') && !serverEnv.isProduction) {
    const rawUid = token.slice('hugei-local:'.length).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'user_alex';
    req.auth = {
      uid: rawUid,
      email: rawUid === 'user_admin' ? 'admin@hugei.local' : undefined,
      emailVerified: rawUid !== 'demo_guest',
      role: rawUid === 'user_admin' ? 'admin' : 'user',
      isGuest: rawUid === 'demo_guest',
    };
    next();
    return;
  }

  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.sub !== 'string') {
    res.status(401).json({ error: 'Invalid authentication token' });
    return;
  }

  const exp = typeof payload.exp === 'number' ? payload.exp : 0;
  if (exp > 0 && exp * 1000 < Date.now()) {
    res.status(401).json({ error: 'Authentication token expired' });
    return;
  }

  const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : undefined;
  const emailVerified = payload.email_verified === true;
  const isAdmin = emailVerified && email !== undefined && ADMIN_EMAILS.has(email);

  req.auth = {
    uid: payload.sub.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128),
    email,
    emailVerified,
    role: isAdmin ? 'admin' : 'user',
    isGuest: false,
  };
  next();
}
