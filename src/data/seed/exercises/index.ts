import { CORE_CARDIO } from './coreCardio';
import { LOWER } from './lower';
import { MOBILITY } from './mobility';
import { UPPER } from './upper';
import { PUSHUPS, PUSHUP_IDS } from './pushups';
import { CRUNCHES, CRUNCH_IDS } from './crunches';
import { COLLECTION_IDS, EXTRA_ALIASES, HOLDS, LUNGES, PLANKS, SITUPS } from './collections';
import type { ExerciseSeed } from './build';

export type { ExerciseSeed } from './build';

const HIIT_TYPES = ['plyometric', 'cardio'];

/** Plyometric and conditioning moves also count as HIIT (added in seed v2). */
export const EXERCISE_SEEDS: ExerciseSeed[] = [...UPPER, ...LOWER, ...CORE_CARDIO, ...MOBILITY, ...PUSHUPS, ...CRUNCHES, ...LUNGES, ...SITUPS, ...PLANKS, ...HOLDS]
  .map((e) => (e.categoryKeys.some((k) => HIIT_TYPES.includes(k)) && !e.equipmentKeys.includes('cardioMachine') ? { ...e, categoryKeys: [...e.categoryKeys, 'hiit'] } : e))
  .map((e) => (PUSHUP_IDS.includes(e.id) ? { ...e, categoryKeys: [...e.categoryKeys, 'pushups'] } : e))
  .map((e) => (CRUNCH_IDS.includes(e.id) ? { ...e, categoryKeys: [...e.categoryKeys, 'crunches'] } : e))
  .map((e) => {
    const extra = Object.entries(COLLECTION_IDS).filter(([, ids]) => ids.includes(e.id)).map(([k]) => k);
    const aliases = EXTRA_ALIASES[e.id] ?? [];
    return extra.length || aliases.length ? { ...e, categoryKeys: [...e.categoryKeys, ...extra], aliases: [...e.aliases, ...aliases] } : e;
  });

/** Bump when seed content changes; existing installs get updated seeds on next launch. */
export const SEED_VERSION = 5;
