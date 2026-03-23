# Firestore Schema (MVP)

## Collections

- `users/{userId}`
  - `displayName: string`
  - `email: string`
  - `city: string`
  - `photoURL?: string`
  - `preferredPositions: string[]`
  - `createdAt: timestamp`
  - `updatedAt: timestamp`

- `games/{gameId}`
  - `creatorId: string`
  - `creatorName: string`
  - `creatorPhotoURL?: string`
  - `stadiumId: string`
  - `stadiumName: string`
  - `stadiumCity: string`
  - `latitude: number`
  - `longitude: number`
  - `startsAt: number (ms epoch)`
  - `format: "5v5" | "6v6" | "7v7" | "8v8" | "11v11"`
  - `maxPlayers: number`
  - `playerCount: number`
  - `status: "open" | "full" | "closed"`
  - `requiredPositions: { position: string; count: number }[]`
  - `filledPositions: { position: string; count: number }[]`
  - `participants: { userId; displayName; photoURL?; position; joinedAt }[]`
  - `participantIds: string[]`
  - `createdAt: timestamp`
  - `updatedAt: timestamp`

- `joinRequests/{requestId}`
  - `requestId` format: `{gameId}_{requesterId}` (one active request document per user/game)
  - `gameId: string`
  - `gameCreatorId: string`
  - `gameStadiumName: string`
  - `gameStartsAt: number (ms epoch)`
  - `requesterId: string`
  - `requesterName: string`
  - `requesterPhotoURL?: string`
  - `requesterCity?: string`
  - `requestedPosition: string`
  - `status: "pending" | "approved" | "rejected" | "cancelled"`
  - `createdAt: timestamp`
  - `updatedAt: timestamp`

## Consistency strategy

- `decideJoinRequest` runs in a Firestore transaction.
- It re-reads request + game documents.
- It only approves pending requests.
- It blocks approval if `playerCount >= maxPlayers`.
- It blocks approval when the requested position capacity is already reached.
- On approval it updates `participants`, `participantIds`, `filledPositions`, `playerCount`, and `status` atomically.
- Join requests are de-duplicated by deterministic request document id.
