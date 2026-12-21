import type { Circuit, Exercise } from '../types';
import { normalize } from './search';

export interface WorkoutHit {
  c: Circuit;
  /** Exercises that explain the match, when the workout's own name doesn't. */
  via: string[];
}

export interface WorkoutSearchContext {
  exercise: (id: string) => Exercise | undefined;
  folderName: (c: Circuit) => string | undefined;
  journeyNames: (c: Circuit) => string[];
}

const wordsOf = (s: string) => normalize(s).split(' ').filter(Boolean);
const startsWord = (text: string, w: string) => wordsOf(text).some((x) => x.startsWith(w));

/**
 * Finds workouts by name, tag, folder, journey or the exercises inside (name or alias).
 * Every word of the query must match somewhere, from the start of a word ("press" does not find
 * "compress"). Workouts whose name matches come first; otherwise the given order is kept.
 * "#tag" looks at tags only.
 */
export function searchWorkouts(circuits: Circuit[], query: string, ctx: WorkoutSearchContext): WorkoutHit[] {
  const words = wordsOf(query);
  if (!words.length) return circuits.map((c) => ({ c, via: [] }));
  if (query.trim().startsWith('#')) {
    return circuits.filter((c) => words.every((w) => c.tags.some((tag) => startsWord(tag, w)))).map((c) => ({ c, via: [] }));
  }
  const byName: WorkoutHit[] = [];
  const other: WorkoutHit[] = [];
  for (const c of circuits) {
    if (words.every((w) => startsWord(c.name, w))) { byName.push({ c, via: [] }); continue; }
    const labels = [c.name, ...c.tags, ctx.folderName(c) ?? '', ...ctx.journeyNames(c)];
    const rest = words.filter((w) => !labels.some((l) => startsWord(l, w)));
    const ids = [...new Set(c.blocks.flatMap((b) => b.exercises.map((x) => x.exerciseId)))];
    const exercises = rest.length ? ids.map(ctx.exercise).filter((e): e is Exercise => !!e && !e.deletedAt) : [];
    // All leftover words must be in the same exercise: "goblet squat" is one move, not two.
    // A match by the exercise's own name explains more than one by an alias.
    const has = (n: string) => rest.every((w) => startsWord(n, w));
    const named = exercises.filter((e) => has(e.name));
    const via = (named.length ? named : exercises.filter((e) => e.aliases.some(has))).map((e) => e.name);
    if (!rest.length || via.length) other.push({ c, via });
  }
  return [...byName, ...other];
}
