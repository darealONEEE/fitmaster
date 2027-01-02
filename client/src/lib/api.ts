import { handleLocalApiRequest } from './localApi';

const TOKEN_KEY = 'fitmaster_token';

/**
 * Supports either a single VITE_API_URL or a comma-separated VITE_API_URLS pool
 * for multi-instance failover / client-side load distribution.
 * When only VITE_API_URL is set, behaves identically to a single origin.
 */
const API_POOL: string[] = Array.from(
  new Set(
    [
      ...(import.meta.env.VITE_API_URLS ? String(import.meta.env.VITE_API_URLS).split(',') : []),
      import.meta.env.VITE_API_URL || '',
    ]
      .map((u) => u.trim().replace(/\/$/, ''))
      .filter(Boolean)
  )
);

const REMOTE_API_BASE = API_POOL[0] || '';
let poolCursor = 0;

// Lightweight TTL cache for rarely-changing read-only catalog endpoints
interface ClientCacheEntry {
  data: unknown;
  expiresAt: number;
}
const CLIENT_CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes
const clientReadCache = new Map<string, ClientCacheEntry>();

function isCacheableRead(method: string, path: string): boolean {
  if (method !== 'GET') return false;
  if (path.includes('syncExternal=true')) return false;
  return (
    path === '/exercises/meta/filters' ||
    path.startsWith('/exercises?') ||
    path === '/exercises' ||
    path.startsWith('/exercises/demo?') ||
    path === '/nutrition/filipino-meals'
  );
}

export function invalidateClientCatalogCache(): void {
  clientReadCache.clear();
}

let lastWarmAttemptAt = 0;
let warmInFlight: Promise<boolean> | null = null;

/**
 * Silently pings /api/health so cloud backends wake up while the user
 * is still viewing the landing page or typing credentials.
 */
export function warmUpBackend(force = false): Promise<boolean> {
  if (API_POOL.length === 0 || !navigator.onLine) return Promise.resolve(true);

  const now = Date.now();
  if (!force && warmInFlight) return warmInFlight;
  if (!force && now - lastWarmAttemptAt < 60_000) return Promise.resolve(true);

  lastWarmAttemptAt = now;
  warmInFlight = Promise.all(
    API_POOL.map((base) =>
      fetch(`${base}/health`, { method: 'GET', cache: 'no-store' })
        .then((res) => res.ok)
        .catch(() => false)
    )
  )
    .then((results) => results.some(Boolean))
    .finally(() => {
      warmInFlight = null;
    });

  return warmInFlight;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function isRealBackendToken(token: string | null): boolean {
  return Boolean(token && !token.startsWith('local_'));
}

function getOrderedOrigins(): string[] {
  if (API_POOL.length <= 1) return API_POOL;
  const start = poolCursor % API_POOL.length;
  poolCursor = (poolCursor + 1) % API_POOL.length;
  return [...API_POOL.slice(start), ...API_POOL.slice(0, start)];
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const method = (options.method || 'GET').toUpperCase();
  const isAuthEndpoint =
    path.startsWith('/auth/login') ||
    path.startsWith('/auth/register') ||
    path.startsWith('/auth/request-otp') ||
    path.startsWith('/auth/verify-register') ||
    path.startsWith('/auth/logout');
  const isPublicCatalog = method === 'GET' && path.startsWith('/exercises');

  // Invalidate client catalog cache when user creates/syncs exercises
  if (
    method === 'POST' &&
    (path === '/exercises' ||
      path === '/exercises/sync' ||
      (path.startsWith('/workouts/days/') && path.endsWith('/exercises')))
  ) {
    invalidateClientCatalogCache();
  }

  // Return cached read-only catalog response immediately when fresh
  if (isCacheableRead(method, path)) {
    const hit = clientReadCache.get(path);
    if (hit && Date.now() < hit.expiresAt) {
      return hit.data as T;
    }
  }

  // When a live backend URL is configured, always enforce live authentication
  if (REMOTE_API_BASE) {
    if (isAuthEndpoint && !navigator.onLine) {
      throw new ApiError('You are offline. Please connect to the internet to sign in or create an account.', 0);
    }

    const shouldUseRemote =
      navigator.onLine &&
      (isAuthEndpoint || isPublicCatalog || isRealBackendToken(token));

    if (shouldUseRemote) {
      const isFormData = options.body instanceof FormData;
      const headers: Record<string, string> = {
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
        ...(isRealBackendToken(token) ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers as Record<string, string> | undefined),
      };

      const origins = getOrderedOrigins();
      let lastNetworkError: unknown = null;

      for (let i = 0; i < origins.length; i++) {
        const origin = origins[i];
        const hasFallbackOrigin = i < origins.length - 1;

        try {
          const res = await fetch(`${origin}${path}`, {
            ...options,
            headers,
          });

          // Fail over to next origin in pool on gateway/overload errors if another replica exists
          if (hasFallbackOrigin && (res.status === 502 || res.status === 503 || res.status === 504)) {
            continue;
          }

          const text = await res.text();
          let json: Record<string, unknown> = {};
          if (text) {
            try {
              json = JSON.parse(text);
            } catch {
              json = { error: text };
            }
          }

          if (!res.ok) {
            if (res.status === 401 && !isAuthEndpoint) {
              setToken(null);
            }
            const message =
              typeof json.error === 'string'
                ? json.error
                : `Request failed with status ${res.status}`;
            throw new ApiError(message, res.status, json.details);
          }

          if (isCacheableRead(method, path)) {
            clientReadCache.set(path, {
              data: json,
              expiresAt: Date.now() + CLIENT_CACHE_TTL_MS,
            });
          }

          return json as T;
        } catch (err) {
          if (err instanceof ApiError) throw err;
          lastNetworkError = err;
          if (hasFallbackOrigin) continue;
        }
      }

      if (lastNetworkError && isAuthEndpoint) {
        throw new ApiError(
          'Unable to reach the FitMaster server right now. Please try again in a few seconds.',
          503
        );
      }
    }

    // Never allow unauthenticated fallback to guest data when live backend is configured
    if (!isRealBackendToken(token) && !isPublicCatalog) {
      throw new ApiError('Please sign in to access FitMaster.', 401);
    }
  }

  return handleLocalApiRequest<T>(path, options);
}
