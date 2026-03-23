import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';

import { firebaseAuth } from '@/src/services/firebase';
import { ensureProfile } from '@/src/services/profiles';
import { PositionCode } from '@/src/types/models';

interface SignUpPayload {
  displayName: string;
  city: string;
  email: string;
  password: string;
  preferredPositions?: PositionCode[];
}

export const signUpWithEmail = async (payload: SignUpPayload) => {
  const credential = await createUserWithEmailAndPassword(
    firebaseAuth,
    payload.email,
    payload.password
  );
  await updateProfile(credential.user, {
    displayName: payload.displayName,
  });

  let lastError: unknown = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await ensureProfile({
        uid: credential.user.uid,
        displayName: payload.displayName,
        email: payload.email,
        city: payload.city,
        photoURL: credential.user.photoURL ?? undefined,
        preferredPositions: payload.preferredPositions ?? [],
      });
      lastError = null;
      break;
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 350 * (attempt + 1)));
    }
  }

  if (lastError) {
    console.warn('Profile bootstrap failed after sign up:', lastError);
  }
};

export const signInWithEmail = async (email: string, password: string) => {
  await signInWithEmailAndPassword(firebaseAuth, email, password);
};

export const signOutCurrentUser = async () => {
  await signOut(firebaseAuth);
};
