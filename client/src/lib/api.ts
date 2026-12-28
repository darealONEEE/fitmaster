import { handleLocalApiRequest } from './localApi';

const TOKEN_KEY = 'fitmaster_token';
const REMOTE_API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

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
    path.startsWith('/auth/verify-register');
  const isPublicCatalog = method === 'GET' && path.startsWith('/exercises');

  // Use live Express + Supabase backend when VITE_API_URL is configured, online,
  // and either calling auth/catalog endpoints or authenticated with a real JWT.
  const shouldUseRemote =
    Boolean(REMOTE_API_BASE) &&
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
        const message =
          typeof json.error === 'string'
            ? json.error
            : `Request failed with status ${res.status}`;
        throw new ApiError(message, res.status, json.details);
      }

      return json as T;
    } catch (err) {
      // Rethrow real HTTP validation/auth errors; fall back to local only on network outage
      if (err instanceof ApiError) throw err;
    }
  }

  return handleLocalApiRequest<T>(path, options);
}
