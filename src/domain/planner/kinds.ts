// Which one kind of training a workout is, and the facts the planner keeps of it.
import { workoutCategory, workoutLevel } from '../circuit/profile';
import { summarizeCircuit } from '../summary/summary';
import type { Circuit, Exercise } from '../types';
import { TRAINING_TYPES, type PlanSnapshot, type TrainingType } from './types';

/** Raise when the order or the words below change. */
export const TYPE_RULES_VERSION = 1;

/** By tag, first match wins: a day-after reset tagged Recovery and Mobility is Recovery. */
const BY_TAG: [TrainingType, string[]][] = [
  ['recovery', ['recovery', 'cool-down', 'cooldown']],
  ['warmup', ['warm-up', 'warmup', 'activation']],
  ['mobility', ['mobility', 'yoga', 'stretching', 'flexibility', 'splits']],
  ['core', ['core', 'abs']],
  ['power', ['power', 'plyometrics', 'jumps']],
  ['agility', ['agility', 'speed', 'coordination', 'ladder']],
  ['cardio', ['conditioning', 'hiit', 'cardio', 'finisher', 'jump rope']],
  ['balance', ['balance']],
  ['strength', ['strength', 'hypertrophy', 'push-ups', 'pull-ups', 'dumbbells', 'kettlebells', 'barbell', 'bands', 'cable', 'trx', 'medicine ball', 'stability ball', 'legs', 'glutes']],
  ['fullBody', ['full body', 'full-body']],
];

/** Editors' choice for a ready-made workout whose tags say something else, by its fixed id. */
export const TYPE_OVERRIDES: Record<string, TrainingType> = {};

export function trainingType(c: Circuit, exMap: Map<string, Exercise>): TrainingType {
  const own = TRAINING_TYPES.find((x) => x === c.trainingType) ?? TYPE_OVERRIDES[c.id];
  if (own) return own;
  const tags = new Set(c.tags.map((x) => x.trim().toLowerCase()));
  const hit = BY_TAG.find(([, words]) => words.some((w) => tags.has(w)));
  if (hit) return hit[0];
  // No tag that says it: what its exercises train.
  const area = workoutCategory(c, exMap);
  if (!area) return 'other';
  if (area === 'Mobility') return 'mobility';
  if (area === 'Full body') return 'fullBody';
  return /core|abs/i.test(area) && !area.includes(',') ? 'core' : 'strength';
}

const known = new WeakMap<Map<string, Exercise>, WeakMap<Circuit, PlanSnapshot>>();
/** Worked out once per workout: the picker asks for all of them on every key press. */
export function snapshotOf(c: Circuit, exMap: Map<string, Exercise>): PlanSnapshot {
  let of = known.get(exMap);
  if (!of) known.set(exMap, (of = new WeakMap()));
  let s = of.get(c);
  if (!s) {
    const sum = summarizeCircuit(c, (id) => exMap.get(id));
    s = {
      name: c.name, seconds: sum.totalSec, ...(sum.approximate && { approx: true }), type: trainingType(c, exMap),
      level: workoutLevel(c, exMap), tags: [...new Set(c.tags)], equipment: sum.equipmentKeys,
    };
    of.set(c, s);
  }
  return s;
}

/** Whole minutes to keep free for a workout: never less than it takes. */
export const reservedMinutes = (seconds: number) => Math.max(1, Math.ceil(seconds / 60));
