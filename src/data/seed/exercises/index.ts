import { CORE_CARDIO } from './coreCardio';
import { LOWER } from './lower';
import { MOBILITY } from './mobility';
import { UPPER } from './upper';
import type { ExerciseSeed } from './build';

export type { ExerciseSeed } from './build';

export const EXERCISE_SEEDS: ExerciseSeed[] = [...UPPER, ...LOWER, ...CORE_CARDIO, ...MOBILITY];

/** Bump when seed content changes; existing installs get updated seeds on next launch. */
export const SEED_VERSION = 1;
