// Planner V2 saved for real: one batch and its Undo, retries, old data, two browsers, backup, and the import of reviewed scores.
import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import { createBackup, restoreBackup } from '../src/data/backup';
import { db, FitnessDB } from '../src/data/db';
import { commitPlan, keepRecord, planContext, setEffort, startPlanOf, undoRecord, updatePlanner } from '../src/data/plannerRepo';
import { ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { ensureWorkoutLibrary } from '../src/data/seed/workoutLibrary';
import { syncOnce } from '../src/data/sync/engine';
import { calendarDefaults } from '../src/domain/calendar/schedule';
import { plusDays } from '../src/domain/calendar/time';
import { planRevision } from '../src/domain/planner/plan';
import { withIds } from '../src/domain/planner/changes';
import { buildDraft } from '../src/domain/planner/draft';
import { logCommitment } from '../src/domain/planner/commitments';
import { applyReview, REVIEW_SCHEMA, type RatingsFile } from '../src/domain/planner/reviewImport';
import { issuesOf, weekState, weekView } from '../src/domain/planner/week';
import { FakeAccount } from './fixtures/fakeAccount';
import { HOURS, NOW, PREFS, sampleWeek, TZ, WEEK } from './fixtures/plannerV2';

const ctxNow = async () => planContext((await db.circuits.toArray()).map((c) => c.id), NOW);
const rows = async () => (await db.schedule.toArray()).filter((e) => !e.deletedAt).map((e) => `${e.id.slice(0, 4)} ${e.date} ${e.startTime} ${e.workoutId}`).sort();
beforeEach(async () => {
  const sample = await sampleWeek();
  await db.delete(); await db.open(); await ensureSeeded(db); await ensurePresetCircuits(db); await ensureWorkoutLibrary(db);
  const s = (await db.settings.get('settings'))!;
  await db.settings.update('settings', { calendar: { ...calendarDefaults(s.calendar), timeZone: TZ, defaultReminders: [], restDates: { '2027-01-06': true }, planner: { windows: HOURS, week: PREFS } } });
  await db.schedule.bulkPut(sample.schedule); await db.commitments.bulkPut(sample.commitments);
});
const draftOps = async (weeks = [WEEK]) => { const ctx = await ctxNow(); return { ctx, base: planRevision(ctx.schedule, ctx.commitments), ops: withIds(buildDraft(ctx, weeks, { fill: true }).actions.map((a) => a.op)) }; };

describe('an accepted review', () => {
  it('works out a proposal without writing anything', async () => {
    const before = await rows();
    await draftOps([0, 7, 14, 21].map((n) => plusDays(WEEK, n)));
    expect(await rows()).toEqual(before);
  });
  it('saves four weeks at once, adds nothing when the same save is tried again, and one Undo later takes all of it back', async () => {
    const before = await rows();
    const { base, ops } = await draftOps([0, 7, 14, 21].map((n) => plusDays(WEEK, n)));
    const r = await commitPlan(base, { ops }, NOW);
    if (r.state !== 'saved') throw new Error(r.state);
    await keepRecord(r.record);
    const after = await rows();
    expect(after.length).toBeGreaterThan(before.length + 8);
    expect((await commitPlan(base, { ops }, NOW)).state).not.toBe('saved');
    expect(await rows()).toEqual(after);
    // The way back survives closing the app.
    db.close(); await db.open();
    expect(await undoRecord((await db.settings.get('settings'))!.planChange!)).toMatchObject({ kept: 0 });
    expect(await rows()).toEqual(before);
    expect((await db.settings.get('settings'))!.planChange).toBeUndefined();
  });
  it('leaves alone what was changed since and keeps the offer', async () => {
    const { base, ops } = await draftOps();
    const r = await commitPlan(base, { ops }, NOW);
    if (r.state !== 'saved') throw new Error(r.state);
    await keepRecord(r.record);
    const mine = ops.find((o) => o.action === 'add')!;
    await db.schedule.update((mine as { id: string }).id, { note: 'mine', updatedAt: NOW + 5000 });
    expect((await undoRecord(r.record)).kept).toBeGreaterThan(0);
    expect((await db.schedule.get((mine as { id: string }).id))!.deletedAt).toBeFalsy();
    expect((await db.settings.get('settings'))!.planChange).toBeDefined();
  });
  it('saves nothing when the plan or an effort changed since it was worked out', async () => {
    const { base, ops } = await draftOps();
    await setEffort('sat', 7);
    const before = await rows();
    expect((await commitPlan(base, { ops }, NOW)).state).toBe('stale');
    expect(await rows()).toEqual(before);
  });
  it('saves nothing at all when one part of it no longer fits', async () => {
    const { ops } = await draftOps();
    const ctx = await ctxNow();
    const before = await rows();
    const r = await commitPlan(planRevision(ctx.schedule, ctx.commitments), { ops: [...ops, ...withIds([{ action: 'add', workoutId: ops[0] && 'sat', localStart: '2027-01-05T19:30' }])] }, NOW);
    expect(r.state).toBe('refused');
    expect(await rows()).toEqual(before);
  });
});

describe('effort that is saved', () => {
  it('takes whole numbers from 0 to 10 only, and keeps 0 apart from nothing', async () => {
    await setEffort('sat', 11); await setEffort('sat', -1); await setEffort('sat', 4.5);
    expect((await db.schedule.get('sat'))!.effort).toBeUndefined();
    await setEffort('sat', 0);
    expect((await db.schedule.get('sat'))!.effort).toBe(0);
    await setEffort('sat', undefined);
    expect((await db.schedule.get('sat'))!.effort).toBeUndefined();
  });
  it('keeps the plan as it stood at the start, whatever is changed later', async () => {
    await setEffort('sat', 6);
    const plan = await startPlanOf('sat');
    expect(plan).toEqual({ effort: 6, seconds: 900 });
    await setEffort('sat', 9);
    expect(plan).toEqual({ effort: 6, seconds: 900 });
  });
  it('changing week settings moves nothing', async () => {
    const before = await rows();
    await updatePlanner((p) => ({ weeks: { ...p.weeks, [WEEK]: { ...PREFS, matchHours: 48 } } }));
    expect(await rows()).toEqual(before);
    const ctx = await ctxNow();
    expect(issuesOf(weekView(ctx, WEEK)).length).toBeGreaterThan(0);
    expect(weekState(ctx, plusDays(WEEK, 7)).prefs.matchHours).toBe(30);
  });
});

describe('data of before and elsewhere', () => {
  it('reads rows that know nothing of effort, and invents no rating for them', async () => {
    const e = (await db.schedule.get('sat'))!;
    expect('effort' in e).toBe(false);
    expect((await ctxNow()).schedule.find((x) => x.id === 'sat')).toEqual(e);
    expect(new FitnessDB().verno).toBe(9);
  });
  it('carries effort, logs and week settings to another browser, but not the offer to undo', async () => {
    const account = new FakeAccount();
    await setEffort('sat', 7);
    const football = (await db.commitments.get('football'))!;
    await db.commitments.put(logCommitment(football, '2027-01-05', { minutes: 105, effort: 8, plan: { effort: 6, seconds: 7200 } }, football.updatedAt + 10));
    await keepRecord({ at: NOW, rows: [], blocks: [], restDates: [] });
    const other = new FitnessDB('v2-other');
    await ensureSeeded(other); await ensurePresetCircuits(other); await ensureWorkoutLibrary(other);
    for (const d of [db, other, db, other]) await syncOnce(d, 'me', account);
    expect((await other.schedule.get('sat'))!.effort).toBe(7);
    expect(Object.values((await other.commitments.get('football'))!.logs ?? {})[0]).toMatchObject({ minutes: 105, effort: 8, plan: { effort: 6, seconds: 7200 } });
    const s = (await other.settings.get('settings'))!;
    expect(s.calendar!.planner!.week).toEqual(PREFS);
    expect(s.planChange).toBeUndefined();
    other.close(); await Dexie.delete('v2-other');
  });
  it('is in the backup', async () => {
    await setEffort('sat', 7);
    const backup = await createBackup(db);
    await setEffort('sat', 2);
    await db.schedule.delete('mon');
    await restoreBackup(backup, 'replace', db);
    expect((await db.schedule.get('sat'))!.effort).toBe(7);
    expect(await db.schedule.get('mon')).toBeDefined();
  });
});

describe('reviewed scores', () => {
  const have: RatingsFile = { version: '1', source: 'x', status: 'provisional', provisional: { 2: ['plank'], 7: ['burpee'] }, reviewed: {}, workouts: {} };
  const ids = new Set(['plank', 'burpee']);
  const d = (x: object) => ({ id: 'plank', proposal: 2, status: 'reviewed', rating: 3, reviewer: 'P', note: 'ok', at: '2027-01-02T10:00:00Z', ...x });
  const run = (...decisions: object[]) => applyReview(have, { schema: REVIEW_SCHEMA, snapshot: '2026-12-31', decisions }, ids);
  it('puts reviewed ones in and leaves what is on hold provisional', () => {
    const r = run(d({}), d({ id: 'burpee', proposal: 7, status: 'hold', rating: null }));
    expect(r.file).toMatchObject({ reviewed: { plank: 3 }, status: 'partly reviewed' });
    expect(r.held).toEqual(['burpee']);
    expect(have.reviewed).toEqual({});
  });
  it.each([['an unknown exercise', d({ id: 'nope' })], ['a changed proposal', d({ proposal: 5 })], ['11', d({ rating: 11 })], ['half a point', d({ rating: 2.5 })], ['no reviewer', d({ reviewer: ' ' })], ['another state', d({ status: 'pending' })]])('refuses the whole file for %s', (_, bad) => {
    const r = run(d({ id: 'burpee', proposal: 7 }), bad);
    expect(r.problems).toHaveLength(1);
    expect(r.file).toBe(have);
  });
  it('refuses doubles and other files', () => { expect(run(d({}), d({})).problems).toHaveLength(1); expect(applyReview(have, { schema: 'levelapp.qa.v1', decisions: [] }, ids).problems).toHaveLength(1); });
});
