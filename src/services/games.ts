import dayjs from 'dayjs';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  QueryConstraint,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

import { COLLECTIONS } from '@/src/services/collections';
import { getFormationOptions, getFormationTemplate } from '@/src/constants/football';
import { firestore } from '@/src/services/firebase';
import {
  countFilledPositions,
  getPositionFillCount,
  isPositionAvailable,
  sumRequiredPositions,
} from '@/src/services/gameLogic';
import {
  Game,
  FormationCode,
  GameFormat,
  GameParticipant,
  GameSlot,
  GameVisibility,
  GameChatMessage,
  JoinRequest,
  MatchStatus,
  PositionCode,
} from '@/src/types/models';

const toMillis = (value: unknown): number => {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === 'number') return value;
  return Date.now();
};

const mapGame = (id: string, data: Record<string, unknown>): Game => ({
  format: data.format as GameFormat,
  id,
  creatorId: String(data.creatorId ?? ''),
  creatorName: String(data.creatorName ?? ''),
  creatorPhotoURL: (data.creatorPhotoURL as string | undefined) ?? undefined,
  stadiumId: String(data.stadiumId ?? ''),
  stadiumName: String(data.stadiumName ?? ''),
  stadiumCity: String(data.stadiumCity ?? ''),
  latitude: Number(data.latitude ?? 0),
  longitude: Number(data.longitude ?? 0),
  startsAt: toMillis(data.startsAt),
  formation:
    (data.formation as FormationCode | undefined) ??
    getFormationOptions((data.format as GameFormat) ?? '5v5')[0].code,
  maxPlayers: Number(data.maxPlayers ?? 0),
  playerCount: Number(data.playerCount ?? 0),
  status: data.status as Game['status'],
  visibility: (data.visibility as GameVisibility | undefined) ?? 'public',
  requiredPositions: (data.requiredPositions ?? []) as GameSlot[],
  filledPositions: (data.filledPositions ??
    countFilledPositions((data.participants ?? []) as GameParticipant[])) as GameSlot[],
  participants: (data.participants ?? []) as Game['participants'],
  participantIds: (data.participantIds ??
    ((data.participants ?? []) as GameParticipant[]).map((item) => item.userId)) as string[],
  createdAt: toMillis(data.createdAt),
  updatedAt: toMillis(data.updatedAt),
});

const mapJoinRequest = (id: string, data: Record<string, unknown>): JoinRequest => ({
  id,
  gameId: String(data.gameId ?? ''),
  gameCreatorId: String(data.gameCreatorId ?? ''),
  requesterId: String(data.requesterId ?? ''),
  requesterName: String(data.requesterName ?? ''),
  requesterPhotoURL: (data.requesterPhotoURL as string | undefined) ?? undefined,
  requesterCity: (data.requesterCity as string | undefined) ?? undefined,
  gameStadiumName: String(data.gameStadiumName ?? ''),
  gameStartsAt: toMillis(data.gameStartsAt),
  requestedTeam: (Number(data.requestedTeam ?? 1) === 2 ? 2 : 1) as 1 | 2,
  requestedSlotId: String(data.requestedSlotId ?? ''),
  requestedPosition: data.requestedPosition as PositionCode,
  status: data.status as JoinRequest['status'],
  createdAt: toMillis(data.createdAt),
  updatedAt: toMillis(data.updatedAt),
});

const mapGameChatMessage = (id: string, data: Record<string, unknown>): GameChatMessage => ({
  id,
  gameId: String(data.gameId ?? ''),
  senderId: String(data.senderId ?? ''),
  senderName: String(data.senderName ?? ''),
  senderPhotoURL: (data.senderPhotoURL as string | undefined) ?? undefined,
  text: String(data.text ?? ''),
  createdAt: toMillis(data.createdAt),
  updatedAt: toMillis(data.updatedAt),
});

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
  hostTeam: 1 | 2;
  hostPosition: PositionCode;
  maxPlayers: number;
  requiredPositions: GameSlot[];
}

export const createGame = async (payload: CreateGamePayload) => {
  const requiredCount = sumRequiredPositions(payload.requiredPositions);
  if (requiredCount > payload.maxPlayers) {
    throw new Error('Required positions exceed game capacity.');
  }
  const hostCapacity = payload.requiredPositions.find((slot) => slot.position === payload.hostPosition)?.count ?? 0;
  if (hostCapacity <= 0) {
    throw new Error('Selected host position is not available in this formation.');
  }
  const hostSlot = getFormationTemplate(payload.format, payload.formation).slots.find(
    (slot) => slot.team === payload.hostTeam && slot.position === payload.hostPosition
  );
  if (!hostSlot) {
    throw new Error('Selected host team/position does not exist in this formation.');
  }

  const creatorParticipant: GameParticipant = {
    userId: payload.creatorId,
    displayName: payload.creatorName,
    position: payload.hostPosition,
    team: payload.hostTeam,
    slotId: hostSlot.id,
    joinedAt: Date.now(),
    ...(payload.creatorPhotoURL ? { photoURL: payload.creatorPhotoURL } : {}),
  };

  const gamesRef = collection(firestore, COLLECTIONS.games);
  const gameRef = await addDoc(gamesRef, {
    creatorId: payload.creatorId,
    creatorName: payload.creatorName,
    creatorPhotoURL: payload.creatorPhotoURL ?? null,
    stadiumId: payload.stadium.id,
    stadiumName: payload.stadium.name,
    stadiumCity: payload.stadium.city,
    latitude: payload.stadium.latitude,
    longitude: payload.stadium.longitude,
    startsAt: payload.startsAt,
    format: payload.format,
    formation: payload.formation,
    maxPlayers: payload.maxPlayers,
    playerCount: 1,
    status: 'open',
    visibility: 'public',
    requiredPositions: payload.requiredPositions,
    filledPositions: countFilledPositions([creatorParticipant]),
    participants: [creatorParticipant],
    participantIds: [payload.creatorId],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return gameRef.id;
};

export const subscribeOpenGames = (
  onData: (games: Game[]) => void,
  filters?: { format?: GameFormat; city?: string; day?: string; status?: MatchStatus }
) => {
  const constraints: QueryConstraint[] = [where('startsAt', '>=', Date.now()), orderBy('startsAt', 'asc')];
  const gamesQuery = query(collection(firestore, COLLECTIONS.games), ...constraints);
  return onSnapshot(
    gamesQuery,
    (snapshot) => {
      const mapped = snapshot.docs.map((item) => mapGame(item.id, item.data() as Record<string, unknown>));
      const publicGames = mapped.filter((game) => game.visibility === 'public');

      const filtered = publicGames.filter((game) => {
        if (filters?.format && game.format !== filters.format) return false;
        if (filters?.city && game.stadiumCity !== filters.city) return false;
        if (filters?.status && game.status !== filters.status) return false;
        if (filters?.day && filters.day !== 'all') {
          return dayjs(game.startsAt).format('YYYY-MM-DD') === filters.day;
        }
        return true;
      });
      onData(filtered);
    },
    (error) => {
      console.error('subscribeOpenGames failed:', error);
      onData([]);
    }
  );
};

export const subscribeGameById = (gameId: string, onData: (game: Game | null) => void) => {
  const ref = doc(firestore, COLLECTIONS.games, gameId);
  return onSnapshot(ref, (snapshot) => {
    if (!snapshot.exists()) {
      onData(null);
      return;
    }
    onData(mapGame(snapshot.id, snapshot.data()));
  });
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

  const gameRef = doc(firestore, COLLECTIONS.games, payload.gameId);
  const requestRef = doc(
    firestore,
    COLLECTIONS.joinRequests,
    buildJoinRequestId(payload.gameId, payload.requesterId)
  );

  await runTransaction(firestore, async (transaction) => {
    const gameSnap = await transaction.get(gameRef);
    if (!gameSnap.exists()) throw new Error('Game not found');
    const game = gameSnap.data();

    const status = String(game.status ?? '');
    if (status !== 'open') throw new Error('Game is not accepting requests.');
    if (String(game.creatorId ?? '') === payload.requesterId) {
      throw new Error('You already host this game.');
    }

    const playerCount = Number(game.playerCount ?? 0);
    const maxPlayers = Number(game.maxPlayers ?? 0);
    if (playerCount >= maxPlayers) throw new Error('Game is already full.');

    const participantIds = Array.isArray(game.participantIds)
      ? (game.participantIds as string[])
      : [];
    if (participantIds.includes(payload.requesterId)) {
      throw new Error('You are already part of this game.');
    }

    const requiredPositions = (game.requiredPositions ?? []) as GameSlot[];
    const filledPositions = (game.filledPositions ?? []) as GameSlot[];
    if (!isPositionAvailable(requiredPositions, filledPositions, payload.requestedPosition)) {
      throw new Error('Requested position is no longer available.');
    }
    const participants = Array.isArray(game.participants) ? (game.participants as GameParticipant[]) : [];
    const slotTaken = participants.some((participant) => participant.slotId === payload.requestedSlotId);
    if (slotTaken) {
      throw new Error('This slot is already taken. Pick another one.');
    }

    const existingRequestSnap = await transaction.get(requestRef);
    if (existingRequestSnap.exists()) {
      const existingStatus = String(existingRequestSnap.data().status ?? '');
      if (existingStatus === 'pending') {
        throw new Error('You already have a pending request for this game.');
      }
      if (existingStatus === 'approved') {
        throw new Error('You already have an approved request for this game.');
      }
    }

    transaction.set(requestRef, {
      gameId: payload.gameId,
      gameCreatorId: game.creatorId,
      gameStadiumName: game.stadiumName,
      gameStartsAt: game.startsAt,
      requesterId: payload.requesterId,
      requesterName: payload.requesterName,
      requesterPhotoURL: payload.requesterPhotoURL ?? null,
      requesterCity: payload.requesterCity ?? null,
      requestedTeam: payload.requestedTeam,
      requestedSlotId: payload.requestedSlotId,
      requestedPosition: payload.requestedPosition,
      status: 'pending',
      createdAt: existingRequestSnap.exists()
        ? existingRequestSnap.data().createdAt
        : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
};

export const subscribeIncomingRequests = (
  creatorId: string,
  onData: (requests: JoinRequest[]) => void
) => {
  const requestsQuery = query(collection(firestore, COLLECTIONS.joinRequests), where('gameCreatorId', '==', creatorId));
  return onSnapshot(
    requestsQuery,
    (snapshot) => {
      const mapped = snapshot.docs.map((item) =>
        mapJoinRequest(item.id, item.data() as Record<string, unknown>)
      );
      const sorted = [...mapped].sort((left, right) => right.createdAt - left.createdAt);
      onData(sorted);
    },
    (error) => {
      console.error('subscribeIncomingRequests failed:', error);
      onData([]);
    }
  );
};

export const subscribeMyGames = (creatorId: string, onData: (games: Game[]) => void) => {
  const gamesQuery = query(collection(firestore, COLLECTIONS.games), where('creatorId', '==', creatorId));
  return onSnapshot(
    gamesQuery,
    (snapshot) => {
      const mapped = snapshot.docs.map((item) => mapGame(item.id, item.data() as Record<string, unknown>));
      const sorted = [...mapped].sort((left, right) => right.createdAt - left.createdAt);
      onData(sorted);
    },
    (error) => {
      console.error('subscribeMyGames failed:', error);
      onData([]);
    }
  );
};

export const subscribeJoinedGames = (uid: string, onData: (games: Game[]) => void) => {
  const gamesQuery = query(
    collection(firestore, COLLECTIONS.games),
    where('participantIds', 'array-contains', uid),
    orderBy('startsAt', 'asc')
  );
  return onSnapshot(gamesQuery, (snapshot) => {
    onData(snapshot.docs.map((item) => mapGame(item.id, item.data() as Record<string, unknown>)));
  });
};

export const subscribeMyJoinRequests = (uid: string, onData: (requests: JoinRequest[]) => void) => {
  const requestsQuery = query(
    collection(firestore, COLLECTIONS.joinRequests),
    where('requesterId', '==', uid)
  );
  return onSnapshot(
    requestsQuery,
    (snapshot) => {
      const mapped = snapshot.docs.map((item) => mapJoinRequest(item.id, item.data() as Record<string, unknown>));
      const sorted = [...mapped].sort((left, right) => right.updatedAt - left.updatedAt);
      onData(sorted);
    },
    (error) => {
      console.error('subscribeMyJoinRequests failed:', error);
      onData([]);
    }
  );
};

export const decideJoinRequest = async (payload: {
  requestId: string;
  decision: 'approved' | 'rejected';
  reviewerId: string;
}) => {
  const requestRef = doc(firestore, COLLECTIONS.joinRequests, payload.requestId);
  await runTransaction(firestore, async (transaction) => {
    const requestSnap = await transaction.get(requestRef);
    if (!requestSnap.exists()) throw new Error('Request not found');

    const request = requestSnap.data();
    if (request.status !== 'pending') throw new Error('Request already handled');
    if (request.gameCreatorId !== payload.reviewerId) throw new Error('Forbidden');

    const gameRef = doc(firestore, COLLECTIONS.games, String(request.gameId));
    const gameSnap = await transaction.get(gameRef);
    if (!gameSnap.exists()) throw new Error('Game not found');

    const game = gameSnap.data();
    const playerCount = Number(game.playerCount ?? 0);
    const maxPlayers = Number(game.maxPlayers ?? 0);
    const participants = Array.isArray(game.participants)
      ? ([...game.participants] as GameParticipant[])
      : [];
    const participantIds = Array.isArray(game.participantIds)
      ? ([...game.participantIds] as string[])
      : participants.map((item) => item.userId);
    const requiredPositions = (game.requiredPositions ?? []) as GameSlot[];
    const currentFilledPositions = (game.filledPositions ?? countFilledPositions(participants)) as GameSlot[];

    if (payload.decision === 'approved') {
      if (playerCount >= maxPlayers) throw new Error('Game already full');
      if (participantIds.includes(request.requesterId)) {
        throw new Error('Requester is already in this game.');
      }
      if (!isPositionAvailable(requiredPositions, currentFilledPositions, request.requestedPosition)) {
        throw new Error('Requested position is already full.');
      }
      const requestedSlotId = String(request.requestedSlotId ?? '');
      if (!requestedSlotId.trim()) {
        throw new Error('Requested slot is invalid.');
      }
      const slotTaken = participants.some((participant) => participant.slotId === requestedSlotId);
      if (slotTaken) {
        throw new Error('Requested slot is already taken.');
      }

      participants.push({
        userId: request.requesterId,
        displayName: request.requesterName,
        photoURL: request.requesterPhotoURL ?? null,
        position: request.requestedPosition,
        team: (Number(request.requestedTeam ?? 1) === 2 ? 2 : 1) as 1 | 2,
        slotId: requestedSlotId,
        joinedAt: Date.now(),
      });
      participantIds.push(String(request.requesterId));

      const nextFilledPositions = currentFilledPositions.map((slot) =>
        slot.position === request.requestedPosition ? { ...slot, count: slot.count + 1 } : slot
      );
      if (!nextFilledPositions.some((slot) => slot.position === request.requestedPosition)) {
        nextFilledPositions.push({
          position: request.requestedPosition as PositionCode,
          count: getPositionFillCount(currentFilledPositions, request.requestedPosition as PositionCode) + 1,
        });
      }

      const nextCount = playerCount + 1;
      transaction.update(gameRef, {
        participants,
        participantIds,
        filledPositions: nextFilledPositions,
        playerCount: nextCount,
        status: nextCount >= maxPlayers ? 'full' : 'open',
        updatedAt: serverTimestamp(),
      });
    }

    transaction.update(requestRef, {
      status: payload.decision,
      updatedAt: serverTimestamp(),
    });
  });
};

export const closeGame = async (gameId: string) => {
  const gameRef = doc(firestore, COLLECTIONS.games, gameId);
  await updateDoc(gameRef, {
    status: 'closed',
    updatedAt: serverTimestamp(),
  });
};

export const deleteGame = async (payload: { gameId: string; requesterId: string }) => {
  const gameRef = doc(firestore, COLLECTIONS.games, payload.gameId);
  const gameQuery = query(collection(firestore, COLLECTIONS.joinRequests), where('gameId', '==', payload.gameId));

  await runTransaction(firestore, async (transaction) => {
    const gameSnap = await transaction.get(gameRef);
    if (!gameSnap.exists()) throw new Error('Game not found.');
    const game = gameSnap.data();
    if (String(game.creatorId ?? '') !== payload.requesterId) {
      throw new Error('Only the game host can delete this match.');
    }
  });

  const relatedRequests = await getDocs(gameQuery);
  const batch = writeBatch(firestore);
  batch.delete(gameRef);
  relatedRequests.docs.forEach((snapshot) => {
    batch.delete(snapshot.ref);
  });
  await batch.commit();
};

export const cancelJoinRequest = async (payload: { requestId: string; requesterId: string }) => {
  const requestRef = doc(firestore, COLLECTIONS.joinRequests, payload.requestId);
  await runTransaction(firestore, async (transaction) => {
    const requestSnap = await transaction.get(requestRef);
    if (!requestSnap.exists()) throw new Error('Join request not found.');
    const request = requestSnap.data();
    if (String(request.requesterId ?? '') !== payload.requesterId) throw new Error('Forbidden.');
    if (String(request.status ?? '') !== 'pending') {
      throw new Error('Only pending requests can be cancelled.');
    }
    transaction.update(requestRef, {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  });
};

export const leaveGame = async (payload: { gameId: string; userId: string }) => {
  const gameRef = doc(firestore, COLLECTIONS.games, payload.gameId);
  const requestRef = doc(
    firestore,
    COLLECTIONS.joinRequests,
    buildJoinRequestId(payload.gameId, payload.userId)
  );

  await runTransaction(firestore, async (transaction) => {
    const gameSnap = await transaction.get(gameRef);
    if (!gameSnap.exists()) throw new Error('Game not found.');

    const game = gameSnap.data();
    if (String(game.creatorId ?? '') === payload.userId) {
      throw new Error('Hosts cannot leave their own game.');
    }

    const participants = Array.isArray(game.participants)
      ? (game.participants as GameParticipant[])
      : [];
    const nextParticipants = participants.filter((participant) => participant.userId !== payload.userId);
    if (nextParticipants.length === participants.length) {
      throw new Error('You are not a participant in this game.');
    }

    const nextParticipantIds = nextParticipants.map((participant) => participant.userId);
    const nextFilledPositions = countFilledPositions(nextParticipants);
    const nextPlayerCount = nextParticipants.length;
    const maxPlayers = Number(game.maxPlayers ?? 0);
    const nextStatus = game.status === 'closed' ? 'closed' : nextPlayerCount >= maxPlayers ? 'full' : 'open';

    transaction.update(gameRef, {
      participants: nextParticipants,
      participantIds: nextParticipantIds,
      filledPositions: nextFilledPositions,
      playerCount: nextPlayerCount,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });

    const requestSnap = await transaction.get(requestRef);
    if (requestSnap.exists() && String(requestSnap.data().status ?? '') === 'approved') {
      transaction.update(requestRef, {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
    }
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

  const gameRef = doc(firestore, COLLECTIONS.games, payload.gameId);
  const participantRequestRef = doc(
    firestore,
    COLLECTIONS.joinRequests,
    buildJoinRequestId(payload.gameId, payload.participantId)
  );

  await runTransaction(firestore, async (transaction) => {
    const gameSnap = await transaction.get(gameRef);
    if (!gameSnap.exists()) throw new Error('Game not found.');

    const game = gameSnap.data();
    if (String(game.creatorId ?? '') !== payload.reviewerId) {
      throw new Error('Only host can remove participants.');
    }
    if (String(game.creatorId ?? '') === payload.participantId) {
      throw new Error('Host cannot be removed from own game.');
    }

    const participants = Array.isArray(game.participants)
      ? (game.participants as GameParticipant[])
      : [];
    const nextParticipants = participants.filter((participant) => participant.userId !== payload.participantId);
    if (nextParticipants.length === participants.length) {
      throw new Error('Participant not found in this game.');
    }

    const nextParticipantIds = nextParticipants.map((participant) => participant.userId);
    const nextFilledPositions = countFilledPositions(nextParticipants);
    const nextPlayerCount = nextParticipants.length;
    const maxPlayers = Number(game.maxPlayers ?? 0);
    const nextStatus = game.status === 'closed' ? 'closed' : nextPlayerCount >= maxPlayers ? 'full' : 'open';

    transaction.update(gameRef, {
      participants: nextParticipants,
      participantIds: nextParticipantIds,
      filledPositions: nextFilledPositions,
      playerCount: nextPlayerCount,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });

    const participantRequestSnap = await transaction.get(participantRequestRef);
    if (participantRequestSnap.exists() && String(participantRequestSnap.data().status ?? '') === 'approved') {
      transaction.update(participantRequestRef, {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
    }
  });
};

export const subscribeGameChat = (gameId: string, onData: (messages: GameChatMessage[]) => void) => {
  const messagesQuery = query(
    collection(firestore, COLLECTIONS.games, gameId, 'messages'),
    orderBy('createdAt', 'asc')
  );
  return onSnapshot(
    messagesQuery,
    (snapshot) => {
      const mapped = snapshot.docs.map((item) =>
        mapGameChatMessage(item.id, item.data() as Record<string, unknown>)
      );
      onData(mapped);
    },
    (error) => {
      console.error('subscribeGameChat failed:', error);
      onData([]);
    }
  );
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

  const gameRef = doc(firestore, COLLECTIONS.games, payload.gameId);
  const messageRef = doc(collection(firestore, COLLECTIONS.games, payload.gameId, 'messages'));

  await runTransaction(firestore, async (transaction) => {
    const gameSnap = await transaction.get(gameRef);
    if (!gameSnap.exists()) throw new Error('Game not found.');
    const game = gameSnap.data();
    const isHost = String(game.creatorId ?? '') === payload.senderId;
    const participantIds = Array.isArray(game.participantIds) ? (game.participantIds as string[]) : [];
    const isParticipant = participantIds.includes(payload.senderId);
    if (!isHost && !isParticipant) {
      throw new Error('Only host and accepted players can chat in this match.');
    }

    transaction.set(messageRef, {
      gameId: payload.gameId,
      senderId: payload.senderId,
      senderName: payload.senderName,
      senderPhotoURL: payload.senderPhotoURL ?? null,
      text: cleanText,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
};
