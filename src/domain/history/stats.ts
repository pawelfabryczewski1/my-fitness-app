import type { Circuit, SetLog, WorkoutSession } from '../types';

export const liveSessions = (all: WorkoutSession[]) => all.filter((s) => !s.deletedAt).sort((a, b) => b.startedAt - a.startedAt);

/** Monday 00:00 local time of the week containing `t`. */
export function weekStart(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  const dow = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - dow);
  return d.getTime();
}

export function dayKey(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Weeks in a row with at least one workout. The current week counts if it has
 * one; if not, the streak is still alive from last week.
 */
export function weekStreak(sessions: WorkoutSession[], now = Date.now()): number {
  const weeks = new Set(sessions.map((s) => weekStart(s.startedAt)));
  let w = weekStart(now);
  if (!weeks.has(w)) w = prevWeek(w);
  let n = 0;
  while (weeks.has(w)) { n++; w = prevWeek(w); }
  return n;
}
function prevWeek(w: number): number {
  const d = new Date(w);
  d.setDate(d.getDate() - 7);
  return d.getTime();
}

/** Workouts to offer for a quick start: most recently done first, then favourites. */
export function quickStart(circuits: Circuit[], sessions: WorkoutSession[], max = 4): Circuit[] {
  const usable = new Map(circuits.filter((c) => !c.deletedAt && !c.isDraft && c.blocks.some((b) => b.exercises.length)).map((c) => [c.id, c]));
  const ids = [...liveSessions(sessions).map((s) => s.circuitId), ...circuits.filter((c) => c.isFavorite).map((c) => c.id)];
  return [...new Set(ids)].map((id) => usable.get(id)).filter((c): c is Circuit => !!c).slice(0, max);
}

export interface PeriodTotals { workouts: number; activeMin: number; sets: number; volumeKg: number }

export function totals(sessions: WorkoutSession[], from: number, to = Infinity): PeriodTotals {
  const inRange = sessions.filter((s) => s.startedAt >= from && s.startedAt < to);
  return {
    workouts: inRange.length,
    activeMin: Math.round(inRange.reduce((a, s) => a + s.activeDurationMs, 0) / 60000),
    sets: inRange.reduce((a, s) => a + completed(s.sets).length, 0),
    volumeKg: Math.round(inRange.reduce((a, s) => a + volume(s.sets), 0)),
  };
}

export const completed = (sets: SetLog[]) => sets.filter((x) => x.status === 'completed');
export const volume = (sets: SetLog[]) => completed(sets).reduce((a, x) => a + (x.reps ?? 0) * (x.weightKg ?? 0), 0);

export interface ExerciseLine {
  exerciseId: string;
  sets: SetLog[];
  completed: number;
  skipped: number;
}

/** Sets grouped by exercise, in the order they were done. */
export function byExercise(s: WorkoutSession): ExerciseLine[] {
  const map = new Map<string, ExerciseLine>();
  for (const x of s.sets) {
    let line = map.get(x.exerciseId);
    if (!line) { line = { exerciseId: x.exerciseId, sets: [], completed: 0, skipped: 0 }; map.set(x.exerciseId, line); }
    line.sets.push(x);
    if (x.status === 'completed') line.completed++; else line.skipped++;
  }
  return [...map.values()];
}

export interface LastPerformance { weightKg?: number; reps?: number; durationMs?: number; at: number }

/** The most recent completed set of an exercise (prefers sets with kg or reps logged). */
export function lastPerformance(sessions: WorkoutSession[], exerciseId: string): LastPerformance | undefined {
  for (const s of liveSessions(sessions)) {
    const sets = completed(s.sets).filter((x) => x.exerciseId === exerciseId);
    if (!sets.length) continue;
    const logged = sets.filter((x) => x.weightKg || x.reps);
    const pick = (logged.length ? logged : sets).reduce((best, x) => ((x.weightKg ?? 0) > (best.weightKg ?? 0) ? x : best));
    return { weightKg: pick.weightKg, reps: pick.reps, durationMs: pick.actualDurationMs, at: s.startedAt };
  }
  return undefined;
}

/** Map of exerciseId → last performance, computed in one pass (newest session wins). */
export function lastPerformanceMap(sessions: WorkoutSession[]): Map<string, LastPerformance> {
  const out = new Map<string, LastPerformance>();
  for (const s of liveSessions(sessions)) {
    for (const id of new Set(completed(s.sets).map((x) => x.exerciseId))) {
      if (!out.has(id)) out.set(id, lastPerformance([s], id)!);
    }
  }
  return out;
}

export function bestWeight(sessions: WorkoutSession[], exerciseId: string): number | undefined {
  let best: number | undefined;
  for (const s of liveSessions(sessions)) for (const x of completed(s.sets)) if (x.exerciseId === exerciseId && x.weightKg && (best === undefined || x.weightKg > best)) best = x.weightKg;
  return best;
}

/** Calendar grid for a month, Monday first, with leading/trailing days from neighbour months as null. */
export function monthGrid(year: number, month: number): (number | null)[] {
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= days; d++) cells.push(d);
  while (cells.length % 7) cells.push(null);
  return cells;
}

export function formatLast(p: LastPerformance | undefined): string | undefined {
  if (!p) return undefined;
  if (p.weightKg && p.reps) return `${p.weightKg} kg × ${p.reps}`;
  if (p.weightKg) return `${p.weightKg} kg`;
  if (p.reps) return `${p.reps} reps`;
  return undefined;
}

/**
 * Whether a session counts as having done the workout. `endedEarly` is also set when a single set was
 * skipped, so a workout with at least half of its sets done still counts.
 */
export function isCompleted(s: WorkoutSession): boolean {
  if (!s.endedEarly) return true;
  const sets = s.sets ?? [];
  return sets.length > 0 && completed(sets).length / sets.length >= 1 / 2;
}
