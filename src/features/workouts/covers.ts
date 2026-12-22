import { mainItems } from '../../domain/circuit/profile';
import type { Circuit } from '../../domain/types';
import { illustrationOf } from './PictureCard';

/** Exercises of these workouts that have an illustration, most used first. */
export function coverChoices(workouts: Circuit[]): string[] {
  const n = new Map<string, number>();
  for (const w of workouts) for (const x of mainItems(w)) if (illustrationOf(x.exerciseId)) n.set(x.exerciseId, (n.get(x.exerciseId) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}
export const coverFallback = (workouts: Circuit[]) => coverChoices(workouts)[0];
