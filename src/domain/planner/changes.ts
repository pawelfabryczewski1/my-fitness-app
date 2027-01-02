// Every change of the plan is worked out here first, without saving: what the rows would be, what is in the way and what it
// does to the numbers. Saving runs the same function again on the newest data (data/plannerRepo.ts). A drag, a copied week
// and a suggestion from a coach all go this one way.
import { ulid } from 'ulid';
import { isMarkedRest } from '../calendar/day';
import { live, newEntry, placed } from '../calendar/schedule';
import { dateIn, diffDays, isTime, plusDays, timeIn, weekdayOf } from '../calendar/time';
import type { CalendarSettings, Circuit, ScheduledWorkout } from '../types';
import { conflictAt, findTimes, type FreeTime } from './availability';
import { workoutEffort } from './effort';
import { reservedMinutes, snapshotOf } from './kinds';
import { appItem, countedItems, planItems, planRevision, type PlanData, type PlanItem } from './plan';
import { planStats, type PlanStats } from './stats';
import type { Commitment, SavedWeek } from './types';

/** Local: 'YYYY-MM-DDTHH:mm', or only the date for any time that day. */
export type LocalStart = string;
export type PlanOp =
  | { action: 'add'; workoutId: string; localStart: LocalStart; id?: string; journeyId?: string; copyOf?: string; durationMin?: number; reminders?: number[]; note?: string }
  | { action: 'move'; id: string; localStart: LocalStart }
  | { action: 'replace'; id: string; workoutId: string }
  | { action: 'skip'; id: string }
  | { action: 'remove'; id: string };

export type OpProblem = 'unknownWorkout' | 'gone' | 'badTime' | 'locked' | 'done' | 'conflict';
export interface OpResult {
  op: PlanOp;
  /** The row as it would be. */
  row?: ScheduledWorkout;
  problem?: OpProblem;
  /** What is there already, for a conflict. */
  with?: PlanItem;
  /** That day was marked as rest; planning on it makes it a training day. */
  rest?: boolean;
}
export interface PlanPreview {
  revision: string;
  results: OpResult[];
  rows: ScheduledWorkout[];
  ok: boolean;
  before: PlanStats;
  after: PlanStats;
  /** The days the numbers are about. */
  from: string;
  to: string;
}
export interface PlanContext extends PlanData { cal: CalendarSettings }

const split = (s: LocalStart) => { const [date, time] = s.split('T'); return { date, time }; };
const valid = (s: LocalStart) => { const { date, time } = split(s); return /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) && (time === undefined || isTime(time)); };
export const startOf = (e: Pick<ScheduledWorkout, 'date' | 'startTime'>): LocalStart => (e.startTime ? `${e.date}T${e.startTime}` : e.date);

/** Gives every new workout its id now, so sending the same change twice saves it once. */
export const withIds = (ops: PlanOp[]): PlanOp[] => ops.map((o) => (o.action === 'add' && !o.id ? { ...o, id: ulid() } : o));

export function previewChanges(ctx: PlanContext, input: PlanOp[], period?: { from: string; to: string }): PlanPreview {
  const ops = withIds(input);
  const revision = planRevision(ctx.schedule, ctx.commitments);
  const byId = new Map(ctx.schedule.map((e) => [e.id, e]));
  const usable = (id: string) => { const c = ctx.circuits.get(id); return c && !c.deletedAt && !c.isDraft ? c : undefined; };
  const cal = ctx.cal;
  const estOf = (c: Circuit, seconds: number) => ctx.effort && { est: workoutEffort(c, seconds, ctx.effort) };

  const results = ops.map((op): OpResult => {
    if (op.action === 'add') {
      const c = usable(op.workoutId);
      if (!c) return { op, problem: 'unknownWorkout' };
      if (!valid(op.localStart)) return { op, problem: 'badTime' };
      const snap = snapshotOf(c, ctx.exMap);
      const { date, time } = split(op.localStart);
      const row: ScheduledWorkout = {
        ...newEntry({ workoutId: c.id, journeyId: op.journeyId, date, startTime: time, durationMin: op.durationMin ?? reservedMinutes(snap.seconds), reminderOffsets: op.reminders ?? cal.defaultReminders, note: op.note, timeZone: ctx.timeZone }, ctx.now),
        id: op.id!, snap, ...estOf(c, snap.seconds), ...(op.copyOf && { copyOf: op.copyOf }),
      };
      return { op, row, rest: isMarkedRest(date, cal) || undefined };
    }
    const e = byId.get(op.id);
    if (!e || e.deletedAt) return { op, problem: 'gone' };
    if (e.status === 'completed') return { op, problem: 'done' };
    if (e.locked) return { op, problem: 'locked' };
    const base = { ...e, updatedAt: Math.max(ctx.now, e.updatedAt + 1) };
    if (op.action === 'remove') return { op, row: { ...base, deletedAt: ctx.now } };
    if (op.action === 'skip') return { op, row: { ...base, status: 'skipped' } };
    if (op.action === 'replace') {
      const c = usable(op.workoutId);
      if (!c) return { op, problem: 'unknownWorkout' };
      const snap = snapshotOf(c, ctx.exMap);
      // The place in a journey belongs to the workout that was there.
      const same = c.id === e.workoutId;
      return { op, row: { ...base, workoutId: c.id, snap, durationMin: reservedMinutes(snap.seconds), status: 'planned', effort: same ? e.effort : undefined, est: estOf(c, snap.seconds)?.est, journeyId: same ? e.journeyId : undefined, journeySlot: same ? e.journeySlot : undefined } };
    }
    if (!valid(op.localStart)) return { op, problem: 'badTime' };
    const { date, time } = split(op.localStart);
    return { op, row: placed({ ...base, date, startTime: time, timeZone: ctx.timeZone, status: 'planned' as const, recurrenceRule: undefined }), rest: isMarkedRest(date, cal) || undefined };
  });

  // Against what stays where it is, and against each other.
  const changed = new Set(results.flatMap((r) => (r.row ? [r.row.id] : [])));
  const dates = results.flatMap((r) => (r.row ? [r.row.date] : [])).sort();
  const today = dateIn(ctx.now, ctx.timeZone);
  const from = period?.from ?? dates[0] ?? today;
  const to = period?.to ?? dates.at(-1) ?? today;
  if (dates.length) {
    const staying = { ...ctx, schedule: ctx.schedule.filter((e) => !changed.has(e.id)) };
    const others = planItems(staying, plusDays(dates[0], -1), plusDays(dates.at(-1)!, 1));
    const placedNow: PlanItem[] = [];
    for (const r of results) {
      if (!r.row || r.row.deletedAt || r.row.status !== 'planned') continue;
      const i = appItem(r.row, ctx, today);
      if (i.start === undefined) continue;
      const hit = conflictAt(i.start, i.seconds, others) ?? conflictAt(i.start, i.seconds, placedNow);
      if (hit) { r.problem = 'conflict'; r.with = hit; } else placedNow.push(i);
    }
  }
  const rows = results.flatMap((r) => (r.row && !r.problem ? [r.row] : []));
  const next = new Map(rows.map((r) => [r.id, r]));
  const schedule = [...ctx.schedule.filter((e) => !next.has(e.id)), ...rows];
  const stats = (d: PlanData) => planStats(countedItems(d, from, to), from, to, ctx.timeZone);
  return { revision, results, rows, ok: results.every((r) => !r.problem), before: stats(ctx), after: stats({ ...ctx, schedule }), from, to };
}

/** Free times for something that is in the way, not counting the workout itself. */
export function alternatives(ctx: PlanContext, seconds: number, date: string, opts: { except?: string; count?: number; prefer?: string; days?: number; also?: ScheduledWorkout[] } = {}): FreeTime[] {
  const d = { ...ctx, schedule: [...ctx.schedule.filter((e) => e.id !== opts.except), ...(opts.also ?? [])] };
  const today = dateIn(ctx.now, ctx.timeZone);
  return findTimes(seconds, date < today ? today : date, (x) => planItems(d, x, x), ctx.cal.planner, ctx.timeZone, ctx.now, { count: opts.count, days: opts.days, prefer: opts.prefer, isRest: (x) => isMarkedRest(x, ctx.cal) });
}

/** Moves workouts out of the way of commitments: to the next free time that day, else to any time that day. For plans the app lays out itself. `all`: also out of the way of other workouts. */
export function makeRoom(ctx: PlanContext, rows: ScheduledWorkout[], all = false): ScheduledWorkout[] {
  const placedNow: ScheduledWorkout[] = [];
  const mine = new Set(rows.map((r) => r.id));
  const base = { ...ctx, schedule: ctx.schedule.filter((e) => !mine.has(e.id)) };
  return rows.map((r) => {
    if (r.deletedAt || r.status !== 'planned' || r.startUtc === undefined) return r;
    const i = appItem(r, ctx);
    const items = planItems({ ...base, schedule: all ? [...base.schedule, ...placedNow] : [] }, r.date, r.date);
    let out = r;
    if (conflictAt(i.start!, i.seconds, items)) {
      const [free] = findTimes(i.seconds, r.date, (x) => planItems({ ...base, schedule: [...base.schedule, ...placedNow] }, x, x), ctx.cal.planner, r.timeZone, ctx.now, { count: 1, days: 1, prefer: r.startTime });
      out = placed({ ...r, startTime: free?.time });
    }
    placedNow.push(out);
    return out;
  });
}

// ---------- copying weeks ----------

export interface CopyRow { key: string; name: string; localStart: LocalStart; op: PlanOp & { action: 'add' }; /** Already there from an earlier copy, or the same workout at the same time. */ already?: boolean; past?: boolean }

function copyRow(ctx: PlanContext, existing: ScheduledWorkout[], x: { key: string; workoutId: string; name: string; date: string; startTime?: string; durationMin?: number }): CopyRow {
  const localStart = startOf(x);
  const already = existing.some((e) => (e.date === x.date && e.workoutId === x.workoutId && e.startTime === x.startTime) || (e.copyOf === x.key));
  return {
    key: x.key, name: x.name, localStart, already: already || undefined, past: x.date < dateIn(ctx.now, ctx.timeZone) || undefined,
    op: { action: 'add', workoutId: x.workoutId, localStart, copyOf: x.key, durationMin: x.durationMin },
  };
}

/** The workouts of a week as new ones in another week. Not skipped ones; what recurs outside LevelApp is there already. */
export function copyWeek(ctx: PlanContext, source: string, target: string): CopyRow[] {
  const shift = diffDays(source, target);
  const all = live(ctx.schedule);
  const end = plusDays(source, 6);
  return all.filter((e) => e.date >= source && e.date <= end && e.status !== 'skipped').sort((a, b) => startOf(a).localeCompare(startOf(b)) || a.id.localeCompare(b.id))
    .map((e) => copyRow(ctx, all, { key: `${e.id}>${target}`, workoutId: e.workoutId, name: e.snap?.name ?? ctx.circuits.get(e.workoutId)?.name ?? '', date: plusDays(e.date, shift), startTime: e.startTime, durationMin: e.durationMin }));
}

/** A saved week in `weeks` weeks from `target` on, the first day of a week. */
export function applySavedWeek(ctx: PlanContext, w: SavedWeek, target: string, weeks = 1): CopyRow[] {
  const all = live(ctx.schedule);
  return Array.from({ length: weeks }, (_, n) => plusDays(target, n * 7)).flatMap((monday) => w.items.map((i, k) =>
    copyRow(ctx, all, { key: `${w.id}:${k}>${monday}`, workoutId: i.workoutId, name: ctx.circuits.get(i.workoutId)?.name ?? i.name, date: plusDays(monday, (i.day - weekdayOf(monday) + 7) % 7), startTime: i.startTime, durationMin: i.durationMin })))
    .sort((a, b) => a.localStart.localeCompare(b.localStart));
}

export const weekItems = (ctx: PlanContext, monday: string): SavedWeek['items'] => live(ctx.schedule)
  .filter((e) => e.date >= monday && e.date <= plusDays(monday, 6) && e.status !== 'skipped')
  .map((e) => ({ day: weekdayOf(e.date), startTime: e.startTime, workoutId: e.workoutId, durationMin: e.durationMin, name: e.snap?.name ?? ctx.circuits.get(e.workoutId)?.name ?? '' }))
  .sort((a, b) => a.day - b.day || (a.startTime ?? '').localeCompare(b.startTime ?? ''));

// ---------- a commitment on top of planned workouts ----------

/** Open workouts that these commitments would cover, from now on. */
export function displacedBy(ctx: PlanContext, changed: Commitment[]): PlanItem[] {
  const today = dateIn(ctx.now, ctx.timeZone);
  const open = live(ctx.schedule).filter((e) => e.status === 'planned' && e.startUtc !== undefined && e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  if (!open.length || !changed.length) return [];
  const blocks = planItems({ ...ctx, schedule: [], commitments: changed }, today, plusDays(open.at(-1)!.date, 1));
  return open.map((e) => appItem(e, ctx, today)).filter((i) => i.end! > ctx.now && conflictAt(i.start!, i.seconds, blocks)).sort((a, b) => a.start! - b.start!);
}

export type Displace = 'move' | 'anytime' | 'skip';
/** What each covered workout would become: the next free time within a week, no set time, or skipped. */
export function displacedOps(ctx: PlanContext, items: PlanItem[], choice: (id: string) => Displace): { item: PlanItem; op: PlanOp; to?: FreeTime }[] {
  const moved: ScheduledWorkout[] = [];
  const mine = new Set(items.map((i) => i.id));
  const base = { ...ctx, schedule: ctx.schedule.filter((e) => !mine.has(e.id)) };
  return items.map((item) => {
    const want = choice(item.id);
    if (want === 'skip') return { item, op: { action: 'skip', id: item.id } };
    if (want === 'move') {
      const [to] = alternatives(base, item.seconds, item.date, { count: 1, days: 8, prefer: item.startTime, also: moved });
      if (to) {
        moved.push(placed({ ...item.entry!, date: to.date, startTime: to.time }));
        return { item, op: { action: 'move', id: item.id, localStart: `${to.date}T${to.time}` }, to };
      }
    }
    return { item, op: { action: 'move', id: item.id, localStart: item.entry!.date } };
  });
}
export const localNow = (now: number, tz: string) => ({ date: dateIn(now, tz), time: timeIn(now, tz) });
