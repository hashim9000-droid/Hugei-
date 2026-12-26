import type { Request, Response, NextFunction } from 'express';

export function requireRole(allowed: Array<'user' | 'moderator' | 'admin'>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const role = req.auth?.role;
    if (!role || !allowed.includes(role)) {
      res.status(403).json({ error: 'Insufficient permissions' });
      return;
    }
    next();
  };
}

export function requireNonGuest(req: Request, res: Response, next: NextFunction): void {
  if (!req.auth || req.auth.isGuest) {
    res.status(403).json({ error: 'Please sign in with an account to perform this action.' });
    return;
  }
  next();
}
