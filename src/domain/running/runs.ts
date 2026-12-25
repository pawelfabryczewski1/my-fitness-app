// The runs in your history: every finished set with a distance, from Free Run itself or from a workout with it.
// Nothing is stored apart from the distance and the time.
import { completed, liveSessions } from '../history/stats';
import type { Exercise, SetLog, WorkoutSession } from '../types';
import { FREE_RUN_ID, runResult, type RunResult } from './pace';

/** The "workout" a run on its own belongs to; there is no such workout to open. */
export const FREE_RUN_CIRCUIT = 'free-run';
/** A short sprint says nothing about pace, so the best average pace needs at least this much. */
export const PACE_MIN_M = 1000;

export interface Run extends RunResult { sessionId: string; at: number }

export const runsIn = (s: WorkoutSession): Run[] => completed(s.sets ?? []).flatMap((x) => {
  const r = runResult(x.distanceM, x.actualDurationMs);
  return r ? [{ ...r, sessionId: s.id, at: s.startedAt }] : [];
});

/** All runs, newest first. */
export const allRuns = (sessions: WorkoutSession[]): Run[] => liveSessions(sessions).flatMap(runsIn);

/** Distance, average speed and pace of everything run in one session. */
export function runTotal(s: WorkoutSession): RunResult | undefined {
  const runs = runsIn(s);
  return runResult(runs.reduce((n, r) => n + r.distanceM, 0), runs.reduce((n, r) => n + r.ms, 0));
}

export interface RunRecords { count: number; totalM: number; longest: Run; /** Of the runs of 1 km or more. */ bestPace?: Run }

export function runRecords(sessions: WorkoutSession[]): RunRecords | undefined {
  const runs = allRuns(sessions).reverse(); // oldest first: the first to reach a result keeps the record
  if (!runs.length) return undefined;
  const longest = runs.reduce((a, b) => (b.distanceM > a.distanceM ? b : a));
  const paced = runs.filter((r) => r.distanceM >= PACE_MIN_M);
  return {
    count: runs.length, totalM: runs.reduce((n, r) => n + r.distanceM, 0), longest,
    ...(paced.length && { bestPace: paced.reduce((a, b) => (b.paceSec < a.paceSec ? b : a)) }),
  };
}

/** Which records this session holds. A first run has nothing to beat, so it holds none. */
export function newRunRecords(sessions: WorkoutSession[], s: WorkoutSession): { longest: boolean; pace: boolean } {
  const before = runRecords(sessions.filter((x) => x.id !== s.id));
  const now = runsIn(s);
  return {
    longest: !!before && now.some((r) => r.distanceM > before.longest.distanceM),
    pace: !!before?.bestPace && now.some((r) => r.distanceM >= PACE_MIN_M && r.paceSec < before.bestPace!.paceSec),
  };
}

/** Sets you can enter a distance for: finished sets of Free Run (or your own version of it). */
export const measured = (sets: SetLog[], exMap: Map<string, Exercise>): { x: SetLog; i: number }[] =>
  sets.map((x, i) => ({ x, i })).filter(({ x }) => x.status === 'completed' && (x.distanceM !== undefined || !!exMap.get(x.exerciseId)?.logsDistance));

export const isFreeRun = (s: Pick<WorkoutSession, 'circuitId'>) => s.circuitId === FREE_RUN_CIRCUIT;

/** A finished run as a workout of one exercise, so History, Stats, the calendar and Balance count it like any other. */
export function runSession(o: { startedAt: number; endedAt: number; ms: number; distanceM?: number; now: number }): WorkoutSession {
  const exercise = { id: 'free-run', exerciseId: FREE_RUN_ID, mode: 'time' as const, durationSec: Math.round(o.ms / 1000), splitSides: false };
  const meta = { createdAt: o.now, updatedAt: o.now };
  return {
    id: `${FREE_RUN_CIRCUIT}-${o.startedAt}`, circuitId: FREE_RUN_CIRCUIT, startedAt: o.startedAt, endedAt: o.endedAt, activeDurationMs: o.ms, endedEarly: false,
    circuitSnapshot: {
      id: FREE_RUN_CIRCUIT, name: 'Free Run', tags: [], isFavorite: false, getReadySec: 0, restBetweenBlocksSec: 0, ...meta,
      blocks: [{ id: 'free-run', name: 'Free Run', kind: 'main', rounds: 1, restBetweenExercisesSec: 0, restBetweenRoundsSec: 0, format: { type: 'circuit' }, exercises: [exercise] }],
    },
    sets: [{ circuitExerciseId: exercise.id, exerciseId: FREE_RUN_ID, blockIndex: 0, round: 1, status: 'completed', actualDurationMs: o.ms, ...(o.distanceM && { distanceM: o.distanceM }) }],
    ...meta,
  };
}

/** The same session with another distance or time for one run. A run on its own takes the workout's time with it. */
export function withRun(s: WorkoutSession, index: number, distanceM: number | undefined, ms: number): Pick<WorkoutSession, 'sets' | 'activeDurationMs'> {
  return {
    sets: s.sets.map((x, i) => (i === index ? { ...x, distanceM, actualDurationMs: ms } : x)),
    activeDurationMs: isFreeRun(s) ? ms : s.activeDurationMs,
  };
}
