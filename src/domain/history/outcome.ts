import type { PlayerState } from '../clock/playerClock';
import type { Circuit, Phase, SetLog, Timeline, WorkoutSession } from '../types';
import { exerciseHistories, type ExerciseHistory } from './records';
import { liveSessions } from './stats';

/** One log entry per planned set; what was never reached counts as skipped. */
export function sessionSets(timeline: Timeline, state: PlayerState): SetLog[] {
  return timeline.phases.filter((p) => p.kind === 'work').map((p): SetLog => {
    const r = state.results[p.index];
    const base = { circuitExerciseId: p.circuitExerciseId!, exerciseId: p.exerciseId!, blockIndex: p.blockIndex, round: p.round, side: p.side };
    return r ? { ...base, status: r.status, actualDurationMs: r.actualMs, reps: r.reps, weightKg: r.weightKg, ...(r.amrapRounds && { rounds: r.amrapRounds }) } : { ...base, status: 'skipped' };
  });
}

/** Position of an exercise in the whole plan, counted the way the workout card counts them. */
export function exerciseNumber(circuit: Circuit, p: Phase): number {
  return circuit.blocks.slice(0, p.blockIndex).reduce((n, b) => n + b.exercises.length, 0) + (p.exerciseIndex ?? 0) + 1;
}

/** Exercises of the plan with at least one set done, and those without any. An AMRAP block is one long set of all its exercises. */
export function exerciseTally(circuit: Circuit, sets: SetLog[]): { done: number; skipped: number } {
  const key = (block: number, id: string) => `${block}:${id}`;
  const did = new Set(sets.filter((x) => x.status === 'completed').map((x) => key(x.blockIndex, x.circuitExerciseId)));
  let done = 0;
  let total = 0;
  circuit.blocks.forEach((b, i) => {
    total += b.exercises.length;
    done += b.format?.type === 'amrap' ? (b.exercises[0] && did.has(key(i, b.exercises[0].id)) ? b.exercises.length : 0) : b.exercises.filter((x) => did.has(key(i, x.id))).length;
  });
  return { done, skipped: total - done };
}

/** Done and skipped exercises; a session without its plan is counted from its sets. */
export function sessionTally(s: WorkoutSession): { done: number; skipped: number } {
  if (s.circuitSnapshot?.blocks?.length) return exerciseTally(s.circuitSnapshot, s.sets);
  const all = new Set(s.sets.map((x) => x.exerciseId));
  const done = new Set(s.sets.filter((x) => x.status === 'completed').map((x) => x.exerciseId)).size;
  return { done, skipped: all.size - done };
}

/** Personal records this workout sets. A first result has nothing to beat, so it is not one. */
export function newRecords(sessions: WorkoutSession[], s: WorkoutSession): ExerciseHistory[] {
  const all = exerciseHistories([...liveSessions(sessions).filter((x) => x.id !== s.id), s]);
  return [...all.values()].filter((h) => h.previous && h.record.sessionId === s.id);
}
