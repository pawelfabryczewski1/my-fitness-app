import { CORE_CARDIO } from './coreCardio';
import { LOWER } from './lower';
import { MOBILITY } from './mobility';
import { UPPER } from './upper';
import type { ExerciseSeed } from './build';

export type { ExerciseSeed } from './build';

const HIIT_TYPES = ['plyometric', 'cardio'];

/** Plyometric and conditioning moves also count as HIIT (added in seed v2). */
export const EXERCISE_SEEDS: ExerciseSeed[] = [...UPPER, ...LOWER, ...CORE_CARDIO, ...MOBILITY].map((e) =>
  e.categoryKeys.some((k) => HIIT_TYPES.includes(k)) && !e.equipmentKeys.includes('cardioMachine') ? { ...e, categoryKeys: [...e.categoryKeys, 'hiit'] } : e,
);

/** Bump when seed content changes; existing installs get updated seeds on next launch. */
export const SEED_VERSION = 2;
