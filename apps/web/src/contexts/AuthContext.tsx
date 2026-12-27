import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, getStoredToken, setStoredToken } from '../services/api';

export interface UserProfile {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  city: string;
  address: string;
  lat: number | null;
  lng: number | null;
  diet: 'veg' | 'eggetarian' | 'nonveg' | 'jain';
  allergens: string[];
  defaultBudget: number | null;
  theme: 'light' | 'dark';
  onboardingComplete: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
  isEvalUser?: boolean;
  profile: UserProfile | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  signup: (payload: {
    email: string;
    password: string;
    fullName?: string;
    city?: string;
    diet?: string;
  }) => Promise<AuthUser>;
  updateProfile: (payload: Partial<UserProfile>) => Promise<UserProfile>;
  refreshMe: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await apiFetch<AuthUser>('/auth/me');
      setUser(me);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refreshMe();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await apiFetch<{ token: string; user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const signup = async (payload: {
    email: string;
    password: string;
    fullName?: string;
    city?: string;
    diet?: string;
  }) => {
    const res = await apiFetch<{ token: string; user: AuthUser }>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const updateProfile = async (payload: Partial<UserProfile>) => {
    const res = await apiFetch<{ profile: UserProfile }>('/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    setUser((prev) => (prev ? { ...prev, profile: res.profile } : prev));
    return res.profile;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, signup, updateProfile, refreshMe, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
