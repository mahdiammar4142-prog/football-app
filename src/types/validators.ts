import { z } from 'zod';

import { GAME_FORMATS, POSITION_OPTIONS } from '@/src/constants/football';

export const signUpSchema = z.object({
  displayName: z.string().trim().min(2, 'Name is too short'),
  email: z.email('Invalid email'),
  password: z.string().min(6, 'Password should be at least 6 chars'),
  city: z.string().trim().min(2, 'City is required'),
});

export const createGameSchema = z.object({
  stadiumId: z.string().min(1, 'Stadium is required'),
  startsAt: z.number().int().min(Date.now(), 'Game time must be in the future'),
  format: z.enum(GAME_FORMATS.map((format) => format.value) as [string, ...string[]]),
  maxPlayers: z.number().int().min(10).max(22),
  requiredPositions: z.array(
    z.object({
      position: z.enum(POSITION_OPTIONS),
      count: z.number().int().min(1).max(22),
    })
  ),
});
