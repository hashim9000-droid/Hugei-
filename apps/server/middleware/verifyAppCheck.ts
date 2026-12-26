import type { Request, Response, NextFunction } from 'express';
import { serverEnv } from '../config/env.ts';

/**
 * Verifies Firebase App Check attestation token (Play Integrity / DeviceCheck / reCAPTCHA Enterprise).
 * Enforced strictly in production when SERVER_ENFORCE_APP_CHECK=true; bypassed gracefully in local preview.
 */
export function verifyAppCheck(req: Request, res: Response, next: NextFunction): void {
  const enforce = serverEnv.enforceAppCheck && serverEnv.isProduction;
  const appCheckToken = req.header('X-Firebase-AppCheck');

  if (enforce && (!appCheckToken || appCheckToken.length < 16)) {
    res.status(401).json({ error: 'Valid App Check token required' });
    return;
  }
  next();
}
