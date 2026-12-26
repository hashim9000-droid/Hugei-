import crypto from 'crypto';
import type { Request, Response } from 'express';

export type AdminErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'PAYLOAD_TOO_LARGE'
  | 'INTERNAL_ERROR';

export function getRequestId(req: Request): string {
  const existing = (req as Request & { requestId?: string }).requestId;
  if (existing) return existing;
  const headerId = req.header('X-Request-Id')?.trim();
  const id =
    headerId && /^[a-zA-Z0-9_-]{4,64}$/.test(headerId)
      ? headerId
      : `req_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
  (req as Request & { requestId?: string }).requestId = id;
  return id;
}

export function sendError(
  res: Response,
  req: Request,
  status: number,
  code: AdminErrorCode,
  message: string,
  extra?: Record<string, unknown>
): void {
  const requestId = getRequestId(req);
  res.setHeader('X-Request-Id', requestId);
  res.status(status).json({
    error: {
      code,
      message,
      requestId,
      ...(extra || {}),
    },
  });
}

export interface CursorPayload {
  createdAt: string;
  id: string;
  offset?: number;
}

export function encodeCursor(payload: CursorPayload): string {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

export function decodeCursor(raw: unknown): CursorPayload | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  const trimmed = raw.trim();
  // Legacy numeric offset support
  if (/^\d+$/.test(trimmed)) {
    return { createdAt: '', id: '', offset: Math.max(0, Number.parseInt(trimmed, 10) || 0) };
  }
  try {
    const decoded = JSON.parse(Buffer.from(trimmed, 'base64url').toString('utf8')) as Partial<CursorPayload>;
    if (decoded && typeof decoded === 'object' && typeof decoded.id === 'string') {
      return {
        createdAt: typeof decoded.createdAt === 'string' ? decoded.createdAt : '',
        id: decoded.id,
        offset: typeof decoded.offset === 'number' ? decoded.offset : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function paginateWithCursor<T extends { id: string }>(
  rows: T[],
  query: Record<string, unknown>,
  getCreatedAt: (item: T) => string,
  defaultLimit = 10
): {
  data: T[];
  meta: {
    limit: number;
    nextCursor: string | null;
    hasMore: boolean;
    total: number;
  };
} {
  const limit = Math.min(50, Math.max(1, Number(query.limit || query.pageSize) || defaultLimit));
  const decoded = decodeCursor(query.cursor);

  let startIndex = 0;
  if (decoded) {
    if (typeof decoded.offset === 'number') {
      startIndex = Math.max(0, decoded.offset);
    } else if (decoded.id) {
      const idx = rows.findIndex((r) => r.id === decoded.id);
      if (idx !== -1) {
        startIndex = idx + 1;
      }
    }
  }

  const slice = rows.slice(startIndex, startIndex + limit);
  const hasMore = startIndex + limit < rows.length;
  const last = slice[slice.length - 1];
  const nextCursor =
    hasMore && last
      ? encodeCursor({
          createdAt: getCreatedAt(last),
          id: last.id,
          offset: startIndex + limit,
        })
      : null;

  return {
    data: slice,
    meta: {
      limit,
      nextCursor,
      hasMore,
      total: rows.length,
    },
  };
}

export function sendPaginated<T>(
  res: Response,
  data: T[],
  meta: {
    limit: number;
    nextCursor: string | null;
    hasMore: boolean;
    total?: number;
    kpis?: Record<string, unknown>;
    scope?: string;
    pendingCount?: number;
    pendingAmountUsd?: number;
  }
): void {
  res.json({ data, meta });
}
