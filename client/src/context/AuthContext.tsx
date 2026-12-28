import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest, setToken } from '../lib/api';
import { resetLocalStore } from '../lib/localApi';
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
  resetDemoProfile: () => void;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async (): Promise<User | null> => {
    try {
      const data = await apiRequest<{ user: User }>('/profile');
      setUser(data.user);
      return data.user;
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
    setToken(null);
    const data = await apiRequest<{ user: User }>('/auth/logout', { method: 'POST' });
    setUser(data.user);
  };

  const resetDemoProfile = () => {
    const fresh = resetLocalStore();
    setUser(fresh);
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
        resetDemoProfile,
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
