import React, { createContext, useCallback, useContext, useState } from 'react';
import { apiRequest, setAuthToken } from '../api/client';
import type { Profile, UserRole } from '../types/models';

interface AuthContextValue {
  userProfile: Profile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<Profile>;
  register: (payload: {
    full_name: string;
    email: string;
    password: string;
    role: 'STUDENT' | 'PARENT';
    phone?: string;
  }) => Promise<Profile>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  syncXpLevel: (xp: number, level: number) => void;
  getDefaultHomePath: (role?: UserRole) => string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function getHomePathForRole(role: UserRole): string {
  switch (role) {
    case 'TEACHER':
      return '/teacher';
    case 'PARENT':
      return '/parent';
    case 'ADMIN':
      return '/admin';
    default:
      return '/student';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [userProfile, setUserProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const login = useCallback(async (email: string, password: string) => {
    setLoading(true);
    try {
      const data = await apiRequest<{ token: string; profile: Profile }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAuthToken(data.token);
      setUserProfile(data.profile);
      return data.profile;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(
    async (payload: {
      full_name: string;
      email: string;
      password: string;
      role: 'STUDENT' | 'PARENT';
      phone?: string;
    }) => {
      setLoading(true);
      try {
        const data = await apiRequest<{ token: string; profile: Profile }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setAuthToken(data.token);
        setUserProfile(data.profile);
        return data.profile;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setUserProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      const data = await apiRequest<{ profile: Profile }>('/api/auth/me');
      setUserProfile(data.profile);
    } catch {
      // ignore if unauthenticated
    }
  }, []);

  const syncXpLevel = useCallback((xp: number, level: number) => {
    setUserProfile((prev) => (prev ? { ...prev, xp_points: xp, level } : prev));
  }, []);

  const getDefaultHomePath = useCallback(
    (role?: UserRole) => getHomePathForRole(role || userProfile?.role || 'STUDENT'),
    [userProfile?.role]
  );

  return (
    <AuthContext.Provider
      value={{
        userProfile,
        loading,
        login,
        register,
        logout,
        refreshProfile,
        syncXpLevel,
        getDefaultHomePath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
