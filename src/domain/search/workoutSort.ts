import type { Circuit } from '../types';

export const WORKOUT_SORTS = ['changed', 'done', 'name', 'shortest', 'longest'] as const;
export type WorkoutSort = (typeof WORKOUT_SORTS)[number];

/** Sorts a copy; equal workouts keep their order. 'changed' is the order the app already loads them in. */
export function sortWorkouts(circuits: Circuit[], sort: WorkoutSort, ctx: { seconds: (id: string) => number; lastDone: (id: string) => number | undefined }): Circuit[] {
  const by: Record<WorkoutSort, (a: Circuit, b: Circuit) => number> = {
    changed: (a, b) => b.updatedAt - a.updatedAt,
    // Never done goes last.
    done: (a, b) => (ctx.lastDone(b.id) ?? 0) - (ctx.lastDone(a.id) ?? 0),
    name: (a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }),
    shortest: (a, b) => ctx.seconds(a.id) - ctx.seconds(b.id),
    longest: (a, b) => ctx.seconds(b.id) - ctx.seconds(a.id),
  };
  return [...circuits].sort(by[sort]);
}
