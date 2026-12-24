import { countsFor, sessionMix } from '../balance/analysis';
import { dateIn, zonedToUtc } from '../calendar/time';
import { isCompleted, liveSessions } from '../history/stats';
import { summarizeCircuit } from '../summary/summary';
import { buildTimeline } from '../timeline/buildTimeline';
import type { Circuit, CircuitExercise, Exercise, ID, SetLog, WorkoutSession } from '../types';
import { familyIds } from './families';
import type { Activity, Measure, MeasureKind } from './types';

/** Measured by exercise; the others count whole workouts. */
export const BY_EXERCISE: readonly MeasureKind[] = ['reps', 'time', 'sets', 'weight'];
/** These say nothing without exercises; sets and weight can also count everything. */
export const NEEDS_EXERCISES: readonly MeasureKind[] = ['reps', 'time'];

/** The exercises that count; undefined = all of them. */
export function countedIds(m: Measure): Set<ID> | undefined {
  if (!BY_EXERCISE.includes(m.kind)) return undefined;
  const ids = new Set([...(m.families ?? []).flatMap(familyIds), ...(m.add ?? [])]);
  for (const id of m.remove ?? []) ids.delete(id);
  return ids.size || NEEDS_EXERCISES.includes(m.kind) || m.families?.length ? ids : undefined;
}

export interface ExerciseWork {
  reps: number;
  /** Seconds worked on a timer. */
  sec: number;
  sets: number;
  /** Repetitions × weight, where both are known. */
  kg: number;
  /** Sets that were done without a known number of repetitions. */
  unknown: number;
}

const amrapOf = (c: Circuit | undefined, x: SetLog) => { const b = c?.blocks?.[x.blockIndex]; return b?.format?.type === 'amrap' ? b : undefined; };
const plannedIn = (c: Circuit | undefined, x: SetLog): CircuitExercise | undefined => c?.blocks?.[x.blockIndex]?.exercises.find((e) => e.id === x.circuitExerciseId);

/**
 * What was done of each exercise. Only completed sets count, left and right each on their own. Time counts for sets
 * on a timer only: a set of repetitions also runs while you stand still, and an EMOM minute includes its rest.
 * An AMRAP is its rounds times the plan. Repetitions are never made up: without a number the set is `unknown`,
 * and the total you typed for that exercise (session.counts) is used instead.
 */
export function workOf(s: WorkoutSession): Map<ID, ExerciseWork> {
  const out = new Map<ID, ExerciseWork>();
  const of = (id: ID) => { let w = out.get(id); if (!w) out.set(id, (w = { reps: 0, sec: 0, sets: 0, kg: 0, unknown: 0 })); return w; };
  for (const x of s.sets ?? []) {
    if (x.status !== 'completed') continue;
    const amrap = amrapOf(s.circuitSnapshot, x);
    if (amrap) {
      if (!x.rounds) { of(x.exerciseId).sets++; for (const id of new Set(amrap.exercises.map((e) => e.exerciseId))) of(id).unknown++; continue; }
      for (const e of amrap.exercises) {
        const w = of(e.exerciseId);
        const times = x.rounds * (e.splitSides ? 2 : 1);
        w.sets += times;
        if (e.mode === 'time') { w.sec += times * (e.durationSec ?? 0); w.unknown += times; }
        else if (e.reps === undefined) w.unknown += times;
        else { w.reps += times * e.reps; w.kg += times * e.reps * (e.weightKg ?? 0); }
      }
      continue;
    }
    const w = of(x.exerciseId);
    w.sets++;
    if (x.reps === undefined) w.unknown++;
    else { w.reps += x.reps; w.kg += x.reps * (x.weightKg ?? 0); }
    if (plannedIn(s.circuitSnapshot, x)?.mode === 'time' && s.circuitSnapshot.blocks[x.blockIndex].format?.type !== 'emom') w.sec += (x.actualDurationMs ?? 0) / 1000;
  }
  for (const [id, n] of Object.entries(s.counts ?? {})) { const w = out.get(id); if (w?.unknown) w.reps += n; }
  return out;
}

/** Exercises with completed sets whose repetitions nobody knows yet. */
export const unknownReps = (s: WorkoutSession, ids: Set<ID>): ID[] =>
  [...workOf(s)].filter(([id, w]) => ids.has(id) && w.unknown > 0 && s.counts?.[id] === undefined).map(([id]) => id);

const workAmount = (kind: MeasureKind, w: ExerciseWork) => (kind === 'reps' ? w.reps : kind === 'time' ? w.sec : kind === 'sets' ? w.sets : w.kg);

/** What one workout adds, in the measure's unit. For days and weeks: 1 when it was completed. */
export function sessionAmount(s: WorkoutSession, m: Measure, exMap: Map<ID, Exercise>, ids = countedIds(m)): number {
  if (BY_EXERCISE.includes(m.kind)) {
    let n = 0;
    for (const [id, w] of workOf(s)) if (!ids || ids.has(id)) n += workAmount(m.kind, w);
    return n;
  }
  if (m.kind === 'minutes') {
    if (!s.sets?.some((x) => x.status === 'completed')) return 0;
    const mix = m.areas?.length ? sessionMix(s, exMap) : undefined;
    const part = m.areas?.length ? m.areas.reduce((n, a) => n + (mix?.share[a] ?? 0), 0) : 1;
    return (s.activeDurationMs / 60_000) * part;
  }
  if (!isCompleted(s) || !s.sets?.some((x) => x.status === 'completed')) return 0;
  if (m.kind === 'workouts' && m.areas?.length) { const mix = sessionMix(s, exMap); return mix && m.areas.some((a) => countsFor(mix, a)) ? 1 : 0; }
  return 1;
}

export function activityAmount(a: Activity, m: Measure, ids = countedIds(m)): number {
  if (BY_EXERCISE.includes(m.kind)) {
    if (!a.exerciseId || (ids && !ids.has(a.exerciseId))) return 0;
    return m.kind === 'reps' ? a.reps ?? 0 : m.kind === 'time' ? a.sec ?? 0 : m.kind === 'sets' ? a.sets ?? 0 : (a.reps ?? 0) * (a.kg ?? 0);
  }
  if (a.exerciseId) return 0;
  if ((m.kind === 'minutes' || m.kind === 'workouts') && m.areas?.length && !(a.area && m.areas.includes(a.area))) return 0;
  return m.kind === 'minutes' ? a.minutes ?? 0 : 1;
}

export interface History {
  sessions: WorkoutSession[];
  activities: Activity[];
  exMap: Map<ID, Exercise>;
  timeZone: string;
  today: string;
  isRest: (date: string) => boolean;
}
/** Something you did that adds to a challenge or quest. */
export interface Contribution { id: ID; date: string; at: number; amount: number; session?: WorkoutSession; activity?: Activity }

/** The moment an activity stands for: now when you add it for today, noon for an earlier day. */
const activityAt = (a: Activity, tz: string) => (dateIn(a.createdAt, tz) === a.date ? a.createdAt : zonedToUtc(a.date, '12:00', tz));

/** Everything in History, and by hand, that the measure counts, oldest first. A workout counts on the day it started. */
export function contributions(m: Measure, h: History): Contribution[] {
  const ids = countedIds(m);
  return [
    ...liveSessions(h.sessions).map((s): Contribution => ({ id: s.id, date: dateIn(s.startedAt, h.timeZone), at: s.startedAt, amount: sessionAmount(s, m, h.exMap, ids), session: s })),
    ...h.activities.filter((a) => !a.deletedAt).map((a): Contribution => ({ id: a.id, date: a.date, at: activityAt(a, h.timeZone), amount: activityAmount(a, m, ids), activity: a })),
  ].filter((c) => c.amount > 0).sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
}

/** The workout as if every set were done as planned, to say beforehand what it would add. */
export function plannedSession(c: Circuit): WorkoutSession {
  const sets = buildTimeline(c).phases.filter((p) => p.kind === 'work').map((p): SetLog => ({
    circuitExerciseId: p.circuitExerciseId!, exerciseId: p.exerciseId!, blockIndex: p.blockIndex, round: p.round, side: p.side, status: 'completed',
    reps: p.targetReps, weightKg: p.weightKg, actualDurationMs: p.durationMs ?? undefined,
  }));
  return { id: '', circuitId: c.id, circuitSnapshot: c, startedAt: 0, endedAt: 0, activeDurationMs: summarizeCircuit(c, () => undefined).totalSec * 1000, endedEarly: false, sets, createdAt: 0, updatedAt: 0 };
}
