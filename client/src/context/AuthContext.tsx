import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest, getToken, setToken } from '../lib/api';
import { User } from '../types';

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
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async (): Promise<User | null> => {
    const token = getToken();
    if (!token || token === 'local_guest_user') {
      setToken(null);
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const data = await apiRequest<{ user: User }>('/profile');
      if (!data?.user || data.user.isGuest) {
        setToken(null);
        setUser(null);
        return null;
      }
      setUser(data.user);
      return data.user;
    } catch {
      setToken(null);
      setUser(null);
      return null;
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
    setUser(data.user);
    return data.user;
  };

  const register = async (fullName: string, email: string, password: string): Promise<User> => {
    const data = await apiRequest<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password }),
    });
    setToken(data.token);
    setUser(data.user);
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
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // ignore network error on logout
    } finally {
      setToken(null);
      setUser(null);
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
