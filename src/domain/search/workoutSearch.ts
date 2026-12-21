import type { Circuit, Exercise } from '../types';
import { normalize } from './search';

export interface WorkoutHit {
  c: Circuit;
  /** Exercises that explain the match, when the workout's own name doesn't. */
  via: string[];
}

export interface WorkoutSearchContext {
  exercise: (id: string) => Exercise | undefined;
  /** Everything else a workout is known by: folder, journeys, categories, equipment. */
  labels: (c: Circuit) => string[];
  /** Best match first, or keep the order the workouts came in. */
  bestFirst?: boolean;
}

type Match = (text: string, word: string) => boolean;
const wordsOf = (s: string) => normalize(s).split(' ').filter(Boolean);
const startsWord: Match = (text, w) => wordsOf(text).some((x) => x.startsWith(w));
const partOfWord: Match = (text, w) => normalize(text).includes(w);

/**
 * Finds workouts by name, description, tag, label (see context) or the exercises inside (name or alias).
 * Every word of the query must match somewhere, also in the middle of a word. For a word of up to three
 * letters that is noise ("row" in "throw"), so it only counts when nothing starts with it.
 * "#tag" looks at tags only.
 */
export function searchWorkouts(circuits: Circuit[], query: string, ctx: WorkoutSearchContext): WorkoutHit[] {
  const words = wordsOf(query);
  if (!words.length) return circuits.map((c) => ({ c, via: [] }));
  if (query.trim().startsWith('#')) {
    return circuits.filter((c) => words.every((w) => c.tags.some((tag) => partOfWord(tag, w)))).map((c) => ({ c, via: [] }));
  }

  const inside = (c: Circuit, match: Match): string[] | undefined => {
    const labels = [c.name, ...c.tags, ...ctx.labels(c), c.description ?? ''];
    const rest = words.filter((w) => !labels.some((l) => match(l, w)));
    if (!rest.length) return [];
    const ids = [...new Set(c.blocks.flatMap((b) => b.exercises.map((x) => x.exerciseId)))];
    const exercises = ids.map(ctx.exercise).filter((e): e is Exercise => !!e && !e.deletedAt);
    // All leftover words must be in the same exercise: "goblet squat" is one move, not two.
    // A match by the exercise's own name explains more than one by an alias.
    const has = (n: string) => rest.every((w) => match(n, w));
    const named = exercises.filter((e) => has(e.name));
    const via = (named.length ? named : exercises.filter((e) => e.aliases.some(has))).map((e) => e.name);
    return via.length ? via : undefined;
  };
  // 0 and 1: in the name. 2: a word elsewhere starts with it. 3: it is somewhere inside a word.
  const rank = (c: Circuit): { rank: number; via: string[] } | undefined => {
    if (words.every((w) => startsWord(c.name, w))) return { rank: 0, via: [] };
    const start = inside(c, startsWord);
    if (words.every((w) => partOfWord(c.name, w))) return { rank: start ? 1 : 3, via: [] };
    if (start) return { rank: 2, via: start };
    const part = inside(c, partOfWord);
    return part && { rank: 3, via: part };
  };
  const hits = circuits.flatMap((c) => { const r = rank(c); return r ? [{ c, ...r }] : []; });
  const noise = words.some((w) => w.length < 4) && hits.some((h) => h.rank < 3);
  const kept = noise ? hits.filter((h) => h.rank < 3) : hits;
  return (ctx.bestFirst ? [...kept].sort((a, b) => a.rank - b.rank) : kept).map(({ c, via }) => ({ c, via }));
}
