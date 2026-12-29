import { handleLocalApiRequest } from './localApi';

const TOKEN_KEY = 'fitmaster_token';
const REMOTE_API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

let lastWarmAttemptAt = 0;
let warmInFlight: Promise<boolean> | null = null;

/**
 * Silently pings /api/health so cloud backends wake up while the user
 * is still viewing the landing page or typing credentials.
 */
export function warmUpBackend(force = false): Promise<boolean> {
  if (!REMOTE_API_BASE || !navigator.onLine) return Promise.resolve(true);

  const now = Date.now();
  if (!force && warmInFlight) return warmInFlight;
  if (!force && now - lastWarmAttemptAt < 60_000) return Promise.resolve(true);

  lastWarmAttemptAt = now;
  warmInFlight = fetch(`${REMOTE_API_BASE}/health`, {
    method: 'GET',
    cache: 'no-store',
  })
    .then((res) => res.ok)
    .catch(() => false)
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

      try {
        const res = await fetch(`${REMOTE_API_BASE}${path}`, {
          ...options,
          headers,
        });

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

        return json as T;
      } catch (err) {
        if (err instanceof ApiError) throw err;
        if (isAuthEndpoint) {
          throw new ApiError(
            'Unable to reach the FitMaster server right now. Please try again in a few seconds.',
            503
          );
        }
      }
    }

    // Never allow unauthenticated fallback to guest data when live backend is configured
    if (!isRealBackendToken(token) && !isPublicCatalog) {
      throw new ApiError('Please sign in to access FitMaster.', 401);
    }
  }

  return handleLocalApiRequest<T>(path, options);
}
