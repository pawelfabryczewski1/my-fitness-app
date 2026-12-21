import type { Circuit } from '../types';

export const WORKOUT_SORTS = ['changed', 'created', 'name', 'nameDesc', 'shortest', 'longest', 'mostDone', 'done', 'favorites'] as const;
export type WorkoutSort = (typeof WORKOUT_SORTS)[number];

export interface SortContext { seconds: (id: string) => number; lastDone: (id: string) => number | undefined; timesDone: (id: string) => number }

/** Sorts a copy; equal workouts keep their order. 'changed' is the order the app already loads them in. */
export function sortWorkouts(circuits: Circuit[], sort: WorkoutSort, ctx: SortContext): Circuit[] {
  const name = (a: Circuit, b: Circuit) => a.name.localeCompare(b.name, 'en', { numeric: true });
  // Never done goes last.
  const done = (a: Circuit, b: Circuit) => (ctx.lastDone(b.id) ?? 0) - (ctx.lastDone(a.id) ?? 0);
  const changed = (a: Circuit, b: Circuit) => b.updatedAt - a.updatedAt;
  const by: Record<WorkoutSort, (a: Circuit, b: Circuit) => number> = {
    changed,
    created: (a, b) => b.createdAt - a.createdAt,
    name,
    nameDesc: (a, b) => name(b, a),
    shortest: (a, b) => ctx.seconds(a.id) - ctx.seconds(b.id),
    longest: (a, b) => ctx.seconds(b.id) - ctx.seconds(a.id),
    mostDone: (a, b) => ctx.timesDone(b.id) - ctx.timesDone(a.id) || done(a, b),
    done,
    favorites: (a, b) => Number(b.isFavorite) - Number(a.isFavorite) || changed(a, b),
  };
  return [...circuits].sort(by[sort]);
}
