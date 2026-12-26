import type { Request, Response, NextFunction } from 'express';

interface Bucket {
  tokens: number;
  lastRefill: number;
}

const buckets = new Map<string, Bucket>();

// Periodic cleanup to keep memory bounded
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
const timer = setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets.entries()) {
    if (now - bucket.lastRefill > 10 * 60 * 1000) {
      buckets.delete(key);
    }
  }
}, CLEANUP_INTERVAL_MS);
timer.unref?.();

/**
 * Token-bucket rate limiter keyed by authenticated user ID + client IP.
 * Stateless interface designed to drop in a Redis Cluster Lua script in distributed production.
 */
export function rateLimit(options: { capacity: number; refillPerMinute: number; scope: string }) {
  const refillPerMs = options.refillPerMinute / 60000;

  return (req: Request, res: Response, next: NextFunction): void => {
    const uid = req.auth?.uid || 'anon';
    const ip = (req.headers['x-forwarded-for']?.toString().split(',')[0] || req.socket.remoteAddress || '0.0.0.0').trim();
    const key = `${options.scope}:${uid}:${ip}`;
    const now = Date.now();

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { tokens: options.capacity, lastRefill: now };
      buckets.set(key, bucket);
    } else {
      const elapsed = Math.max(0, now - bucket.lastRefill);
      bucket.tokens = Math.min(options.capacity, bucket.tokens + elapsed * refillPerMs);
      bucket.lastRefill = now;
    }

    if (bucket.tokens < 1) {
      const retryAfterSec = Math.ceil((1 - bucket.tokens) / (refillPerMs * 1000));
      res.setHeader('Retry-After', String(Math.max(1, retryAfterSec)));
      res.status(429).json({
        error: 'Rate limit exceeded. Please try again shortly.',
        retryAfterSec: Math.max(1, retryAfterSec),
      });
      return;
    }

    bucket.tokens -= 1;
    next();
  };
}
