import type { Block, BlockFormat, Circuit, CircuitExercise } from '../types';
import { DESCRIPTIONS } from './descriptions';
import { createBlock, createCircuit, createCircuitExercise, type ExerciseDefaults } from '../circuit/factory';

type Item = { id: string } & Partial<Pick<CircuitExercise, 'mode' | 'durationSec' | 'reps' | 'notes'>> & {
  /** Timed one-side moves: share durationSec between the two sides (40 s → 20 s per side). */
  halvePerSide?: boolean;
};
export interface BlockSpec {
  kind?: Block['kind'];
  name?: string;
  rounds: number;
  restBetweenExercisesSec: number;
  restBetweenRoundsSec: number;
  format: BlockFormat;
  items: Item[];
}
export interface TemplateDef {
  key: string;
  name: string;
  summary: string;
  /** Saved as the workout's description. Missing = the one in descriptions.ts. */
  description?: string;
  tags: string[];
  restBetweenBlocksSec?: number;
  getReadySec?: number;
  /** Folder for ready-made workouts added on start. Missing = Ready-made. */
  folder?: string;
  blocks: BlockSpec[];
}

const t = (id: string, durationSec: number): Item => ({ id: `ex_${id}`, mode: 'time', durationSec });
const r = (id: string, reps: number): Item => ({ id: `ex_${id}`, mode: 'reps', reps });

const WARMUP: BlockSpec = {
  kind: 'warmup', rounds: 1, restBetweenExercisesSec: 0, restBetweenRoundsSec: 0, format: { type: 'circuit' },
  items: [t('jumping-jack', 30), t('arm-circles', 30), t('hip-circles', 30), t('worlds-greatest-stretch', 40)],
};
const COOLDOWN: BlockSpec = {
  kind: 'cooldown', rounds: 1, restBetweenExercisesSec: 0, restBetweenRoundsSec: 0, format: { type: 'circuit' },
  items: [t('standing-hamstring-stretch', 30), t('hip-flexor-stretch', 30), t('childs-pose', 45)],
};

export const BASE_TEMPLATES: TemplateDef[] = [
  {
    key: 'tabata', name: 'Tabata', summary: '20 s work / 10 s rest × 8 intervals, 2 moves alternating, 4 minutes', tags: ['Finisher'],
    blocks: [{ rounds: 4, restBetweenExercisesSec: 10, restBetweenRoundsSec: 10, format: { type: 'tabata' }, items: [t('jump-squat', 20), t('mountain-climber', 20)] }],
  },
  {
    key: 'hiit-40-20', name: 'HIIT 40/20', summary: '40 s work / 20 s rest, 6 exercises × 3 rounds', tags: ['HIIT'],
    blocks: [
      WARMUP,
      { rounds: 3, restBetweenExercisesSec: 20, restBetweenRoundsSec: 60, format: { type: 'circuit' },
        items: [t('jump-squat', 40), t('push-up', 40), t('kettlebell-swing', 40), t('reverse-lunge', 40), t('mountain-climber', 40), t('plank', 40)] },
      COOLDOWN,
    ],
  },
  {
    key: 'emom', name: 'EMOM 12', summary: 'Every minute on the minute, 12 minutes; rest what is left of each minute', tags: ['Conditioning'],
    blocks: [{ rounds: 4, restBetweenExercisesSec: 0, restBetweenRoundsSec: 0, format: { type: 'emom', minuteSec: 60, minutes: 12 },
      items: [r('kettlebell-swing', 15), r('push-up', 10), r('goblet-squat', 12)] }],
  },
  {
    key: 'amrap', name: 'AMRAP 15', summary: 'As many rounds as possible in 15 minutes', tags: ['Conditioning'],
    blocks: [{ rounds: 1, restBetweenExercisesSec: 0, restBetweenRoundsSec: 0, format: { type: 'amrap', capSec: 900 },
      items: [r('burpee', 8), r('goblet-squat', 12), r('single-arm-dumbbell-row', 10)] }],
  },
  {
    key: 'classic-circuit', name: 'Classic circuit', summary: '45 s work / 15 s rest, 3 rounds, warm-up and cool-down', tags: ['Full body'],
    restBetweenBlocksSec: 60,
    blocks: [
      WARMUP,
      { rounds: 3, restBetweenExercisesSec: 15, restBetweenRoundsSec: 90, format: { type: 'circuit' },
        items: [t('goblet-squat', 45), t('dumbbell-bench-press', 45), t('kettlebell-swing', 45), t('single-arm-dumbbell-row', 45), t('dumbbell-shoulder-press', 45), t('plank', 45)] },
      COOLDOWN,
    ],
  },
  {
    key: 'straight-sets', name: 'Straight sets', summary: '4 sets × 8 reps with a 2-minute rest timer', tags: ['Strength'],
    restBetweenBlocksSec: 120,
    blocks: [
      { name: 'Squat', rounds: 4, restBetweenExercisesSec: 0, restBetweenRoundsSec: 120, format: { type: 'straightSets', sets: 4 }, items: [r('barbell-back-squat', 8)] },
      { name: 'Bench', rounds: 4, restBetweenExercisesSec: 0, restBetweenRoundsSec: 120, format: { type: 'straightSets', sets: 4 }, items: [r('dumbbell-bench-press', 8)] },
    ],
  },
  {
    key: 'supersets', name: 'Supersets', summary: 'Pairs back to back, 90 s rest between rounds', tags: ['Hypertrophy'],
    restBetweenBlocksSec: 90,
    blocks: [
      { name: 'Superset A', rounds: 3, restBetweenExercisesSec: 0, restBetweenRoundsSec: 90, format: { type: 'superset' }, items: [r('dumbbell-bench-press', 10), r('single-arm-dumbbell-row', 10)] },
      { name: 'Superset B', rounds: 3, restBetweenExercisesSec: 0, restBetweenRoundsSec: 90, format: { type: 'superset' }, items: [r('goblet-squat', 12), r('dumbbell-shoulder-press', 10)] },
    ],
  },
];

/** Builds a new circuit from a template. Exercises missing from the library are skipped. */
export function circuitFromTemplate(def: TemplateDef, lookup: (id: string) => ExerciseDefaults | undefined, now = Date.now()): Circuit {
  const c = createCircuit(def.name, now);
  let n = 0;
  c.templateKey = def.key;
  const description = def.description ?? DESCRIPTIONS[def.key];
  if (description) c.description = description;
  c.tags = [...def.tags];
  if (def.restBetweenBlocksSec !== undefined) c.restBetweenBlocksSec = def.restBetweenBlocksSec;
  if (def.getReadySec !== undefined) c.getReadySec = def.getReadySec;
  c.blocks = def.blocks.map((spec) => {
    const kind = spec.kind ?? 'main';
    if (kind === 'main') n += 1;
    return createBlock(kind, {
      name: spec.name ?? (kind === 'main' ? `Block ${n}` : undefined),
      rounds: spec.rounds,
      restBetweenExercisesSec: spec.restBetweenExercisesSec,
      restBetweenRoundsSec: spec.restBetweenRoundsSec,
      format: spec.format,
      exercises: spec.items.flatMap((it) => {
        const ex = lookup(it.id);
        if (!ex) return [];
        const durationSec = it.halvePerSide && ex.isUnilateral && it.durationSec ? Math.round(it.durationSec / 2) : it.durationSec;
        return [createCircuitExercise(ex, { mode: it.mode, durationSec, reps: it.reps, notes: it.notes })];
      }),
    });
  });
  return c;
}

import { PRESET_TEMPLATES } from './presets';
import { ROAD_TEMPLATES } from './roads';
import { MOBILITY_TEMPLATES } from './mobility';
import { GOAL_KICK_TEMPLATES } from './goalKickTemplates';
import { SPEED_POWER_TEMPLATES } from './speedPower';
import { HIP_MOBILITY_TEMPLATES } from './hipMobility';
import { DAILY_GAME_DAY_TEMPLATES } from './dailyGameDay';
export const TEMPLATES: TemplateDef[] = [...BASE_TEMPLATES, ...PRESET_TEMPLATES, ...ROAD_TEMPLATES, ...MOBILITY_TEMPLATES, ...GOAL_KICK_TEMPLATES, ...SPEED_POWER_TEMPLATES, ...HIP_MOBILITY_TEMPLATES, ...DAILY_GAME_DAY_TEMPLATES];
