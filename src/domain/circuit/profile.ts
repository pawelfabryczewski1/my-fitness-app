import type { Circuit, CircuitExercise, Difficulty, Exercise } from '../types';
import { regionLabel, workoutRegions } from '../calendar/regions';
import { patternsOf } from '../coach/rules';

export const LEVELS: Difficulty[] = ['beginner', 'intermediate', 'advanced'];

export const mainItems = (c: Circuit | undefined): CircuitExercise[] => (c?.blocks ?? []).filter((b) => b.kind === 'main').flatMap((b) => b.exercises);

/** The level its main exercises suggest: advanced from a third of them, intermediate when at least half are above beginner. */
export function estimateLevel(c: Circuit, exMap: Map<string, Exercise>): Difficulty | undefined {
  const levels = mainItems(c).map((x) => exMap.get(x.exerciseId)?.difficulty).filter((d): d is Difficulty => !!d);
  if (!levels.length) return undefined;
  const share = (d: Difficulty) => levels.filter((x) => x === d).length / levels.length;
  if (share('advanced') >= 1 / 3) return 'advanced';
  return share('advanced') + share('intermediate') >= 1 / 2 ? 'intermediate' : 'beginner';
}

/** The level you chose for a workout, else the estimate from its exercises. */
export function workoutLevel(c: Circuit, exMap: Map<string, Exercise>): Difficulty | undefined {
  // Checked against the list, because a shared file may hold anything.
  return LEVELS.find((l) => l === c.difficulty) ?? estimateLevel(c, exMap);
}

/** Mobility, stretching and warm-up work makes up most of it. */
export function isMobilityWorkout(c: Circuit | undefined, exMap: Map<string, Exercise>): boolean {
  const items = mainItems(c);
  const easy = items.filter((x) => {
    const e = exMap.get(x.exerciseId);
    const p = e ? patternsOf(e) : [];
    return p.length > 0 && p.every((k) => k === 'mobility' || k === 'warmup');
  });
  return items.length > 0 && easy.length / items.length > 0.5;
}

/** What a workout is for, in a word or two: Mobility, Full body, or the one or two areas it trains most. */
export function workoutCategory(c: Circuit, exMap: Map<string, Exercise>): string | undefined {
  if (!mainItems(c).length) return undefined;
  if (isMobilityWorkout(c, exMap)) return 'Mobility';
  const regions = workoutRegions(c, exMap);
  if (regions.length === 2) return regions.map(regionLabel).join(', ');
  // One area names the workout only when at least half of it trains that area.
  const items = mainItems(c);
  const share = items.filter((x) => exMap.get(x.exerciseId)?.categoryKeys.includes(regions[0])).length / items.length;
  return regions.length === 1 && share >= 1 / 2 ? regionLabel(regions[0]) : 'Full body';
}
