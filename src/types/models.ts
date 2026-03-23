export type GameFormat = '5v5' | '6v6' | '7v7' | '8v8' | '11v11';

export type PositionCode =
  | 'GK'
  | 'CB'
  | 'LB'
  | 'RB'
  | 'CDM'
  | 'CM'
  | 'CAM'
  | 'LW'
  | 'RW'
  | 'ST';

export type MatchStatus = 'open' | 'full' | 'closed';
export type JoinRequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
export type GameVisibility = 'public' | 'private';
export type FormationCode =
  | '5v5-2-1-1'
  | '5v5-1-2-1'
  | '5v5-1-1-2'
  | '6v6-2-2-1'
  | '6v6-3-1-1'
  | '6v6-2-1-2'
  | '7v7-2-3-1'
  | '7v7-3-2-1'
  | '7v7-2-1-3'
  | '8v8-3-3-1'
  | '8v8-3-2-2'
  | '8v8-2-3-2'
  | '11v11-4-3-3'
  | '11v11-4-4-2'
  | '11v11-4-2-3-1';

export interface UserProfile {
  id: string;
  displayName: string;
  email: string;
  city: string;
  photoURL?: string;
  preferredPositions: PositionCode[];
  createdAt: number;
  updatedAt: number;
}

export interface Stadium {
  id: string;
  name: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  source: 'seed' | 'google';
}

export interface GameSlot {
  position: PositionCode;
  count: number;
}

export interface GameParticipant {
  userId: string;
  displayName: string;
  photoURL?: string;
  position: PositionCode;
  team?: 1 | 2;
  slotId?: string;
  joinedAt: number;
}

export interface Game {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorPhotoURL?: string;
  stadiumId: string;
  stadiumName: string;
  stadiumCity: string;
  latitude: number;
  longitude: number;
  startsAt: number;
  format: GameFormat;
  formation: FormationCode;
  maxPlayers: number;
  playerCount: number;
  status: MatchStatus;
  visibility: GameVisibility;
  requiredPositions: GameSlot[];
  filledPositions: GameSlot[];
  participants: GameParticipant[];
  participantIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface JoinRequest {
  id: string;
  gameId: string;
  gameCreatorId: string;
  requesterId: string;
  requesterName: string;
  requesterPhotoURL?: string;
  requesterCity?: string;
  gameStadiumName: string;
  gameStartsAt: number;
  requestedTeam: 1 | 2;
  requestedSlotId: string;
  requestedPosition: PositionCode;
  status: JoinRequestStatus;
  createdAt: number;
  updatedAt: number;
}

export interface GameChatMessage {
  id: string;
  gameId: string;
  senderId: string;
  senderName: string;
  senderPhotoURL?: string;
  text: string;
  createdAt: number;
  updatedAt: number;
}
