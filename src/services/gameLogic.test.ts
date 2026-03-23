import { describe, expect, it } from 'vitest';

import {
  countFilledPositions,
  isPositionAvailable,
  sumRequiredPositions,
} from './gameLogic';
import { GameParticipant, GameSlot } from '../types/models';

describe('gameLogic', () => {
  it('counts filled positions from participants', () => {
    const participants: GameParticipant[] = [
      { userId: 'u1', displayName: 'A', position: 'GK', joinedAt: 1 },
      { userId: 'u2', displayName: 'B', position: 'CB', joinedAt: 2 },
      { userId: 'u3', displayName: 'C', position: 'CB', joinedAt: 3 },
    ];

    const filled = countFilledPositions(participants);

    expect(filled).toContainEqual({ position: 'GK', count: 1 });
    expect(filled).toContainEqual({ position: 'CB', count: 2 });
  });

  it('checks position availability against required capacities', () => {
    const required: GameSlot[] = [
      { position: 'GK', count: 1 },
      { position: 'CB', count: 2 },
    ];
    const filled: GameSlot[] = [
      { position: 'GK', count: 1 },
      { position: 'CB', count: 1 },
    ];

    expect(isPositionAvailable(required, filled, 'GK')).toBe(false);
    expect(isPositionAvailable(required, filled, 'CB')).toBe(true);
    expect(isPositionAvailable(required, filled, 'ST')).toBe(false);
  });

  it('sums requested positions', () => {
    const required: GameSlot[] = [
      { position: 'GK', count: 1 },
      { position: 'CB', count: 2 },
      { position: 'CM', count: 3 },
    ];
    expect(sumRequiredPositions(required)).toBe(6);
  });
});
