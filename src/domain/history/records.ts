import type { SetLog, WorkoutSession } from '../types';
import { completed, liveSessions } from './stats';

/** What an exercise is measured by: the weight once any was logged, else reps, else time under work. */
export type RecordKind = 'weight' | 'reps' | 'time';

/** The best set of one exercise in one workout. `value` is kg, reps or ms, depending on the kind. */
export interface BestSet { sessionId: string; at: number; value: number; /** Reps done at that weight (weight kind only). */ reps?: number }

export interface ExerciseHistory {
  exerciseId: string;
  kind: RecordKind;
  /** One entry per workout, oldest first. */
  points: BestSet[];
  /** The first workout that reached the best result so far. */
  record: BestSet;
  /** The best before that; missing when the first logged workout is still the best. */
  previous?: BestSet;
}

// Whole seconds: a timer that ran a few ms longer is not a new record.
const valueOf = (x: SetLog, kind: RecordKind) => (kind === 'weight' ? x.weightKg : kind === 'reps' ? x.reps : Math.round((x.actualDurationMs ?? 0) / 1000) * 1000) ?? 0;
/** More weight wins; at the same weight, more reps win. */
const beats = (a: BestSet, b: BestSet | undefined) => !b || a.value > b.value || (a.value === b.value && (a.reps ?? 0) > (b.reps ?? 0));

/** Every exercise with a logged result, in one pass over history. Skipped sets never count. */
export function exerciseHistories(sessions: WorkoutSession[]): Map<string, ExerciseHistory> {
  const perExercise = new Map<string, { session: WorkoutSession; sets: SetLog[] }[]>();
  for (const session of liveSessions(sessions).reverse()) {
    const here = new Map<string, SetLog[]>();
    for (const x of completed(session.sets)) here.set(x.exerciseId, [...(here.get(x.exerciseId) ?? []), x]);
    for (const [id, sets] of here) perExercise.set(id, [...(perExercise.get(id) ?? []), { session, sets }]);
  }

  const out = new Map<string, ExerciseHistory>();
  for (const [exerciseId, entries] of perExercise) {
    const all = entries.flatMap((e) => e.sets);
    const kind: RecordKind = all.some((x) => x.weightKg) ? 'weight' : all.some((x) => x.reps) ? 'reps' : 'time';
    const points: BestSet[] = [];
    let record: BestSet | undefined;
    let previous: BestSet | undefined;
    for (const { session, sets } of entries) {
      let best: BestSet | undefined;
      for (const x of sets) {
        const value = valueOf(x, kind);
        if (!value) continue;
        const candidate: BestSet = { sessionId: session.id, at: session.startedAt, value, ...(kind === 'weight' && x.reps ? { reps: x.reps } : {}) };
        if (beats(candidate, best)) best = candidate;
      }
      if (!best) continue;
      points.push(best);
      if (beats(best, record)) { previous = record; record = best; }
    }
    if (record) out.set(exerciseId, { exerciseId, kind, points, record, previous });
  }
  return out;
}

const seconds = (ms: number) => {
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min`;
};

const reps = (n: number) => `${n} rep${n === 1 ? '' : 's'}`;

export function formatValue(kind: RecordKind, value: number): string {
  return kind === 'weight' ? `${value} kg` : kind === 'reps' ? reps(value) : seconds(value);
}
export const formatBest = (kind: RecordKind, b: BestSet) => `${formatValue(kind, b.value)}${b.reps ? ` × ${b.reps}` : ''}`;

/** How much the record beat the one before it, e.g. "+2.5 kg"; undefined for a first result. */
export function formatGain({ kind, record, previous }: ExerciseHistory): string | undefined {
  if (!previous) return undefined;
  const gain = Math.round((record.value - previous.value) * 100) / 100;
  if (gain > 0) return `+${formatValue(kind, gain)}`;
  return `+${reps((record.reps ?? 0) - (previous.reps ?? 0))}`;
}

/** Round axis values covering the data, at most `max` steps apart. */
export function axisTicks(values: number[], max = 4): number[] {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const raw = (hi - lo || Math.max(hi * 0.2, 1)) / max;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const start = Math.max(0, Math.floor(lo / step) * step);
  const ticks = [start];
  while (ticks[ticks.length - 1] < hi || ticks.length < 3) ticks.push(Math.round((start + ticks.length * step) * 1000) / 1000);
  return ticks;
}
