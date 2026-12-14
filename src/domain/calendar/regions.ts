import type { Circuit, Exercise } from '../types';
import { BODY_REGIONS } from '../../data/seed/taxonomy';

const REGION_KEYS = new Set(BODY_REGIONS.map((r) => r.key).filter((k) => k !== 'fullBody'));
export const regionLabel = (k: string) => BODY_REGIONS.find((r) => r.key === k)?.label ?? k;

/**
 * Body regions a workout really trains: those in at least a third of its main exercises.
 * Warm-up and cool-down don't count, and "Full Body" is too broad to warn about.
 */
export function workoutRegions(c: Circuit | undefined, exMap: Map<string, Exercise>): string[] {
  if (!c) return [];
  const items = c.blocks.filter((b) => b.kind === 'main').flatMap((b) => b.exercises);
  if (!items.length) return [];
  const count = new Map<string, number>();
  for (const x of items) for (const k of exMap.get(x.exerciseId)?.categoryKeys ?? []) if (REGION_KEYS.has(k)) count.set(k, (count.get(k) ?? 0) + 1);
  return [...count].filter(([, n]) => n / items.length >= 1 / 3).map(([k]) => k);
}
