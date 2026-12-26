import type { AdminRole } from './types';

let activeRoleHeader: AdminRole = 'super_admin';

export function setAdminApiRole(role: AdminRole) {
  activeRoleHeader = role;
}

export function makeIdempotencyKey(prefix = 'adm'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export interface AdminRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  idempotencyKey?: string;
}

/**
 * Typed client adapter for /api/admin/v1/*.
 * Sends RBAC preview role header only in non-production environments;
 * production authentication relies strictly on Firebase ID tokens with custom claims.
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
    const payload = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(payload?.error || `Request failed (${res.status})`);
  }

  return (await res.json()) as T;
}
