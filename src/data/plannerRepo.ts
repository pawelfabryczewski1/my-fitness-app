// Saves changes of the plan. Everything is worked out once more on the newest data inside the transaction, so another tab or
// device can't slip something in between the preview and the save.
import { ulid } from 'ulid';
import { clashes, commitmentError } from '../domain/planner/commitments';
import { displacedBy, makeRoom, previewChanges, type PlanContext, type PlanOp, type PlanPreview } from '../domain/planner/changes';
import { appItem, planRevision } from '../domain/planner/plan';
import { snapshotOf } from '../domain/planner/kinds';
import type { Commitment, PlannerSettings, SavedWeek, SavedWeekItem, StartPlan } from '../domain/planner/types';
import { calendarDefaults } from '../domain/calendar/schedule';
import { isMarkedRest } from '../domain/calendar/day';
import { dateIn } from '../domain/calendar/time';
import type { Circuit, Exercise, ScheduledWorkout } from '../domain/types';
import { effortBase, isEffort, workoutEffort, type EffortEstimate } from '../domain/planner/effort';
import { RATINGS } from '../domain/planner/ratings';
import { levelsAt } from '../domain/planner/levels';
import { loadLevelsOn, plannerV2On } from '../features/planner/flag';
import { db } from './db';

/** Everything a check needs. Of workouts and exercises only those on the plan, unless `all`. */
export async function planContext(extra: string[] = [], now = Date.now()): Promise<PlanContext> {
  const [schedule, commitments, settings] = await Promise.all([db.schedule.toArray(), db.commitments.toArray(), db.settings.get('settings')]);
  const cal = calendarDefaults(settings?.calendar);
  const ids = [...new Set([...schedule.filter((e) => !e.deletedAt && !e.snap).map((e) => e.workoutId), ...extra])];
  // The rest only has to be known to be there.
  const live = [...new Set(schedule.filter((e) => !e.deletedAt).map((e) => e.workoutId))];
  const circuits = (await db.circuits.bulkGet([...new Set([...ids, ...live])])).filter((c): c is Circuit => !!c);
  const exercises = (await db.exercises.bulkGet([...new Set(circuits.flatMap((c) => c.blocks.flatMap((b) => b.exercises.map((x) => x.exerciseId))))])).filter((e): e is Exercise => !!e);
  // Your own ratings of the workouts that are about to be planned.
  const own = plannerV2On() && extra.length ? await db.sessions.where('circuitId').anyOf(extra).toArray() : [];
  const effort = plannerV2On() ? effortBase(RATINGS, own, commitments, cal.planner?.personalEffort !== false) : undefined;
  return { schedule, commitments, sessions: [], cal, timeZone: cal.timeZone, now, effort, levels: loadLevelsOn() ? levelsAt(cal.planner) : undefined, circuits: new Map(circuits.map((c) => [c.id, c])), exMap: new Map(exercises.map((e) => [e.id, e])) };
}

/** Gives planned rows the facts of their workout as it is now, and moves them out of the way of commitments. */
export async function finishRows(rows: ScheduledWorkout[]): Promise<ScheduledWorkout[]> {
  const open = rows.filter((r) => r.status === 'planned' && !r.deletedAt);
  if (!open.length) return rows;
  const ctx = await planContext(open.map((r) => r.workoutId));
  const full = rows.map((r) => {
    const c = r.snap || r.deletedAt || r.status !== 'planned' ? undefined : ctx.circuits.get(r.workoutId);
    if (!c) return r;
    const snap = snapshotOf(c, ctx.exMap);
    return { ...r, snap, ...(ctx.effort && { est: workoutEffort(c, snap.seconds, ctx.effort) }) };
  });
  return ctx.commitments.some((c) => !c.deletedAt) ? makeRoom(ctx, full) : full;
}

export interface PlanChange { ops?: PlanOp[]; commitments?: Commitment[] }
export type CommitResult =
  | { state: 'saved'; revision: string; undo: () => Promise<UndoResult>; rows: ScheduledWorkout[]; /** Enough to undo it later. */ record: PlanRecord }
  /** The same change was saved already. */
  | { state: 'repeated'; revision: string }
  /** The plan changed since the preview, or something is in the way: nothing was saved. */
  | { state: 'stale' | 'refused'; preview: PlanPreview; displaced: number };
export interface UndoResult { undone: number; /** Changed again since, so left alone. */ kept: number }

type Row = ScheduledWorkout | Commitment;
interface Change<T extends Row> { before?: T; after: T }
/** One accepted batch with the way back. */
export interface PlanRecord { at: number; rows: Change<ScheduledWorkout>[]; blocks: Change<Commitment>[]; restDates: string[] }

async function clearRest(rows: ScheduledWorkout[]) {
  const s = await db.settings.get('settings');
  if (!s) return;
  const cal = calendarDefaults(s.calendar);
  const dates = new Set(rows.filter((e) => e.status === 'planned' && !e.deletedAt && isMarkedRest(e.date, cal)).map((e) => e.date));
  if (dates.size) await db.settings.update('settings', { calendar: { ...cal, restDates: Object.fromEntries(Object.entries(cal.restDates ?? {}).filter(([d]) => !dates.has(d))) } });
}

const tables = () => [db.schedule, db.commitments, db.settings, db.circuits, db.exercises, db.sessions];

/** `base` = the revision of the preview the person saw. All of it is saved, or nothing. */
export async function commitPlan(base: string, change: PlanChange, now = Date.now()): Promise<CommitResult> {
  const ops = change.ops ?? [];
  const commitments = change.commitments ?? [];
  return db.transaction('rw', tables(), async (): Promise<CommitResult> => {
    const ctx = await planContext(ops.flatMap((o) => ('workoutId' in o ? [o.workoutId] : [])), now);
    const have = new Set(ctx.schedule.map((e) => e.id));
    const adds = ops.filter((o) => o.action === 'add');
    if (adds.length && adds.every((o) => o.id && have.has(o.id))) return { state: 'repeated', revision: planRevision(ctx.schedule, ctx.commitments) };
    const mine = new Set(commitments.map((c) => c.id));
    const after = { ...ctx, commitments: [...ctx.commitments.filter((c) => !mine.has(c.id)), ...commitments] };
    const preview = previewChanges(after, ops);
    const next = new Map(preview.rows.map((r) => [r.id, r]));
    const left = commitments.length ? displacedBy({ ...after, schedule: [...ctx.schedule.filter((e) => !next.has(e.id)), ...preview.rows] }, commitments).length : 0;
    const revision = planRevision(ctx.schedule, ctx.commitments);
    if (revision !== base) return { state: 'stale', preview: { ...preview, revision }, displaced: left };
    const wrong = commitments.some((c) => !c.deletedAt && commitmentError(c)) || clashes(commitments, after.commitments.filter((c) => !mine.has(c.id)), dateIn(now, ctx.timeZone), 1).length > 0;
    if (!preview.ok || left || wrong) return { state: 'refused', preview: { ...preview, revision }, displaced: left };

    const rows: Change<ScheduledWorkout>[] = preview.rows.map((r) => ({ before: ctx.schedule.find((e) => e.id === r.id), after: r }));
    const blocks: Change<Commitment>[] = commitments.map((c) => ({ before: ctx.commitments.find((x) => x.id === c.id), after: c }));
    const cal = (await db.settings.get('settings'))?.calendar?.restDates;
    await db.schedule.bulkPut(preview.rows);
    await db.commitments.bulkPut(commitments);
    await clearRest(preview.rows);
    const touched = preview.rows.filter((r) => cal?.[r.date] === true).map((r) => r.date);
    return { state: 'saved', rows: preview.rows, revision: planRevision(await db.schedule.toArray(), await db.commitments.toArray()), undo: () => undoPlan(rows, blocks, touched), record: { at: now, rows, blocks, restDates: touched } };
  });
}

/** Puts back what was there, but never over something that was changed later. */
async function undoPlan(rows: Change<ScheduledWorkout>[], blocks: Change<Commitment>[], restDates: string[], now = Date.now()): Promise<UndoResult> {
  return db.transaction('rw', tables(), async () => {
    const out: UndoResult = { undone: 0, kept: 0 };
    // Together or not at all: half of an undone change could put two things at the same time.
    const same = async (t: { get: (id: string) => Promise<Row | undefined> }, list: Change<Row>[]) => (await Promise.all(list.map((x) => t.get(x.after.id)))).every((r, i) => r?.updatedAt === list[i].after.updatedAt);
    if (!(await same(db.schedule as never, rows)) || !(await same(db.commitments as never, blocks))) { out.kept = rows.length + blocks.length; return out; }
    const back = <T extends Row>(x: Change<T>): T => ({ ...(x.before ?? { ...x.after, deletedAt: now }), updatedAt: Math.max(now, x.after.updatedAt + 1) });
    await db.schedule.bulkPut(rows.map(back));
    await db.commitments.bulkPut(blocks.map(back));
    if (restDates.length) {
      const s = await db.settings.get('settings');
      const cal = calendarDefaults(s?.calendar);
      if (s) await db.settings.update('settings', { calendar: { ...cal, restDates: { ...cal.restDates, ...Object.fromEntries(restDates.map((d) => [d, true])) } } });
    }
    out.undone = rows.length + blocks.length;
    return out;
  });
}

// ---------- the last accepted review ----------

/** Stays on this device and with this account's data, until it is undone, hidden or replaced by the next one. */
export const keepRecord = (planChange: PlanRecord | undefined) => db.settings.update('settings', { planChange });
/** All of it, or nothing when any part was changed since. */
export async function undoRecord(r: PlanRecord): Promise<UndoResult> {
  const out = await undoPlan(r.rows, r.blocks, r.restDates);
  if (!out.kept) await keepRecord(undefined);
  return out;
}

// ---------- settings, saved weeks ----------

export async function updatePlanner(change: (p: PlannerSettings) => Partial<PlannerSettings>) {
  await db.transaction('rw', db.settings, async () => {
    const s = await db.settings.get('settings');
    if (!s) return;
    const cal = calendarDefaults(s.calendar);
    await db.settings.update('settings', { calendar: { ...cal, planner: { ...cal.planner, ...change(cal.planner ?? {}) } } });
  });
}
export const toggleShortlist = (id: string) => updatePlanner((p) => ({ shortlist: p.shortlist?.includes(id) ? p.shortlist.filter((x) => x !== id) : [...(p.shortlist ?? []), id] }));

export const savedWeeksRepo = {
  async save(name: string, items: SavedWeekItem[], now = Date.now()): Promise<SavedWeek> {
    const w = { id: ulid(), name: name.trim(), items, createdAt: now, updatedAt: now };
    await db.savedWeeks.put(w);
    return w;
  },
  async remove(id: string, now = Date.now()) { await db.savedWeeks.update(id, { deletedAt: now, updatedAt: now }); },
  async restore(id: string) { await db.savedWeeks.update(id, { deletedAt: undefined, updatedAt: Date.now() }); },
};

export async function setLocked(id: string, locked: boolean) {
  await db.schedule.update(id, { locked: locked || undefined, updatedAt: Date.now() });
}

/** Your own expected effort of a planned workout; undefined = the estimate again. Only the effort: nothing moves. */
export async function setEffort(id: string, effort: number | undefined, est?: EffortEstimate) {
  if (effort !== undefined && !isEffort(effort)) return;
  await db.schedule.update(id, { effort, ...(est && { est }), updatedAt: Date.now() });
}

/** What the plan expects of a workout at this moment. Taken when it starts, so later changes can't rewrite it. */
export async function startPlanOf(id: string): Promise<StartPlan | undefined> {
  const e = plannerV2On() ? await db.schedule.get(id) : undefined;
  if (!e || e.deletedAt) return undefined;
  const i = appItem(e, await planContext([e.workoutId]));
  return { ...(i.expected?.value !== undefined && { effort: i.expected.value }), seconds: i.seconds };
}
