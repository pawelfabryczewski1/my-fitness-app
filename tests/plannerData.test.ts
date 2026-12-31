// Saving the plan: all or nothing, Undo, two browsers, backup, and finishing a planned workout.
import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createBackup, restoreBackup } from '../src/data/backup';
import { db, FitnessDB } from '../src/data/db';
import { commitPlan, planContext, savedWeeksRepo, type PlanChange } from '../src/data/plannerRepo';
import { sessionsRepo } from '../src/data/repositories';
import { scheduleRepo } from '../src/data/scheduleRepo';
import { ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { ensureWorkoutLibrary } from '../src/data/seed/workoutLibrary';
import { syncOnce } from '../src/data/sync/engine';
import { calendarDefaults, newEntry } from '../src/domain/calendar/schedule';
import { zonedToUtc } from '../src/domain/calendar/time';
import { displacedBy, displacedOps, previewChanges, withIds, type PlanOp } from '../src/domain/planner/changes';
import { editCommitment, newCommitment } from '../src/domain/planner/commitments';
import { matchesPlan, NO_PLAN_FILTER, planFilterCount } from '../src/domain/planner/filter';
import { countedItems, planItems, unplannedItems } from '../src/domain/planner/plan';
import { adherence, planStats } from '../src/domain/planner/stats';
import type { WorkoutSession } from '../src/domain/types';
import { FakeAccount } from './fixtures/fakeAccount';

const TZ = 'Europe/Warsaw';
const NOW = zonedToUtc('2026-12-28', '05:00', TZ);
const W = 'tpl_la40-30-minute-full-body-advanced';
const add = (localStart: string, workoutId = W): PlanOp => withIds([{ action: 'add', workoutId, localStart }])[0];
const football = () => newCommitment({ kind: 'training', title: 'Football training', date: '2026-11-30', startTime: '19:00', endTime: '21:00', allDay: false, beforeMin: 0, afterMin: 0, timeZone: TZ, repeat: { byDay: [1, 3], interval: 1 } }, NOW);
const save = async (change: PlanChange) => {
  const ctx = await planContext(change.ops?.flatMap((o) => ('workoutId' in o ? [o.workoutId] : [])), NOW);
  return commitPlan(previewChanges(ctx, change.ops ?? []).revision, change, NOW);
};
const saved = async (change: PlanChange) => { const r = await save(change); if (r.state !== 'saved') throw new Error(r.state); return r; };
const open = async () => (await db.schedule.toArray()).filter((e) => !e.deletedAt);
const opened: FitnessDB[] = [];

beforeEach(async () => {
  await db.delete(); await db.open(); await ensureSeeded(db); await ensurePresetCircuits(db); await ensureWorkoutLibrary(db);
  const s = (await db.settings.get('settings'))!;
  await db.settings.update('settings', { calendar: { ...calendarDefaults(s.calendar), timeZone: TZ, defaultReminders: [] } });
});
afterEach(() => { for (const x of opened.splice(0)) x.close(); });

describe('saving the plan', () => {
  it('saves workouts with their facts, and Undo takes them off again', async () => {
    const r = await saved({ ops: [add('2027-01-02T10:00'), add('2027-01-03')] });
    expect((await open()).map((e) => [e.date, e.startTime, e.durationMin, e.snap?.level]).sort()).toEqual([['2027-01-02', '10:00', 30, 'advanced'], ['2027-01-03', undefined, 30, 'advanced']]);
    expect(await r.undo()).toEqual({ undone: 2, kept: 0 });
    expect(await open()).toEqual([]);
  });
  it('saves a repeated tap once', async () => {
    const op = add('2027-01-02T10:00');
    await saved({ ops: [op] });
    expect((await save({ ops: [op] })).state).toBe('repeated');
    expect(await open()).toHaveLength(1);
  });
  it('saves nothing when the plan changed since the preview', async () => {
    const seen = previewChanges(await planContext([W], NOW), []).revision;
    await saved({ commitments: [football()] });
    expect((await commitPlan(seen, { ops: [add('2027-01-02T10:00')] }, NOW)).state).toBe('stale');
    expect(await open()).toEqual([]);
  });
  it('saves nothing at all when one of several is in the way of football', async () => {
    await saved({ commitments: [football()] });
    expect((await save({ ops: [add('2027-01-02T10:00'), add('2026-12-31T19:30')] })).state).toBe('refused');
    expect(await open()).toEqual([]);
    await saved({ ops: [add('2026-12-31T21:00')] });
    expect(await open()).toHaveLength(1);
  });
  it('blocks time over a planned workout only with a choice for it, and undoes both together', async () => {
    await saved({ ops: [add('2026-12-31T19:30')] });
    const block = football();
    expect(await save({ commitments: [block] })).toMatchObject({ state: 'refused', displaced: 1 });
    const ctx = await planContext([], NOW);
    const after = { ...ctx, commitments: [block] };
    const ops = displacedOps(after, displacedBy(after, [block]), () => 'move').map((x) => x.op);
    const r = await saved({ commitments: [block], ops });
    const [moved] = await open();
    expect(moved.startTime).not.toBe('19:30');
    await r.undo();
    expect((await open())[0].startTime).toBe('19:30');
    expect((await db.commitments.toArray()).filter((c) => !c.deletedAt)).toEqual([]);
  });
  it('Undo leaves alone what was changed later', async () => {
    const r = await saved({ ops: [add('2027-01-02T10:00')] });
    const [e] = await open();
    await db.schedule.update(e.id, { startTime: '12:00', updatedAt: e.updatedAt + 5 });
    expect(await r.undo()).toEqual({ undone: 0, kept: 1 });
    expect((await open())[0].startTime).toBe('12:00');
  });
  it('a workout on a rest day clears the mark, Undo puts it back', async () => {
    const cal = async () => (await db.settings.get('settings'))!.calendar!.restDates;
    await db.settings.update('settings', { calendar: { ...(await db.settings.get('settings'))!.calendar!, restDates: { '2027-01-02': true } } });
    const r = await saved({ ops: [add('2027-01-02T10:00')] });
    expect(await cal()).toEqual({});
    await r.undo();
    expect(await cal()).toEqual({ '2027-01-02': true });
  });
  it('a finished workout keeps its planned length and is linked once', async () => {
    await saved({ ops: [add('2026-12-28T10:00')] });
    const [e] = await open();
    const startedAt = zonedToUtc('2026-12-28', '11:00', TZ);
    const s = { id: 's1', circuitId: W, circuitSnapshot: (await db.circuits.get(W))!, startedAt, endedAt: startedAt + 1_200_000, activeDurationMs: 1_200_000, endedEarly: false, sets: [], createdAt: startedAt, updatedAt: startedAt } as WorkoutSession;
    await sessionsRepo.save(s);
    await scheduleRepo.linkSession(s, e.id);
    await scheduleRepo.linkSession(s, e.id);
    const rows = await open();
    expect(rows.map((x) => [x.status, x.completedSessionId, x.snap?.seconds])).toEqual([['completed', 's1', 1800]]);
    const ctx = await planContext([], startedAt + 2_000_000);
    const stats = planStats(planItems({ ...ctx, sessions: [s] }, '2026-12-28', '2027-01-03'), '2026-12-28', '2027-01-03', TZ);
    expect([stats.app.n, stats.app.sec]).toEqual([1, 1800]);
  });
});

describe('plan data elsewhere', () => {
  it('is the same in a second browser, with a cancelled date and saved weeks', async () => {
    const account = new FakeAccount();
    const other = new FitnessDB(`planner-other-${Date.now()}`);
    opened.push(other);
    await ensureSeeded(other); await ensurePresetCircuits(other); await ensureWorkoutLibrary(other);
    const block = football();
    await saved({ commitments: [block], ops: [add('2027-01-02T10:00')] });
    await db.commitments.bulkPut(editCommitment(block, '2026-12-29', { startTime: '18:30' }, 'this', NOW + 5));
    await savedWeeksRepo.save('Football week', [{ day: 5, startTime: '10:00', workoutId: W }] as never);
    for (const d of [db, other, db, other]) await syncOnce(d, 'me', account);
    for (const store of ['commitments', 'savedWeeks', 'schedule'] as const) expect(await other.table(store).toArray(), store).toEqual(await db.table(store).toArray());
    expect(await other.commitments.count()).toBe(1);
  });
  it('is in a backup, and an older backup without it still opens', async () => {
    await saved({ commitments: [football()], ops: [add('2027-01-02T10:00')] });
    const file = await createBackup();
    await db.commitments.clear();
    await restoreBackup(file);
    expect(await db.commitments.count()).toBe(1);
    const { commitments: _, savedWeeks: __, ...old } = file as unknown as Record<string, unknown>;
    await restoreBackup(old as never);
    expect(await db.commitments.count()).toBe(0);
    expect(await open()).toHaveLength(1);
  });
});

describe('database version 9', () => {
  it('keeps what was planned before, and version 8 of the app still opens it afterwards', async () => {
    const name = `planner-upgrade-${Date.now()}`;
    const v8 = () => { const d = new Dexie(name); d.version(8).stores({ schedule: 'id, workoutId, date, updatedAt, completedSessionId', syncState: 'key, store, waiting', settings: 'id', circuits: 'id' }); return d; };
    const old = v8();
    const row = newEntry({ workoutId: 'a', date: '2027-01-02', startTime: '10:00', durationMin: 30, timeZone: TZ });
    await old.table('schedule').add(row);
    await old.table('syncState').bulkAdd([{ key: '#cursor', rev: 41 }, { key: 'schedule:x', store: 'schedule', rev: 7 }]);
    old.close();
    const now = new FitnessDB(name);
    expect(await now.schedule.get(row.id)).toEqual(row);
    expect([await now.commitments.count(), await now.savedWeeks.count()]).toEqual([0, 0]);
    expect((await now.table('syncState').get('#cursor')).rev).toBe(0);
    expect((await now.table('syncState').get('schedule:x')).rev).toBe(7);
    await now.commitments.add(football());
    now.close();
    const back = v8();
    expect(await back.table('schedule').get(row.id)).toEqual(row);
    back.close();
  });
});

describe('show only', () => {
  it('combines what is chosen and never matches blocked time by type', async () => {
    await saved({ commitments: [football()], ops: [add('2027-01-02T10:00')] });
    const items = planItems(await planContext([], NOW), '2026-12-28', '2027-01-03');
    const n = (f: Partial<typeof NO_PLAN_FILTER>) => items.filter((i) => matchesPlan(i, { ...NO_PLAN_FILTER, ...f })).length;
    expect([n({}), n({ source: 'app' }), n({ source: 'external' }), n({ types: ['fullBody'] }), n({ types: ['fullBody'], levels: ['beginner'] }), n({ status: 'done' }), n({ date: '2026-12-31' })]).toEqual([3, 1, 2, 1, 0, 0, 1]);
    expect(planFilterCount({ ...NO_PLAN_FILTER, types: ['fullBody'], source: 'app' })).toBe(2);
  });
});

describe('workouts that were not planned', () => {
  const done = async (id: string, local: string, min: number, workoutId = W): Promise<WorkoutSession> => {
    const startedAt = zonedToUtc(local.slice(0, 10), local.slice(11), TZ);
    return { id, circuitId: workoutId, circuitSnapshot: (await db.circuits.get(workoutId))!, startedAt, endedAt: startedAt + min * 60_000, activeDurationMs: min * 60_000, endedEarly: false, sets: [], createdAt: startedAt, updatedAt: startedAt };
  };
  const [from, to] = ['2026-12-28', '2027-01-03'];
  it('count once with the time trained, and stay out of the share that was due', async () => {
    await saved({ commitments: [football()], ops: [add('2026-12-28T10:00')] });
    const planned = await done('s1', '2026-12-28T10:00', 28);
    await sessionsRepo.save(planned);
    const [e] = await open();
    await scheduleRepo.linkSession(planned, e.id);
    const now = zonedToUtc('2027-01-01', '12:00', TZ);
    const ctx = { ...(await planContext([], now)), sessions: [planned, await done('s2', '2026-12-31T08:00', 12), await done('s3', '2027-01-04T08:00', 50)] };
    const items = countedItems(ctx, from, to);
    const s = planStats(items, from, to, TZ);
    expect([s.app.n, s.app.sec / 60, s.unplanned.n, s.unplanned.sec / 60, s.sec / 60, s.activeDays]).toEqual([2, 42, 1, 12, 282, 3]);
    expect([s.byLevel.advanced.n, s.byLevel.advanced.sec / 60, s.done.n, s.done.actualSec / 60]).toEqual([2, 42, 1, 28]);
    expect(adherence(items, from, to, now, '2027-01-01')).toMatchObject({ due: 1, done: 1 });
    expect(planItems(ctx, from, to).some((i) => i.session)).toBe(false);
  });
  it('one stopped early while it is still open on the plan is not counted twice', async () => {
    await saved({ ops: [add('2026-12-28T10:00')] });
    const ctx = { ...(await planContext([], NOW)), sessions: [await done('s1', '2026-12-28T10:00', 5)] };
    expect(unplannedItems(ctx, from, to)).toHaveLength(1);
    expect(planStats(countedItems(ctx, from, to), from, to, TZ).sec / 60).toBe(30);
  });
  it('a workout from an old history without its exercises still counts', async () => {
    const s = { ...(await done('s1', '2026-12-28T10:00', 20)), circuitSnapshot: { name: 'Old', tags: [] } as never };
    const r = planStats(countedItems({ ...(await planContext([], NOW)), sessions: [s] }, from, to), from, to, TZ);
    expect([r.sec / 60, r.byLevel.none.n]).toEqual([20, 1]);
  });
});
