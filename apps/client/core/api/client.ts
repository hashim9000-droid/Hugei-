import { apiCache } from '../cache/lru';
import { clientEnv } from '../config/env';

const API_BASE = clientEnv.apiBaseUrl;
const inFlightRequests = new Map<string, Promise<unknown>>();

let currentAuthToken = 'hugei-local:user_alex';

export function setClientAuthToken(token: string) {
  currentAuthToken = token;
}

export function createIdempotencyKey(prefix = 'gift'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface ApiOptions {
  method?: 'GET' | 'POST' | 'DELETE' | 'PATCH';
  body?: unknown;
  headers?: Record<string, string>;
  cacheKey?: string;
  cacheTtlMs?: number;
  retries?: number;
  signal?: AbortSignal;
}

/**
 * Stateless API adapter with:
 * - Request deduplication
 * - Bounded LRU caching
 * - Exponential backoff with jitter
 * - Cancellation via AbortSignal
 */
export async function apiRequest<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const method = options.method || 'GET';
  const cacheKey = method === 'GET' ? options.cacheKey || path : null;

  if (cacheKey) {
    const cached = apiCache.get(cacheKey);
    if (cached !== undefined) return cached as T;
  }

  const dedupeKey = `${method}:${path}:${options.body ? JSON.stringify(options.body) : ''}`;
  if (method === 'GET' && inFlightRequests.has(dedupeKey)) {
    return inFlightRequests.get(dedupeKey) as Promise<T>;
  }

  const execute = async (): Promise<T> => {
    const maxRetries = options.retries ?? (method === 'GET' ? 2 : 0);
    let lastError: unknown;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await fetch(`${API_BASE}${path}`, {
          method,
          signal: options.signal,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${currentAuthToken}`,
            ...(options.headers || {}),
          },
          body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        });

        if (!response.ok) {
          const errPayload = await response.json().catch(() => ({ error: response.statusText }));
          const message =
            typeof errPayload?.error === 'string'
              ? errPayload.error
              : typeof errPayload?.error?.message === 'string'
                ? errPayload.error.message
                : `HTTP ${response.status}`;
          const err = new Error(message) as Error & { status?: number; nonRetryable?: boolean };
          err.status = response.status;
          if (response.status >= 500 && attempt < maxRetries) {
            const backoff = 180 * Math.pow(2, attempt) + Math.random() * 120;
            await sleep(backoff);
            continue;
          }
          if (response.status < 500) {
            err.nonRetryable = true;
          }
          throw err;
        }

        const data = (await response.json()) as T;
        if (cacheKey) {
          apiCache.set(cacheKey, data, options.cacheTtlMs);
        }
        return data;
      } catch (err) {
        const typed = err as Error & { nonRetryable?: boolean };
        if (typed?.name === 'AbortError' || typed?.nonRetryable) throw err;
        lastError = err;
        if (attempt < maxRetries) {
          const backoff = 180 * Math.pow(2, attempt) + Math.random() * 120;
          await sleep(backoff);
          continue;
        }
      }
    }
    throw lastError instanceof Error ? lastError : new Error('Network request failed');
  };

  const promise = execute().finally(() => {
    inFlightRequests.delete(dedupeKey);
  });

  if (method === 'GET') {
    inFlightRequests.set(dedupeKey, promise);
  }
  return promise;
}
