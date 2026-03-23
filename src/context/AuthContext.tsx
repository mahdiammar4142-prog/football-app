import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged, User } from 'firebase/auth';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { firebaseAuth } from '@/src/services/firebase';
import { ensureProfile, getProfile } from '@/src/services/profiles';
import { UserProfile } from '@/src/types/models';

interface AuthContextValue {
  user: User | null;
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

const SESSION_KEY = 'football-app-session';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = async () => {
    if (!firebaseAuth.currentUser) {
      setProfile(null);
      return;
    }
    const current = firebaseAuth.currentUser;
    const nextProfile =
      (await getProfile(current.uid)) ??
      (await ensureProfile({
        uid: current.uid,
        email: current.email ?? '',
        displayName: current.displayName ?? 'Player',
        photoURL: current.photoURL ?? undefined,
      }));
    setProfile(nextProfile);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        await AsyncStorage.setItem(SESSION_KEY, nextUser.uid);
        const nextProfile =
          (await getProfile(nextUser.uid)) ??
          (await ensureProfile({
            uid: nextUser.uid,
            email: nextUser.email ?? '',
            displayName: nextUser.displayName ?? 'Player',
            photoURL: nextUser.photoURL ?? undefined,
          }));
        setProfile(nextProfile);
      } else {
        await AsyncStorage.removeItem(SESSION_KEY);
        setProfile(null);
      }
      setLoading(false);
    });
    return unsubscribe;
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
