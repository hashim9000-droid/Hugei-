import type { AdminRole } from './types';

let activeRoleHeader: AdminRole = 'super_admin';

export function setAdminApiRole(role: AdminRole) {
  activeRoleHeader = role;
}

export function makeIdempotencyKey(prefix = 'idem'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export interface CursorEnvelope<T, TKpis = Record<string, number>> {
  data: T[];
  meta: {
    limit: number;
    nextCursor: string | null;
    hasMore: boolean;
    total?: number;
    kpis?: TKpis;
    scope?: 'all' | 'finance_only';
    pendingCount?: number;
    pendingAmountUsd?: number;
  };
}

export class AdminApiError extends Error {
  code: string;
  requestId?: string;
  status: number;

  constructor(message: string, status: number, code = 'ERROR', requestId?: string) {
    super(requestId ? `${message} (${requestId})` : message);
    this.name = 'AdminApiError';
    this.code = code;
    this.requestId = requestId;
    this.status = status;
  }
}

export interface AdminRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  idempotencyKey?: string;
}

/**
 * Typed client adapter for /api/admin/v1/*.
 * Supports Cursor Pagination Envelope ({ data, meta }) and Standard Error Envelope ({ error: { code, message, requestId } }).
 */
export async function adminApi<T>(path: string, options: AdminRequestOptions = {}): Promise<T> {
  const res = await fetch(`/api/admin/v1${path}`, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Preview-Role': activeRoleHeader,
      ...(options.idempotencyKey ? { 'Idempotency-Key': options.idempotencyKey } : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!res.ok) {
    const payload = await res.json().catch(() => null);
    const errObj = payload?.error;
    if (errObj && typeof errObj === 'object' && typeof errObj.message === 'string') {
      throw new AdminApiError(errObj.message, res.status, errObj.code || 'ERROR', errObj.requestId);
    }
    throw new AdminApiError(
      typeof errObj === 'string' ? errObj : res.statusText || `Request failed (${res.status})`,
      res.status
    );
  }

  return (await res.json()) as T;
}
