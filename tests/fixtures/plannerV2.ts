// The reference week of the Planner V2 prompt: 4 to 10 January 2027 in Warsaw, with the real workouts of the app.
import { db } from '../../src/data/db';
import { ensurePresetCircuits } from '../../src/data/seed/presetCircuits';
import { ensureSeeded } from '../../src/data/seed/seedDb';
import { ensureWorkoutLibrary } from '../../src/data/seed/workoutLibrary';
import { calendarDefaults, newEntry } from '../../src/domain/calendar/schedule';
import { zonedToUtc } from '../../src/domain/calendar/time';
import type { PlanContext } from '../../src/domain/planner/changes';
import { newCommitment } from '../../src/domain/planner/commitments';
import { effortBase } from '../../src/domain/planner/effort';
import { snapshotOf } from '../../src/domain/planner/kinds';
import { RATINGS } from '../../src/domain/planner/ratings';
import type { Commitment, PlannerSettings, WeekPrefs } from '../../src/domain/planner/types';
import type { Circuit, Exercise, ScheduledWorkout } from '../../src/domain/types';

export const TZ = 'Europe/Warsaw';
export const NOW = zonedToUtc('2027-01-02', '09:00', TZ);
export const WEEK = '2027-01-04';
export const lib = (key: string) => `tpl_la40-${key}`;
export const MON = lib('dumbbell-muscle-builder-intermediate');
export const SAT = lib('dumbbell-squat-and-hinge-intermediate');
export const PREFS: WeekPrefs = {
  budgetMin: 420, targets: [{ type: 'strength', n: 2 }, { type: 'mobility', n: 1 }, { type: 'core', n: 1 }], level: 'intermediate', cap: 20,
  gear: ['box', 'dumbbell', 'band', 'kettlebell', 'trx'], weekdayStart: '07:00', weekendStart: '10:00', matchHours: 30, matchTypes: ['strength', 'power', 'agility'], matchDayClear: true,
};
export const HOURS: PlannerSettings['windows'] = [{ days: [0, 1, 2, 3, 4, 5, 6], from: '06:00', to: '21:30' }];

let content: { circuits: Map<string, Circuit>; exMap: Map<string, Exercise> } | undefined;
export async function loadContent() {
  if (content) return content;
  await db.delete(); await db.open(); await ensureSeeded(db); await ensurePresetCircuits(db); await ensureWorkoutLibrary(db);
  content = { circuits: new Map((await db.circuits.toArray()).map((c) => [c.id, c])), exMap: new Map((await db.exercises.toArray()).map((e) => [e.id, e])) };
  return content;
}

export const football = (over: Partial<Commitment> = {}) => ({ ...newCommitment({ kind: 'training', title: 'Football training', date: '2026-12-29', startTime: '19:00', endTime: '21:00', allDay: false, beforeMin: 0, afterMin: 0, timeZone: TZ, repeat: { byDay: [1, 3], interval: 1 } }, 1), id: 'football', ...over });
export const match = (date: string, startTime: string, endTime: string, over: Partial<Commitment> = {}) => ({ ...newCommitment({ kind: 'game', title: 'Football match', date, startTime, endTime, allDay: false, beforeMin: 0, afterMin: 0, timeZone: TZ }, 1), id: `match-${date}`, ...over });

export function entry(c: Awaited<ReturnType<typeof loadContent>>, id: string, workoutId: string, date: string, startTime?: string, over: Partial<ScheduledWorkout> = {}): ScheduledWorkout {
  const snap = snapshotOf(c.circuits.get(workoutId)!, c.exMap);
  return { ...newEntry({ workoutId, date, startTime, durationMin: Math.ceil(snap.seconds / 60), timeZone: TZ }, 1), id, snap, ...over };
}
export function context(c: Awaited<ReturnType<typeof loadContent>>, x: { schedule: ScheduledWorkout[]; commitments: Commitment[]; planner?: PlannerSettings; restDates?: Record<string, boolean>; now?: number; circuits?: Map<string, Circuit> }): PlanContext {
  return {
    schedule: x.schedule, commitments: x.commitments, sessions: [], circuits: x.circuits ?? c.circuits, exMap: c.exMap, timeZone: TZ, now: x.now ?? NOW, effort: effortBase(RATINGS, [], x.commitments),
    cal: { ...calendarDefaults(), timeZone: TZ, restDates: x.restDates, planner: x.planner ?? { windows: HOURS, week: PREFS } },
  };
}
/** The week before anything is proposed: 384 minutes. */
export async function sampleWeek(over: { planner?: PlannerSettings; restDates?: Record<string, boolean> } = {}) {
  const c = await loadContent();
  return context(c, {
    schedule: [
      entry(c, 'mon', MON, '2027-01-04', '07:00'),
      ...(['beginner', 'intermediate', 'advanced'] as const).map((l, k) => entry(c, `fri${k + 1}`, lib(`quick-feet-around-the-box-${l}`), '2027-01-08', `06:${k}0`)),
      entry(c, 'sat', SAT, '2027-01-09', '10:00'),
    ],
    commitments: [football(), match('2027-01-10', '11:00', '12:30')], restDates: { '2027-01-06': true }, ...over,
  });
}
/** The ratings of the load example. Test input only. */
export const EFFORTS: Record<string, number> = { mon: 6, fri1: 5, fri2: 6, fri3: 7, sat: 7 };
