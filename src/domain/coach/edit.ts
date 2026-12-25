// Changes to a coach session before it is saved. Pure: every function returns a new session.
import type { Circuit, Exercise } from '../types';
import { summarizeCircuit } from '../summary/summary';
import { sessionToCircuit } from './plan';
import { isRun } from '../running/pace';
import { patternsOf } from './rules';
import type { CoachLevel, PlanBlock, PlanExercise, PlanSession } from './types';

export type Match = (x: PlanExercise) => Exercise | undefined;
/** Block and exercise position inside a session. */
export interface Spot { block: number; index: number }

export const sessionExercises = (s: PlanSession) => s.blocks.flatMap((b) => b.exercises);

/** How long the session takes once saved, worked out like on every workout card. */
export function sessionSeconds(s: PlanSession, match: Match): number {
  const byId = new Map(sessionExercises(s).map(match).filter((e): e is Exercise => !!e).map((e) => [e.id, e]));
  const circuit: Circuit = sessionToCircuit(s, match).circuit;
  return summarizeCircuit(circuit, (id) => byId.get(id)).totalSec;
}
export const sessionMinutes = (s: PlanSession, match: Match) => Math.max(1, Math.round(sessionSeconds(s, match) / 60));

const mapBlock = (s: PlanSession, block: number, fn: (list: PlanExercise[]) => PlanExercise[]): PlanSession => ({
  ...s, blocks: s.blocks.map((b, i): PlanBlock => (i === block ? { ...b, exercises: fn(b.exercises) } : b)).filter((b) => b.exercises.length),
});

export const patchExercise = (s: PlanSession, at: Spot, patch: Partial<PlanExercise>) =>
  mapBlock(s, at.block, (l) => l.map((x, i) => (i === at.index ? { ...x, ...patch } : x)));
export const removeExercise = (s: PlanSession, at: Spot) => mapBlock(s, at.block, (l) => l.filter((_, i) => i !== at.index));

/** The first number of "8–10/side"; reps are kept as text because plans use ranges. */
export const repsOf = (x: PlanExercise) => (x.reps ? parseInt(/\d+/.exec(x.reps)?.[0] ?? '', 10) || undefined : undefined);
export const withReps = (x: PlanExercise, n: number): Partial<PlanExercise> => ({ reps: `${n}${/side|each|per (?:leg|arm)/i.test(x.reps ?? '') ? '/side' : ''}` });

/** The same dose for another exercise; time or reps follow what the new one is counted in. */
function doseFor(e: Exercise, like: PlanExercise | undefined): PlanExercise {
  const timed = e.defaultMode === 'time';
  const side = e.isUnilateral ? '/side' : '';
  return {
    name: e.name, library_id: e.id, sets: like?.sets ?? 1,
    reps: timed ? null : `${(like && repsOf(like)) ?? e.defaultReps ?? 10}${side}`,
    duration_sec: timed ? like?.duration_sec ?? e.defaultDurationSec ?? 30 : null,
    distance: null, intensity: like?.intensity ?? null, rest_sec: like?.rest_sec ?? 30, tempo: null, cues: e.formCues.slice(0, 2), regression: null, progression: null,
  };
}
export const swapExercise = (s: PlanSession, at: Spot, e: Exercise) =>
  mapBlock(s, at.block, (l) => l.map((x, i) => (i === at.index ? doseFor(e, x) : x)));

/** Added at the end of the last working block, with that block's sets and rest. */
export function addExercises(s: PlanSession, list: Exercise[]): PlanSession {
  const work = s.blocks.map((b) => b.name !== 'warm-up' && b.name !== 'cool-down').lastIndexOf(true);
  if (work < 0) return { ...s, blocks: [...s.blocks.filter((b) => b.name === 'warm-up'), { name: 'main', exercises: list.map((e) => doseFor(e, undefined)) }, ...s.blocks.filter((b) => b.name === 'cool-down')] };
  return mapBlock(s, work, (l) => [...l, ...list.map((e) => doseFor(e, l.at(-1)))]);
}

const KIND_TAGS = ['ladder', 'fastFeet', 'plyometric', 'mobility', 'stretches', 'foamRoll', 'cardio', 'strength', 'warmup'];
const RANK: Record<CoachLevel, number> = { beginner: 0, intermediate: 1, advanced: 2 };

/** Library exercises that do the same job, best first: same movement, same main muscles, same kind, your equipment and level. */
export function alternatives(of: Exercise, library: Exercise[], available: Set<string>, level: CoachLevel, exclude: Set<string>, max = 8): Exercise[] {
  const patterns = patternsOf(of);
  const kinds = KIND_TAGS.filter((k) => of.categoryKeys.includes(k));
  return library
    .filter((e) => !e.deletedAt && e.id !== of.id && !exclude.has(e.id) && (isRun(of) || !isRun(e)) && RANK[e.difficulty] <= Math.max(RANK[level], RANK[of.difficulty]) && e.equipmentKeys.every((k) => available.has(k)))
    .map((e) => {
      const muscles = e.primaryMuscles.filter((m) => of.primaryMuscles.includes(m)).length;
      const kind = kinds.filter((k) => e.categoryKeys.includes(k)).length;
      const same = patternsOf(e).some((p) => patterns.includes(p)) ? 1 : 0;
      return { e, fit: muscles + kind, score: same * 3 + muscles * 2 + kind * 1.5 - Math.abs(RANK[e.difficulty] - RANK[of.difficulty]) + (e.isFavorite ? 1 : 0) };
    })
    .filter((x) => x.fit >= 2)
    .sort((a, b) => b.score - a.score || a.e.name.localeCompare(b.e.name))
    .slice(0, max).map((x) => x.e);
}
