import { GameParticipant, GameSlot, PositionCode } from '@/src/types/models';

export const countFilledPositions = (participants: GameParticipant[]): GameSlot[] => {
  const counts: Partial<Record<PositionCode, number>> = {};
  for (const participant of participants) {
    counts[participant.position] = (counts[participant.position] ?? 0) + 1;
  }

  return Object.entries(counts).map(([position, count]) => ({
    position: position as PositionCode,
    count: Number(count ?? 0),
  }));
};

export const getPositionFillCount = (filledPositions: GameSlot[], position: PositionCode): number =>
  filledPositions.find((slot) => slot.position === position)?.count ?? 0;

export const getPositionCapacity = (requiredPositions: GameSlot[], position: PositionCode): number =>
  requiredPositions.find((slot) => slot.position === position)?.count ?? 0;

export const isPositionAvailable = (
  requiredPositions: GameSlot[],
  filledPositions: GameSlot[],
  requestedPosition: PositionCode
): boolean => {
  const capacity = getPositionCapacity(requiredPositions, requestedPosition);
  if (capacity <= 0) return false;
  const filled = getPositionFillCount(filledPositions, requestedPosition);
  return filled < capacity;
};

export const sumRequiredPositions = (requiredPositions: GameSlot[]): number =>
  requiredPositions.reduce((sum, slot) => sum + slot.count, 0);
