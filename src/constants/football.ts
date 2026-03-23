import { FormationCode, GameFormat, PositionCode } from '@/src/types/models';

export const GAME_FORMATS: { label: string; value: GameFormat; maxPlayers: number }[] = [
  { label: '5v5', value: '5v5', maxPlayers: 10 },
  { label: '6v6', value: '6v6', maxPlayers: 12 },
  { label: '7v7', value: '7v7', maxPlayers: 14 },
  { label: '8v8', value: '8v8', maxPlayers: 16 },
  { label: '11v11', value: '11v11', maxPlayers: 22 },
];

export const POSITION_OPTIONS: PositionCode[] = [
  'GK',
  'CB',
  'LB',
  'RB',
  'CDM',
  'CM',
  'CAM',
  'LW',
  'RW',
  'ST',
];

export interface FormationSlot {
  id: string;
  position: PositionCode;
  team: 1 | 2;
  x: number;
  y: number;
}

interface TeamSeedSlot {
  position: PositionCode;
  x: number;
  y: number;
}

interface FormationTemplate {
  code: FormationCode;
  label: string;
  slots: FormationSlot[];
}

const buildTwoTeamSlots = (teamA: TeamSeedSlot[]) => {
  const top = teamA.map((slot, index) => ({
    id: `a-${index + 1}`,
    position: slot.position,
    team: 1 as const,
    x: slot.x,
    y: slot.y,
  }));
  const bottom = teamA.map((slot, index) => ({
    id: `b-${index + 1}`,
    position: slot.position,
    team: 2 as const,
    x: slot.x,
    y: 100 - slot.y,
  }));
  return [...top, ...bottom];
};

export const FORMATIONS_BY_FORMAT: Record<GameFormat, FormationTemplate[]> = {
  '5v5': [
    {
      code: '5v5-2-1-1',
      label: '2-1-1 (Balanced)',
      slots: buildTwoTeamSlots([
        { position: 'GK', x: 50, y: 90 },
        { position: 'CB', x: 35, y: 72 },
        { position: 'RB', x: 65, y: 72 },
        { position: 'CM', x: 50, y: 52 },
        { position: 'ST', x: 50, y: 27 },
      ]),
    },
    {
      code: '5v5-1-2-1',
      label: '1-2-1 (Diamond)',
      slots: buildTwoTeamSlots([
        { position: 'GK', x: 50, y: 90 },
        { position: 'CB', x: 50, y: 73 },
        { position: 'CM', x: 40, y: 53 },
        { position: 'CM', x: 60, y: 53 },
        { position: 'ST', x: 50, y: 27 },
      ]),
    },
    {
      code: '5v5-1-1-2',
      label: '1-1-2 (Attacking)',
      slots: buildTwoTeamSlots([
        { position: 'GK', x: 50, y: 90 },
        { position: 'CB', x: 50, y: 72 },
        { position: 'CM', x: 50, y: 55 },
        { position: 'LW', x: 40, y: 30 },
        { position: 'RW', x: 60, y: 30 },
      ]),
    },
  ],
  '6v6': [
    {
      code: '6v6-2-2-1',
      label: '2-2-1',
      slots: buildTwoTeamSlots([
        { position: 'GK', x: 50, y: 90 },
        { position: 'LB', x: 36, y: 73 },
        { position: 'RB', x: 64, y: 73 },
        { position: 'CM', x: 40, y: 54 },
        { position: 'CM', x: 60, y: 54 },
        { position: 'ST', x: 50, y: 28 },
      ]),
    },
    {
      code: '6v6-3-1-1',
      label: '3-1-1',
      slots: buildTwoTeamSlots([
        { position: 'GK', x: 50, y: 90 },
        { position: 'LB', x: 30, y: 74 },
        { position: 'CB', x: 50, y: 76 },
        { position: 'RB', x: 70, y: 74 },
        { position: 'CM', x: 50, y: 55 },
        { position: 'ST', x: 50, y: 28 },
      ]),
    },
    {
      code: '6v6-2-1-2',
      label: '2-1-2',
      slots: buildTwoTeamSlots([
        { position: 'GK', x: 50, y: 90 },
        { position: 'CB', x: 38, y: 73 },
        { position: 'CB', x: 62, y: 73 },
        { position: 'CM', x: 50, y: 55 },
        { position: 'LW', x: 40, y: 30 },
        { position: 'RW', x: 60, y: 30 },
      ]),
    },
  ],
  '7v7': [
    {
      code: '7v7-2-3-1',
      label: '2-3-1',
      slots: buildTwoTeamSlots([
        { position: 'GK', x: 50, y: 90 },
        { position: 'LB', x: 36, y: 73 },
        { position: 'RB', x: 64, y: 73 },
        { position: 'CM', x: 35, y: 54 },
        { position: 'CM', x: 50, y: 57 },
        { position: 'CM', x: 65, y: 54 },
        { position: 'ST', x: 50, y: 28 },
      ]),
    },
    {
      code: '7v7-3-2-1',
      label: '3-2-1',
      slots: buildTwoTeamSlots([
        { position: 'GK', x: 50, y: 90 },
        { position: 'LB', x: 30, y: 74 },
        { position: 'CB', x: 50, y: 76 },
        { position: 'RB', x: 70, y: 74 },
        { position: 'CM', x: 42, y: 55 },
        { position: 'CM', x: 58, y: 55 },
        { position: 'ST', x: 50, y: 28 },
      ]),
    },
    {
      code: '7v7-2-1-3',
      label: '2-1-3',
      slots: buildTwoTeamSlots([
        { position: 'GK', x: 50, y: 90 },
        { position: 'CB', x: 38, y: 73 },
        { position: 'CB', x: 62, y: 73 },
        { position: 'CM', x: 50, y: 55 },
        { position: 'LW', x: 35, y: 33 },
        { position: 'ST', x: 50, y: 27 },
        { position: 'RW', x: 65, y: 33 },
      ]),
    },
  ],
  '8v8': [
    {
      code: '8v8-3-3-1',
      label: '3-3-1',
      slots: buildTwoTeamSlots([
        { position: 'GK', x: 50, y: 90 },
        { position: 'LB', x: 30, y: 74 },
        { position: 'CB', x: 50, y: 76 },
        { position: 'RB', x: 70, y: 74 },
        { position: 'CM', x: 34, y: 54 },
        { position: 'CM', x: 50, y: 57 },
        { position: 'CM', x: 66, y: 54 },
        { position: 'ST', x: 50, y: 28 },
      ]),
    },
    {
      code: '8v8-3-2-2',
      label: '3-2-2',
      slots: buildTwoTeamSlots([
        { position: 'GK', x: 50, y: 90 },
        { position: 'LB', x: 30, y: 74 },
        { position: 'CB', x: 50, y: 76 },
        { position: 'RB', x: 70, y: 74 },
        { position: 'CDM', x: 42, y: 56 },
        { position: 'CDM', x: 58, y: 56 },
        { position: 'LW', x: 40, y: 31 },
        { position: 'RW', x: 60, y: 31 },
      ]),
    },
    {
      code: '8v8-2-3-2',
      label: '2-3-2',
      slots: buildTwoTeamSlots([
        { position: 'GK', x: 50, y: 90 },
        { position: 'CB', x: 38, y: 73 },
        { position: 'CB', x: 62, y: 73 },
        { position: 'CM', x: 35, y: 54 },
        { position: 'CM', x: 50, y: 57 },
        { position: 'CM', x: 65, y: 54 },
        { position: 'ST', x: 43, y: 30 },
        { position: 'ST', x: 57, y: 30 },
      ]),
    },
  ],
  '11v11': [
    {
      code: '11v11-4-3-3',
      label: '4-3-3',
      slots: buildTwoTeamSlots([
        { position: 'GK', x: 50, y: 92 },
        { position: 'LB', x: 21, y: 75 },
        { position: 'CB', x: 41, y: 77 },
        { position: 'CB', x: 59, y: 77 },
        { position: 'RB', x: 79, y: 75 },
        { position: 'CM', x: 34, y: 57 },
        { position: 'CDM', x: 50, y: 60 },
        { position: 'CAM', x: 66, y: 57 },
        { position: 'LW', x: 24, y: 33 },
        { position: 'ST', x: 50, y: 27 },
        { position: 'RW', x: 76, y: 33 },
      ]),
    },
    {
      code: '11v11-4-4-2',
      label: '4-4-2',
      slots: buildTwoTeamSlots([
        { position: 'GK', x: 50, y: 92 },
        { position: 'LB', x: 21, y: 75 },
        { position: 'CB', x: 41, y: 77 },
        { position: 'CB', x: 59, y: 77 },
        { position: 'RB', x: 79, y: 75 },
        { position: 'LW', x: 24, y: 53 },
        { position: 'CM', x: 43, y: 57 },
        { position: 'CM', x: 57, y: 57 },
        { position: 'RW', x: 76, y: 53 },
        { position: 'ST', x: 44, y: 30 },
        { position: 'ST', x: 56, y: 30 },
      ]),
    },
    {
      code: '11v11-4-2-3-1',
      label: '4-2-3-1',
      slots: buildTwoTeamSlots([
        { position: 'GK', x: 50, y: 92 },
        { position: 'LB', x: 21, y: 75 },
        { position: 'CB', x: 41, y: 77 },
        { position: 'CB', x: 59, y: 77 },
        { position: 'RB', x: 79, y: 75 },
        { position: 'CDM', x: 43, y: 61 },
        { position: 'CDM', x: 57, y: 61 },
        { position: 'LW', x: 24, y: 45 },
        { position: 'CAM', x: 50, y: 47 },
        { position: 'RW', x: 76, y: 45 },
        { position: 'ST', x: 50, y: 29 },
      ]),
    },
  ],
};

export const getFormationOptions = (format: GameFormat) => FORMATIONS_BY_FORMAT[format];

export const getFormationTemplate = (format: GameFormat, formation: FormationCode) =>
  FORMATIONS_BY_FORMAT[format].find((item) => item.code === formation) ?? FORMATIONS_BY_FORMAT[format][0];

export const formationToRequiredPositions = (format: GameFormat, formation: FormationCode) => {
  const template = getFormationTemplate(format, formation);
  const counts: Partial<Record<PositionCode, number>> = {};
  for (const slot of template.slots) {
    counts[slot.position] = (counts[slot.position] ?? 0) + 1;
  }
  return Object.entries(counts).map(([position, count]) => ({
    position: position as PositionCode,
    count: Number(count ?? 0),
  }));
};

export const LEBANON_STADIUMS = [
  {
    id: 'stadium-city-arena',
    name: 'City Arena Sports Complex',
    city: 'Beirut',
    address: 'Downtown Beirut',
    latitude: 33.8938,
    longitude: 35.5018,
    source: 'seed' as const,
  },
  {
    id: 'stadium-riverside-park',
    name: 'Riverside Sports Park',
    city: 'Tripoli',
    address: 'Riverside District, Tripoli',
    latitude: 34.4335,
    longitude: 35.8441,
    source: 'seed' as const,
  },
  {
    id: 'stadium-sports-complex-north',
    name: 'Sports Complex North',
    city: 'Jounieh',
    address: 'Kaslik Road, Jounieh',
    latitude: 33.9808,
    longitude: 35.6175,
    source: 'seed' as const,
  },
  {
    id: 'stadium-metro-hub',
    name: 'Metro Sports Hub',
    city: 'Zahle',
    address: 'Main Street, Zahle',
    latitude: 33.8467,
    longitude: 35.902,
    source: 'seed' as const,
  },
];
