import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  Timestamp,
} from 'firebase/firestore';

import { COLLECTIONS } from '@/src/services/collections';
import { firestore } from '@/src/services/firebase';
import { PositionCode, UserProfile } from '@/src/types/models';

const toMillis = (value: unknown): number => {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === 'number') return value;
  return Date.now();
};

const omitUndefined = <T extends Record<string, unknown>>(value: T): Partial<T> => {
  const next: Partial<T> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (entry !== undefined) {
      (next as Record<string, unknown>)[key] = entry;
    }
  }
  return next;
};

export const getProfile = async (uid: string): Promise<UserProfile | null> => {
  const profileRef = doc(firestore, COLLECTIONS.users, uid);
  const snap = await getDoc(profileRef);
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    id: snap.id,
    displayName: data.displayName ?? '',
    email: data.email ?? '',
    city: data.city ?? '',
    photoURL: data.photoURL ?? undefined,
    preferredPositions: (data.preferredPositions ?? []) as PositionCode[],
    createdAt: toMillis(data.createdAt),
    updatedAt: toMillis(data.updatedAt),
  };
};

export const createProfile = async (
  uid: string,
  profile: Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>
) => {
  const profileRef = doc(firestore, COLLECTIONS.users, uid);
  await setDoc(profileRef, {
    ...omitUndefined(profile),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

export const updateProfile = async (
  uid: string,
  updates: Partial<Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>>
) => {
  const profileRef = doc(firestore, COLLECTIONS.users, uid);
  await updateDoc(profileRef, {
    ...omitUndefined(updates),
    updatedAt: serverTimestamp(),
  });
};

interface EnsureProfilePayload {
  uid: string;
  email: string;
  displayName: string;
  city?: string;
  photoURL?: string;
  preferredPositions?: PositionCode[];
}

export const ensureProfile = async (payload: EnsureProfilePayload): Promise<UserProfile> => {
  const existing = await getProfile(payload.uid);
  if (existing) return existing;

  await createProfile(payload.uid, {
    displayName: payload.displayName,
    email: payload.email,
    city: payload.city ?? 'Beirut',
    photoURL: payload.photoURL,
    preferredPositions: payload.preferredPositions ?? [],
  });

  const created = await getProfile(payload.uid);
  if (created) return created;

  // Fallback object in case server timestamps are not readable immediately.
  return {
    id: payload.uid,
    displayName: payload.displayName,
    email: payload.email,
    city: payload.city ?? 'Beirut',
    photoURL: payload.photoURL,
    preferredPositions: payload.preferredPositions ?? [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
};
