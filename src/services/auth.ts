import { apiRequest, clearTokens, getRefreshToken, setTokens } from '@/src/services/api';
import { PositionCode } from '@/src/types/models';

interface SignUpPayload {
  displayName: string;
  city: string;
  email: string;
  password: string;
  preferredPositions?: PositionCode[];
}

type AuthUser = {
  id: string;
  email: string;
  displayName: string;
  city: string;
  photoURL?: string | null;
};

type AuthResponse = {
  success: true;
  data: {
    accessToken: string;
    refreshToken: string;
    user: AuthUser;
  };
};

type RefreshResponse = {
  success: true;
  data: {
    accessToken: string;
    refreshToken: string;
  };
};

export const signUpWithEmail = async (payload: SignUpPayload) => {
  const result = await apiRequest<AuthResponse>('/auth/signup', {
    method: 'POST',
    body: payload,
  });

  await setTokens(result.data.accessToken, result.data.refreshToken);
  return result.data.user;
};

export const signInWithEmail = async (email: string, password: string) => {
  const result = await apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
  });

  await setTokens(result.data.accessToken, result.data.refreshToken);
  return result.data.user;
};

export const refreshAuthSession = async () => {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return null;

  try {
    const result = await apiRequest<RefreshResponse>('/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
    });
    await setTokens(result.data.accessToken, result.data.refreshToken);
    return result.data.accessToken;
  } catch {
    await clearTokens();
    return null;
  }
};

export const signOutCurrentUser = async () => {
  const refreshToken = await getRefreshToken();
  try {
    if (refreshToken) {
      await apiRequest('/auth/logout', {
        method: 'POST',
        body: { refreshToken },
      });
    }
  } finally {
    await clearTokens();
  }
};