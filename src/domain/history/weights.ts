// The weight lifted per exercise of a finished workout: which exercises have one, and filling it in afterwards.
import type { Exercise, ID, SetLog } from '../types';
import { completed } from './stats';

/** Equipment that has a weight worth writing down. */
const LOADED = new Set(['dumbbell', 'barbell', 'kettlebell', 'plates', 'medball', 'cable', 'machine', 'ankleWeights']);
export const MAX_KG = 500;

export interface WeightRow {
  exerciseId: ID;
  /** Finished sets of the exercise. */
  sets: number;
  /** Lowest and highest weight of those sets; missing when none has one. */
  kg?: [number, number];
}

/** Exercises with at least one finished set that use a weight, or already have one, in the order they were done. */
export function weightRows(sets: SetLog[], exMap: Map<ID, Exercise>): WeightRow[] {
  const by = new Map<ID, SetLog[]>();
  for (const x of completed(sets)) by.set(x.exerciseId, [...(by.get(x.exerciseId) ?? []), x]);
  return [...by].flatMap(([exerciseId, list]) => {
    const kgs = list.flatMap((x) => (x.weightKg ? [x.weightKg] : []));
    if (!kgs.length && !exMap.get(exerciseId)?.equipmentKeys.some((k) => LOADED.has(k))) return [];
    return [{ exerciseId, sets: list.length, ...(kgs.length && { kg: [Math.min(...kgs), Math.max(...kgs)] as [number, number] }) }];
  });
}

/** Gives every finished set of an exercise this weight; undefined takes it away. */
export const setWeight = (sets: SetLog[], exerciseId: ID, weightKg: number | undefined): SetLog[] =>
  sets.map((x) => (x.exerciseId === exerciseId && x.status === 'completed' ? { ...x, weightKg } : x));

/** "12,5" or "12.5"; empty = no weight. */
export function parseKg(text: string): { kg?: number; error?: true } {
  const s = text.trim().replace(',', '.');
  if (!s) return {};
  if (!/^\d{1,3}(?:\.\d{0,2})?$/.test(s) || Number(s) > MAX_KG) return { error: true };
  return Number(s) ? { kg: Number(s) } : {};
}
