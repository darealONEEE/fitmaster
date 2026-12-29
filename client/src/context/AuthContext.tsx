import React, { createContext, useContext, useEffect, useState } from 'react';
import { ApiError, apiRequest, getToken, setToken, warmUpBackend } from '../lib/api';
import { User } from '../types';

const USER_CACHE_KEY = 'fitmaster_user_cache';

function readCachedUser(): User | null {
  try {
    const token = getToken();
    if (!token || token === 'local_guest_user') return null;
    const raw = localStorage.getItem(USER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as User;
    if (!parsed?.id || parsed.isGuest) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCachedUser(user: User | null): void {
  try {
    if (user && !user.isGuest) {
      localStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_CACHE_KEY);
    }
  } catch {
    // ignore storage quota issues
  }
}

export interface OtpRequestResponse {
  ok: boolean;
  email: string;
  mode: 'supabase_otp' | 'offline_demo';
  message: string;
}

interface VerifyRegisterPayload {
  fullName: string;
  email: string;
  password: string;
  code?: string;
  supabaseAccessToken?: string;
  tokenHash?: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (fullName: string, email: string, password: string) => Promise<User>;
  requestRegistrationOtp: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<OtpRequestResponse>;
  verifyAndRegister: (payload: VerifyRegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const initialCachedUser = readCachedUser();
  const [user, setUserState] = useState<User | null>(initialCachedUser);
  const [loading, setLoading] = useState(!initialCachedUser && Boolean(getToken()));

  const setUser: React.Dispatch<React.SetStateAction<User | null>> = (value) => {
    setUserState((prev) => {
      const next = typeof value === 'function' ? value(prev) : value;
      writeCachedUser(next);
      return next;
    });
  };

  const refreshUser = async (): Promise<User | null> => {
    const token = getToken();
    if (!token || token === 'local_guest_user') {
      setToken(null);
      writeCachedUser(null);
      setUserState(null);
      setLoading(false);
      // Pre-warm the cloud backend while signed-out visitors browse or open /auth
      void warmUpBackend();
      return null;
    }

    try {
      const data = await apiRequest<{ user: User }>('/profile');
      if (!data?.user || data.user.isGuest) {
        setToken(null);
        writeCachedUser(null);
        setUserState(null);
        return null;
      }
      writeCachedUser(data.user);
      setUserState(data.user);
      return data.user;
    } catch (err) {
      // Only evict cached session on genuine auth failure (401/403)
      const status = err instanceof ApiError ? err.status : 0;
      if (status === 401 || status === 403 || !readCachedUser()) {
        setToken(null);
        writeCachedUser(null);
        setUserState(null);
        return null;
      }
      return readCachedUser();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, password: string): Promise<User> => {
    const data = await apiRequest<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(data.token);
    writeCachedUser(data.user);
    setUserState(data.user);
    return data.user;
  };

  const register = async (fullName: string, email: string, password: string): Promise<User> => {
    const data = await apiRequest<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password }),
    });
    setToken(data.token);
    writeCachedUser(data.user);
    setUserState(data.user);
    return data.user;
  };

  const requestRegistrationOtp = async (
    fullName: string,
    email: string,
    password: string
  ): Promise<OtpRequestResponse> => {
    return apiRequest<OtpRequestResponse>('/auth/request-otp', {
      method: 'POST',
      body: JSON.stringify({
        fullName,
        email,
        password,
        redirectOrigin: window.location.origin,
      }),
    });
  };

  const verifyAndRegister = async (payload: VerifyRegisterPayload): Promise<User> => {
    const data = await apiRequest<{ token: string; user: User }>('/auth/verify-register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setToken(data.token);
    writeCachedUser(data.user);
    setUserState(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // ignore network error on logout
    } finally {
      setToken(null);
      writeCachedUser(null);
      setUserState(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        requestRegistrationOtp,
        verifyAndRegister,
        logout,
        refreshUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
