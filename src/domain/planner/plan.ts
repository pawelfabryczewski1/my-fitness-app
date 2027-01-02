// One list for the board, free time, statistics and suggestions: planned workouts and commitments side by side.
import { displayStatus, live, matchSession, unplannedSessions } from '../calendar/schedule';
import { dateIn, plusDays, timeIn, zonedToUtc } from '../calendar/time';
import type { Circuit, Difficulty, Exercise, ScheduledWorkout, ScheduleStatus, WorkoutSession } from '../types';
import { allOccurrences } from './commitments';
import { isEffort, NO_EFFORT, seriesEffort, workoutEffort, type EffortBase, type EffortEstimate } from './effort';
import { reservedMinutes, snapshotOf } from './kinds';
import type { LevelsAt, Scale } from './levels';
import type { Commitment, CommitmentKind, Occurrence, PlanSnapshot, StartPlan, TrainingType } from './types';

export interface PlanData {
  schedule: ScheduledWorkout[];
  commitments: Commitment[];
  circuits: Map<string, Circuit>;
  exMap: Map<string, Exercise>;
  sessions: WorkoutSession[];
  timeZone: string;
  now: number;
  /** For the expected effort; missing = not shown. */
  effort?: EffortBase;
  /** Load levels and targets by date; missing = switched off, and every minute of a session counts. */
  levels?: LevelsAt;
}

export interface PlanItem {
  id: string;
  /** app = a LevelApp workout, external = training elsewhere or a game, busy = only keeps the time free. */
  source: 'app' | 'external' | 'busy';
  name: string;
  /** Local date and times in the calendar's time zone. */
  date: string;
  startTime?: string;
  endTime?: string;
  /** Instants; missing for a workout without a time, which keeps nothing free. */
  start?: number;
  end?: number;
  /** With the time before and after a commitment. */
  blockStart?: number;
  blockEnd?: number;
  /** Planned length. */
  seconds: number;
  approx?: boolean;
  status: ScheduleStatus;
  /** Can't be dragged, and no plan may move or cover it. */
  locked: boolean;
  repeats: boolean;
  // workouts
  entry?: ScheduledWorkout;
  type?: TrainingType;
  level?: Difficulty;
  tags: string[];
  equipment: string[];
  /** Trained time, when it was done. */
  actualSec?: number;
  doneAt?: number;
  /** How demanding it should be; missing for busy time. */
  expected?: EffortEstimate;
  /** What the load of the plan is counted with: as it stood at the start, once it is done. */
  plan?: StartPlan;
  /** How demanding it was, 0–10. */
  reported?: number;
  /** The load of a done one as you typed it, in place of minutes × effort. */
  au?: number;
  /** Logged without having been planned. */
  adhoc?: boolean;
  /** What its load is compared with, and where the week target begins. */
  scale?: Scale;
  weekMin?: number;
  /** The workout is gone, or not the length it was planned with. */
  review?: 'gone' | 'changed';
  /** Done without being on the plan: only in the totals and lists, it never takes up time. */
  session?: WorkoutSession;
  // commitments
  occurrence?: Occurrence;
  kind?: CommitmentKind;
}

/** The exact length, unless the time kept for it was changed by hand. */
export function plannedSeconds(e: Pick<ScheduledWorkout, 'durationMin'>, snap?: Pick<PlanSnapshot, 'seconds'>): number {
  return snap && reservedMinutes(snap.seconds) === e.durationMin ? snap.seconds : e.durationMin * 60;
}

const scaled = (d: Pick<PlanData, 'levels'>, date: string) => d.levels && { scale: d.levels.scale(date), weekMin: d.levels.week(date)?.min };

export function appItem(e: ScheduledWorkout, d: PlanData, today = dateIn(d.now, d.timeZone)): PlanItem {
  const c = d.circuits.get(e.workoutId);
  const usable = c && !c.deletedAt && !c.isDraft ? c : undefined;
  const now = usable && snapshotOf(usable, d.exMap);
  const snap = e.snap ?? now;
  const seconds = plannedSeconds(e, snap);
  const session = e.completedSessionId ? d.sessions.find((s) => s.id === e.completedSessionId) : undefined;
  const timed = e.startUtc !== undefined;
  const end = timed ? e.startUtc! + seconds * 1000 : undefined;
  const open = e.status === 'planned';
  const expected = !d.effort ? undefined : isEffort(e.effort) ? { value: e.effort, source: 'set' as const } : e.est ?? (usable ? workoutEffort(usable, seconds, d.effort) : NO_EFFORT);
  const date = timed ? dateIn(e.startUtc!, d.timeZone) : e.date;
  return {
    ...scaled(d, date),
    id: e.id, source: 'app', name: snap?.name ?? '', entry: e, seconds, approx: snap?.approx, status: displayStatus(e, today), locked: !!e.locked || e.status === 'completed', repeats: !!e.recurrenceRule,
    date, startTime: timed ? timeIn(e.startUtc!, d.timeZone) : undefined, endTime: timed ? timeIn(end!, d.timeZone) : undefined,
    start: e.startUtc, end, blockStart: e.startUtc, blockEnd: end,
    type: snap?.type ?? 'other', level: snap?.level, tags: snap?.tags ?? [], equipment: snap?.equipment ?? [],
    actualSec: session ? Math.round(session.activeDurationMs / 1000) : undefined, doneAt: session?.startedAt,
    expected, plan: session?.plan ?? { effort: expected?.value, seconds }, reported: session?.rpe,
    review: !open ? undefined : !now ? 'gone' : e.snap && now.seconds !== e.snap.seconds ? 'changed' : undefined,
  };
}

export function commitmentItem(o: Occurrence, timeZone: string, effort?: EffortBase, levels?: LevelsAt): PlanItem {
  const busy = o.kind === 'busy';
  const date = o.allDay ? o.date : dateIn(o.start, timeZone);
  const length = (o.end - o.start) / 1000;
  // Without minutes of its own, only the productive part of it counts (levels.ts).
  const plays = o.playMin !== undefined ? Math.min(o.playMin * 60, length) : levels ? levels.productive(date, length) : length;
  const expected = !effort || busy ? undefined : isEffort(o.effort) ? { value: o.effort, source: !o.repeats || o.ownEffort ? 'set' as const : 'series' as const } : seriesEffort(o.commitmentId, plays, effort);
  const own = !busy && scaled({ levels }, date);
  if (o.adhoc) {
    const seconds = (o.log?.minutes ?? 0) * 60;
    return {
      ...own, id: o.id, source: 'external', name: o.title, occurrence: o, kind: o.kind, adhoc: true, seconds, date, ...(!o.allDay && { startTime: timeIn(o.start, timeZone), endTime: timeIn(o.end, timeZone), start: o.start, end: o.end }),
      status: 'completed', locked: true, repeats: false, tags: [], equipment: [], actualSec: o.log?.minutes === undefined ? undefined : seconds, reported: o.log?.effort, au: o.log?.au, expected,
    };
  }
  return {
    ...own,
    id: o.id, source: busy ? 'busy' : 'external', name: o.title, occurrence: o, kind: o.kind, seconds: busy ? 0 : Math.round((o.end - o.start) / 1000),
    date, startTime: o.allDay ? undefined : timeIn(o.start, timeZone), endTime: o.allDay ? undefined : timeIn(o.end, timeZone),
    start: o.start, end: o.end, blockStart: o.blockStart, blockEnd: o.blockEnd,
    status: o.log ? 'completed' : 'planned', locked: true, repeats: o.repeats, tags: [], equipment: [],
    actualSec: o.log?.minutes !== undefined ? o.log.minutes * 60 : undefined,
    ...(!busy && { expected, plan: o.log?.plan ?? { effort: expected?.value, seconds: plays }, reported: o.log?.effort, au: o.log?.au }),
  };
}

/** By time; workouts without one come first. */
export const byTime = (a: PlanItem, b: PlanItem) =>
  a.date.localeCompare(b.date) || Number(a.startTime !== undefined) - Number(b.startTime !== undefined) || (a.start ?? 0) - (b.start ?? 0) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id);

/** Everything on these days, skipped workouts included. `margin` days before and after are for blocks that reach in. */
export function planItems(d: PlanData, from: string, to: string): PlanItem[] {
  const today = dateIn(d.now, d.timeZone);
  const [a, b] = [plusDays(from, -1), plusDays(to, 1)];
  const [start, end] = [zonedToUtc(from, '00:00', d.timeZone), zonedToUtc(plusDays(to, 1), '00:00', d.timeZone)];
  const app = live(d.schedule).filter((e) => e.date >= a && e.date <= b).map((e) => appItem(e, d, today))
    .filter((i) => (i.start === undefined ? i.date >= from && i.date <= to : i.start < end && i.end! > start));
  const other = allOccurrences(d.commitments, a, b).filter((o) => o.blockStart < end && o.blockEnd > start).map((o) => commitmentItem(o, d.timeZone, d.effort, d.levels));
  return [...app, ...other].sort(byTime);
}

/** Workouts done on these days without being planned, with the time really trained. Not part of `planItems`: they don't get in the way of anything. */
export function unplannedItems(d: PlanData, from: string, to: string): PlanItem[] {
  return unplannedSessions(d.sessions, d.schedule).flatMap((s): PlanItem[] => {
    const date = dateIn(s.startedAt, d.timeZone);
    if (date < from || date > to) return [];
    const snap = s.circuitSnapshot?.blocks ? snapshotOf(s.circuitSnapshot, d.exMap) : undefined;
    const seconds = Math.round(s.activeDurationMs / 1000);
    const end = s.startedAt + seconds * 1000;
    return [{
      ...scaled(d, date),
      id: `session:${s.id}`, source: 'app', session: s, name: s.circuitSnapshot?.name ?? '', date, startTime: timeIn(s.startedAt, d.timeZone), endTime: timeIn(end, d.timeZone),
      start: s.startedAt, end, seconds, actualSec: seconds, doneAt: s.startedAt, status: 'completed', locked: true, repeats: false, reported: s.rpe,
      type: snap?.type ?? 'other', level: snap?.level, tags: snap?.tags ?? [], equipment: snap?.equipment ?? [],
    }];
  });
}
/** What the totals count: the plan, and what was done besides it. One that was stopped early while it is still open on the plan counts there, not twice. */
export const countedItems = (d: PlanData, from: string, to: string): PlanItem[] =>
  [...planItems(d, from, to), ...unplannedItems(d, from, to).filter((i) => !matchSession(d.schedule, i.session!, d.timeZone))].sort(byTime);

/** Changes whenever a planned workout or a commitment does, on this or another device. */
export function planRevision(schedule: Pick<ScheduledWorkout, 'id' | 'updatedAt' | 'deletedAt'>[], commitments: Pick<Commitment, 'id' | 'updatedAt' | 'deletedAt'>[]): string {
  let sum = 0;
  const here = [...schedule, ...commitments].filter((x) => !x.deletedAt);
  for (const x of here) {
    let h = x.updatedAt % 0x7fffffff;
    for (let i = 0; i < x.id.length; i++) h = (h * 31 + x.id.charCodeAt(i)) % 0x7fffffff;
    sum = (sum + h) % 0x7fffffff;
  }
  return `${here.length}.${sum}`;
}

// ---------- free time ----------

type Block = Pick<PlanItem, 'id' | 'blockStart' | 'blockEnd' | 'status'>;
/** Half-open: something may start the minute another thing ends. */
export const overlaps = (a: { start: number; end: number }, b: Pick<PlanItem, 'blockStart' | 'blockEnd'>) => b.blockStart !== undefined && a.start < b.blockEnd! && b.blockStart < a.end;
/** What keeps time free: everything with a time that wasn't skipped. */
export const holds = (i: Block) => i.blockStart !== undefined && i.status !== 'skipped';
