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

/** Remembers the plain form of a text: a list asks for the same names on every key press. */
const plain = new Map<string, string>();
function normalized(s: string): string {
  let n = plain.get(s);
  if (n === undefined) {
    if (plain.size > 20_000) plain.clear();
    plain.set(s, (n = normalize(s)));
  }
  return n;
}

type Match = (text: string, word: string) => boolean;
const wordsOf = (s: string) => normalized(s).split(' ').filter(Boolean);
const startsWord: Match = (text, w) => wordsOf(text).some((x) => x.startsWith(w));
const partOfWord: Match = (text, w) => normalized(text).includes(w);

/** How many slips turn `a` into `b`: a wrong, missing, extra or swapped letter. Stops counting above `max`. */
export function slips(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before: number[] = [], prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    if (Math.min(...row) > max) return max + 1;
    before = prev;
    prev = row;
  }
  return prev[b.length];
}

/** The query with mistyped words replaced by the nearest word these workouts know ("sqaut" is "squat"). Undefined when nothing is near. */
function corrected(circuits: Circuit[], words: string[], ctx: WorkoutSearchContext): string | undefined {
  const known = new Map<string, number>();
  const add = (text: string) => { for (const w of wordsOf(text)) if (w.length > 3) known.set(w, (known.get(w) ?? 0) + 1); };
  const seen = new Set<string>();
  for (const c of circuits) {
    [c.name, ...c.tags, ...ctx.labels(c)].forEach(add);
    for (const b of c.blocks) for (const x of b.exercises) {
      if (seen.has(x.exerciseId)) continue;
      seen.add(x.exerciseId);
      const ex = ctx.exercise(x.exerciseId);
      if (ex && !ex.deletedAt) [ex.name, ...ex.aliases].forEach(add);
    }
  }
  let changed = false;
  const out = words.map((w) => {
    if (w.length < 4 || [...known.keys()].some((k) => k.includes(w))) return w;
    const max = w.length < 8 ? 1 : 2;
    let best: { word: string; d: number; n: number } | undefined;
    for (const [word, n] of known) {
      // The word may not be finished yet, so its beginning counts as well.
      const d = Math.min(slips(w, word, max), slips(w, word.slice(0, w.length), max) + 0.5);
      if (d <= max + 0.5 && (!best || d < best.d || (d === best.d && n > best.n))) best = { word, d, n };
    }
    if (!best) return w;
    changed = true;
    return best.word;
  });
  return changed ? out.join(' ') : undefined;
}

/**
 * Finds workouts by name, description, tag, label (see context) or the exercises inside (name or alias).
 * Every word of the query must match somewhere, also in the middle of a word. For a word of up to three
 * letters that is noise ("row" in "throw"), so it only counts when nothing starts with it.
 * "#tag" looks at tags only. When nothing matches, words that look mistyped are tried in their nearest known spelling.
 */
export function searchWorkouts(circuits: Circuit[], query: string, ctx: WorkoutSearchContext): WorkoutHit[] {
  const hits = exactSearch(circuits, query, ctx);
  if (hits.length || query.trim().startsWith('#')) return hits;
  const again = corrected(circuits, wordsOf(query), ctx);
  return again ? exactSearch(circuits, again, ctx) : hits;
}

function exactSearch(circuits: Circuit[], query: string, ctx: WorkoutSearchContext): WorkoutHit[] {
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
