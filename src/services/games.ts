import { apiRequest } from '@/src/services/api';

import { sumRequiredPositions } from '@/src/services/gameLogic';

import {
  Game,
  FormationCode,
  GameFormat,
  GameSlot,
  GameChatMessage,
  JoinRequest,
  MatchStatus,
  PositionCode,
} from '@/src/types/models';

const poll = (fn: () => Promise<void>, intervalMs = 8000) => {
  let active = true;
  const run = async () => {
    if (!active) return;
    await fn().catch((error) => console.error(error));
  };
  void run();
  const timer = setInterval(() => void run(), intervalMs);
  return () => {
    active = false;
    clearInterval(timer);
  };
};

interface CreateGamePayload {
  creatorId: string;
  creatorName: string;
  creatorPhotoURL?: string;
  stadium: {
    id: string;
    name: string;
    city: string;
    latitude: number;
    longitude: number;
  };
  startsAt: number;
  format: GameFormat;
  formation: FormationCode;
  hostTeam?: 1 | 2;
  hostPosition?: PositionCode;
  maxPlayers: number;
  requiredPositions: GameSlot[];
}

export const createGame = async (payload: CreateGamePayload) => {
  const requiredCount = sumRequiredPositions(payload.requiredPositions);
  if (requiredCount > payload.maxPlayers) {
    throw new Error('Required positions exceed game capacity.');
  }

  const hostPosition = payload.hostPosition ?? 'CM';
  const hostTeam = payload.hostTeam ?? 1;

  const result = await apiRequest<{ success: true; data: { id: string } }>('/games', {
    method: 'POST',
    auth: true,
    body: {
      stadium: payload.stadium,
      startsAt: payload.startsAt,
      format: payload.format,
      formation: payload.formation,
      maxPlayers: payload.maxPlayers,
      requiredPositions: payload.requiredPositions,
      hostTeam,
      hostPosition,
      // optional mapped values (backend currently converts too)
      formatDb: toFormatDb(payload.format),
      formationDb: toFormationDb(payload.formation),
    },
  });

  return result.data.id;
};

export const subscribeOpenGames = (
  onData: (games: Game[]) => void,
  filters?: { format?: GameFormat; city?: string; day?: string; status?: MatchStatus }
) => {
  let active = true;

  const run = async () => {
    try {
      const params = new URLSearchParams();
      if (filters?.format) params.set('format', filters.format);
      if (filters?.city) params.set('city', filters.city);
      if (filters?.day) params.set('day', filters.day);
      if (filters?.status) params.set('status', filters.status);

      const query = params.toString();
      const path = query ? `/games?${query}` : '/games';

      const response = await apiRequest<{ success: true; data: Game[] }>(path, { auth: true });
      if (!active) return;
      onData(response.data ?? []);
    } catch (error) {
      console.error('subscribeOpenGames failed:', error);
      if (!active) return;
      onData([]);
    }
  };

  // initial load
  void run();

  // poll every 8s
  const timer = setInterval(() => {
    void run();
  }, 8000);

  return () => {
    active = false;
    clearInterval(timer);
  };
};

export const subscribeGameById = (gameId: string, onData: (game: Game | null) => void) => {
  return poll(async () => {
    try {
      const response = await apiRequest<{ success: true; data: Game }>(`/games/${gameId}`, { auth: true });
      onData(response.data ?? null);
    } catch (error) {
      console.error('subscribeGameById failed:', error);
      onData(null);
    }
  }, 5000);
};

export const buildJoinRequestId = (gameId: string, requesterId: string) => `${gameId}_${requesterId}`;

export const requestToJoinGame = async (payload: {
  gameId: string;
  requesterId: string;
  requesterName: string;
  requesterPhotoURL?: string;
  requesterCity?: string;
  requestedTeam: 1 | 2;
  requestedSlotId: string;
  requestedPosition: PositionCode;
}) => {
  if (!payload.requestedSlotId.trim()) {
    throw new Error('Please select a slot before sending your request.');
  }

  await apiRequest(`/games/${payload.gameId}/join-requests`, {
    method: 'POST',
    auth: true,
    body: {
      requestedTeam: payload.requestedTeam,
      requestedSlotId: payload.requestedSlotId,
      requestedPosition: payload.requestedPosition,
    },
  });
};

export const subscribeIncomingRequests = (
  _creatorId: string,
  onData: (requests: JoinRequest[]) => void
) => {
  return poll(async () => {
    try {
      const response = await apiRequest<{ success: true; data: JoinRequest[] }>(
        '/games/join-requests/incoming',
        { auth: true }
      );
      onData(response.data ?? []);
    } catch (error) {
      console.error('subscribeIncomingRequests failed:', error);
      onData([]);
    }
  }, 5000);
};

export const subscribeMyGames = (_creatorId: string, onData: (games: Game[]) => void) => {
  return poll(async () => {
    try {
      const response = await apiRequest<{ success: true; data: Game[] }>('/games/mine', { auth: true });
      onData(response.data ?? []);
    } catch (error) {
      console.error('subscribeMyGames failed:', error);
      onData([]);
    }
  }, 5000);
};

export const subscribeJoinedGames = (_uid: string, onData: (games: Game[]) => void) => {
  return poll(async () => {
    try {
      const response = await apiRequest<{ success: true; data: Game[] }>('/games/joined', { auth: true });
      onData(response.data ?? []);
    } catch (error) {
      console.error('subscribeJoinedGames failed:', error);
      onData([]);
    }
  }, 5000);
};

export const subscribeMyJoinRequests = (_uid: string, onData: (requests: JoinRequest[]) => void) => {
  return poll(async () => {
    try {
      const response = await apiRequest<{ success: true; data: JoinRequest[] }>(
        '/games/join-requests/mine',
        { auth: true }
      );
      const sorted = [...(response.data ?? [])].sort((a, b) => b.updatedAt - a.updatedAt);
      onData(sorted);
    } catch (error) {
      console.error('subscribeMyJoinRequests failed:', error);
      onData([]);
    }
  }, 5000);
};

export const decideJoinRequest = async (payload: {
  requestId: string;
  decision: 'approved' | 'rejected';
  reviewerId: string;
}) => {
  await apiRequest(`/games/join-requests/${payload.requestId}/decision`, {
    method: 'PATCH',
    auth: true,
    body: { decision: payload.decision },
  });
};

export const closeGame = async (gameId: string) => {
  await apiRequest(`/games/${gameId}/close`, {
    method: 'PATCH',
    auth: true,
  });
};

export const deleteGame = async (payload: { gameId: string; requesterId: string }) => {
  await apiRequest(`/games/${payload.gameId}`, {
    method: 'DELETE',
    auth: true,
  });
};

export const cancelJoinRequest = async (payload: { requestId: string; requesterId: string }) => {
  await apiRequest(`/games/join-requests/${payload.requestId}/cancel`, {
    method: 'PATCH',
    auth: true,
  });
};

export const dismissJoinRequest = async (requestId: string) => {
  await apiRequest(`/games/join-requests/${requestId}`, {
    method: 'DELETE',
    auth: true,
  });
};

export const leaveGame = async (payload: { gameId: string; userId: string }) => {
  await apiRequest(`/games/${payload.gameId}/leave`, {
    method: 'PATCH',
    auth: true,
  });
};

export const removeParticipantFromGame = async (payload: {
  gameId: string;
  reviewerId: string;
  participantId: string;
}) => {
  if (payload.reviewerId === payload.participantId) {
    throw new Error('Use leave action to remove yourself.');
  }

  await apiRequest(`/games/${payload.gameId}/remove/${payload.participantId}`, {
    method: 'PATCH',
    auth: true,
  });
};

export const subscribeGameChat = (gameId: string, onData: (messages: GameChatMessage[]) => void) => {
  return poll(async () => {
    try {
      const response = await apiRequest<{ success: true; data: GameChatMessage[] }>(
        `/games/${gameId}/messages`,
        { auth: true }
      );
      onData(response.data ?? []);
    } catch (error) {
      console.error('subscribeGameChat failed:', error);
      onData([]);
    }
  }, 2500);
};

export const sendGameChatMessage = async (payload: {
  gameId: string;
  senderId: string;
  senderName: string;
  senderPhotoURL?: string;
  text: string;
}) => {
  const cleanText = payload.text.trim();
  if (!cleanText) {
    throw new Error('Message cannot be empty.');
  }

  await apiRequest(`/games/${payload.gameId}/messages`, {
    method: 'POST',
    auth: true,
    body: { text: cleanText },
  });
};

const toFormatDb = (value: GameFormat): string => {
  const map: Record<GameFormat, string> = {
    '5v5': 'five_v_five',
    '6v6': 'six_v_six',
    '7v7': 'seven_v_seven',
    '8v8': 'eight_v_eight',
    '11v11': 'eleven_v_eleven',
  };
  return map[value];
};

const toFormationDb = (value: FormationCode): string =>
  value
    .replaceAll('5v5', 'five_v_five')
    .replaceAll('6v6', 'six_v_six')
    .replaceAll('7v7', 'seven_v_seven')
    .replaceAll('8v8', 'eight_v_eight')
    .replaceAll('11v11', 'eleven_v_eleven')
    .replaceAll('-', '_');