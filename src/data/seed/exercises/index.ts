import { CORE_CARDIO } from './coreCardio';
import { LOWER } from './lower';
import { MOBILITY } from './mobility';
import { UPPER } from './upper';
import { PUSHUPS, PUSHUP_IDS } from './pushups';
import { CRUNCHES, CRUNCH_IDS } from './crunches';
import { COLLECTION_IDS, EXTRA_ALIASES, HOLDS, LUNGES, PLANKS, SITUPS } from './collections';
import { CARDIO_MOVES, COLLECTION2_IDS, EXTRA2_ALIASES, JUMPS, SQUATS } from './collections2';
import { ABS, ABS_ALIASES, ABS_IDS } from './abs';
import { COMBOS, COMBO_ALIASES, COMBO_IDS } from './combos';
import { JOURNEY_MOVES } from './journeyMoves';
import { ISOMETRIC, ISOMETRIC_ALIASES, ISOMETRIC_IDS } from './isometric';
import { EXPLOSIVE, EXPLOSIVE_ALIASES, EXPLOSIVE_IDS } from './explosive';
import { BANDS, BAND_ALIASES, BAND_IDS } from './bands';
import { DUMBBELLS, DUMBBELL_ALIASES, DUMBBELL_IDS } from './dumbbells';
import { KETTLEBELLS, KETTLEBELL_ALIASES, KETTLEBELL_IDS } from './kettlebells';
import { SPLITS, SPLIT_ALIASES, SPLIT_IDS } from './splits';
import { STRETCHES, STRETCH_ALIASES, STRETCH_IDS } from './stretches';
import { TRX_MOVES, TRX_ALIASES, TRX_IDS } from './trx';
import { MIXED, MIXED_ALIASES, MIXED_EQUIPMENT, MIXED_IDS } from './mixed';
import { PLYO_FEET, PLYO_FEET_ALIASES, PLYO_FEET_IDS } from './plyoFeet';
import { MOBILITY_SETS, MOBILITY_SET_ALIASES, MOBILITY_SET_EQUIPMENT, MOBILITY_SET_EXISTING } from './mobilitySets';
import { VARIATIONS } from './variations';
import { GOAL_KICK_MOVES } from './goalKick';
import { REEL_MOVES } from './reels';
import { DAILY_MOVES } from './daily';
import { NOT_HIIT, RUNNING } from './running';
import { withDeepMuscles } from './deepMuscles';
import type { ExerciseSeed } from './build';

export type { ExerciseSeed } from './build';

const HIIT_TYPES = ['plyometric', 'cardio'];

/** Plyometric and conditioning moves also count as HIIT (added in seed v2). */
export const EXERCISE_SEEDS: ExerciseSeed[] = [...UPPER, ...LOWER, ...CORE_CARDIO, ...MOBILITY, ...PUSHUPS, ...CRUNCHES, ...LUNGES, ...SITUPS, ...PLANKS, ...HOLDS, ...SQUATS, ...JUMPS, ...CARDIO_MOVES, ...ABS, ...COMBOS, ...JOURNEY_MOVES, ...ISOMETRIC, ...EXPLOSIVE, ...BANDS, ...DUMBBELLS, ...KETTLEBELLS, ...SPLITS, ...STRETCHES, ...TRX_MOVES, ...MIXED, ...PLYO_FEET, ...MOBILITY_SETS, ...VARIATIONS, ...GOAL_KICK_MOVES, ...REEL_MOVES, ...DAILY_MOVES, ...RUNNING]
  .map((e) => {
    const extra = { 'ex_farmer-carry': ['kettlebell'], ...MIXED_EQUIPMENT, ...MOBILITY_SET_EQUIPMENT }[e.id]; // also works with this kit (seed v15+)
    return extra ? { ...e, equipmentKeys: [...new Set([...e.equipmentKeys, ...extra])] } : e;
  })
  .map((e) => (e.categoryKeys.some((k) => HIIT_TYPES.includes(k)) && !e.equipmentKeys.includes('cardioMachine') && !NOT_HIIT.includes(e.id) ? { ...e, categoryKeys: [...e.categoryKeys, 'hiit'] } : e))
  .map((e) => (PUSHUP_IDS.includes(e.id) ? { ...e, categoryKeys: [...e.categoryKeys, 'pushups'] } : e))
  .map((e) => (CRUNCH_IDS.includes(e.id) ? { ...e, categoryKeys: [...e.categoryKeys, 'crunches'] } : e))
  .map((e) => {
    const extra = [...Object.entries(COLLECTION_IDS), ...Object.entries(COLLECTION2_IDS), ['abs', ABS_IDS] as [string, string[]], ['cardioMoves', COMBO_IDS] as [string, string[]], ['holds', ISOMETRIC_IDS] as [string, string[]], ['isometric', ISOMETRIC_IDS] as [string, string[]], ['explosiveHiit', EXPLOSIVE_IDS] as [string, string[]], ['transitions', [...COMBO_IDS, ...COMBOS.map((x) => x.id)]] as [string, string[]], ['bands', BAND_IDS] as [string, string[]], ['dumbbells', DUMBBELL_IDS] as [string, string[]], ['kettlebells', KETTLEBELL_IDS] as [string, string[]], ['splits', SPLIT_IDS] as [string, string[]], ['stretches', STRETCH_IDS] as [string, string[]], ['trxMoves', TRX_IDS] as [string, string[]], ...Object.entries(MIXED_IDS), ...Object.entries(PLYO_FEET_IDS), ['mobilitySets', [...MOBILITY_SETS.map((x) => x.id), ...MOBILITY_SET_EXISTING]] as [string, string[]]]
      .filter(([k, ids]) => ids.includes(e.id) && !e.categoryKeys.includes(k)).map(([k]) => k);
    const aliases = [...(EXTRA_ALIASES[e.id] ?? []), ...(EXTRA2_ALIASES[e.id] ?? []), ...(ABS_ALIASES[e.id] ?? []), ...(COMBO_ALIASES[e.id] ?? []), ...(ISOMETRIC_ALIASES[e.id] ?? []), ...(EXPLOSIVE_ALIASES[e.id] ?? []), ...(BAND_ALIASES[e.id] ?? []), ...(DUMBBELL_ALIASES[e.id] ?? []), ...(KETTLEBELL_ALIASES[e.id] ?? []), ...(SPLIT_ALIASES[e.id] ?? []), ...(STRETCH_ALIASES[e.id] ?? []), ...(TRX_ALIASES[e.id] ?? []), ...(MIXED_ALIASES[e.id] ?? []), ...(PLYO_FEET_ALIASES[e.id] ?? []), ...(MOBILITY_SET_ALIASES[e.id] ?? [])];
    return extra.length || aliases.length ? { ...e, categoryKeys: [...new Set([...e.categoryKeys, ...extra])], aliases: [...e.aliases, ...aliases] } : e;
  })
  .map(withDeepMuscles);

/** Bump when seed content changes; existing installs get updated seeds on next launch. */
export const SEED_VERSION = 31;
