import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { apiRequest, clearTokens, getAccessToken } from '@/src/services/api';
import { refreshAuthSession } from '@/src/services/auth';
import { UserProfile } from '@/src/types/models';

type SessionUser = {
  uid: string;
  email?: string | null;
  displayName?: string | null;
  photoURL?: string | null;
};

interface AuthContextValue {
  user: SessionUser | null;
  profile: UserProfile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: null,
  loading: true,
  refreshProfile: async () => {},
});

type MeResponse = {
  success: true;
  data: {
    id: string;
    email: string;
    displayName: string;
    city: string;
    photoURL?: string | null;
  };
};

const loadMe = async (): Promise<MeResponse['data'] | null> => {
  let accessToken = await getAccessToken();

  if (!accessToken) {
    accessToken = await refreshAuthSession();
  }

  if (!accessToken) return null;

  try {
    const me = await apiRequest<MeResponse>('/auth/me', { auth: true });
    return me.data;
  } catch {
    const nextToken = await refreshAuthSession();
    if (!nextToken) return null;
    const me = await apiRequest<MeResponse>('/auth/me', { auth: true });
    return me.data;
  }
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = async () => {
    const me = await loadMe();
    if (!me) {
      setUser(null);
      setProfile(null);
      return;
    }

    setUser({
      uid: me.id,
      email: me.email,
      displayName: me.displayName,
      photoURL: me.photoURL ?? null,
    });

    setProfile({
      id: me.id,
      email: me.email,
      displayName: me.displayName,
      city: me.city,
      photoURL: me.photoURL ?? undefined,
      preferredPositions: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  };

  useEffect(() => {
    (async () => {
      try {
        await refreshProfile();
      } catch {
        await clearTokens();
        setUser(null);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const value = useMemo(
    () => ({
      user,
      profile,
      loading,
      refreshProfile,
    }),
    [loading, profile, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);