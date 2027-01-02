// Load levels and targets: the 17 checks of the prompt that are about numbers and saved data.
import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createBackup, restoreBackup } from '../src/data/backup';
import { db, FitnessDB } from '../src/data/db';
import { keepRecord, commitPlan, undoRecord } from '../src/data/plannerRepo';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { syncOnce } from '../src/data/sync/engine';
import { zonedToUtc } from '../src/domain/calendar/time';
import { newCommitment } from '../src/domain/planner/commitments';
import { levelOf, levelsAt, progressOf, scaleError, scaleOf, sumOf, verdictOf, withChange } from '../src/domain/planner/levels';
import { itemLoad, loadFor } from '../src/domain/planner/load';
import { loggedRow, openOn, rateRow, usedNames, type LoadInput } from '../src/domain/planner/logged';
import { countedItems, planItems, planRevision } from '../src/domain/planner/plan';
import type { Commitment, PlannerSettings } from '../src/domain/planner/types';
import { FakeAccount } from './fixtures/fakeAccount';
import { context, entry, loadContent, TZ, WEEK } from './fixtures/plannerV2';

let c: Awaited<ReturnType<typeof loadContent>>;
beforeAll(async () => { c = await loadContent(); });
const train = (date: string, over: Partial<Commitment> = {}, startTime = '18:00', endTime = '19:30') => ({ ...newCommitment({ kind: 'training', title: 'Football training', date, startTime, endTime, allDay: false, beforeMin: 0, afterMin: 0, timeZone: TZ }, 1), id: `t-${date}`, ...over });
const ctxOf = (commitments: Commitment[], x: { planner?: PlannerSettings; now?: string; schedule?: ReturnType<typeof entry>[] } = {}) => {
  const ctx = context(c, { schedule: x.schedule ?? [], commitments, planner: x.planner, now: zonedToUtc(x.now ?? '2027-01-02', '09:00', TZ) });
  return { ...ctx, levels: levelsAt(x.planner) };
};
const today = (ctx: { now: number }) => new Date(ctx.now + 3_600_000).toISOString().slice(0, 10);
const over = (ctx: ReturnType<typeof ctxOf>, from: string, to: string) => progressOf(countedItems(ctx, from, to), from, to, TZ, today(ctx), ctx.now);
const on = (ctx: ReturnType<typeof ctxOf>, date: string) => planItems(ctx, date, date).filter((i) => i.date === date);
const effort = (minutes: number | undefined, e?: number): LoadInput => ({ by: 'effort', minutes, effort: e });
const log = (date: string, load: LoadInput, title = 'Run') => loggedRow({ title, date, load }, TZ, 1);

describe('the scale', () => {
  it('starts at 375, 525 and 600 for a training, four times that for a week, and 52 weeks over 12 for a month', () => {
    const s = scaleOf();
    expect([s.day, s.week, s.month]).toEqual([{ medium: 375, high: 525, veryHigh: 600 }, { medium: 1500, high: 2100, veryHigh: 2400 }, { medium: 6500, high: 9100, veryHigh: 10400 }]);
  });
  it.each([[0, undefined], [1, 'low'], [374, 'low'], [375, 'medium'], [524, 'medium'], [525, 'high'], [599, 'high'], [600, 'veryHigh'], [5000, 'veryHigh']])('calls %i AU %s', (au, level) => expect(levelOf(au, scaleOf().day)).toBe(level));
  it('follows a changed training, but keeps numbers you typed', () => {
    const s = scaleOf({ productive: 60, days: 3, week: { high: 2000 } });
    expect(s.day).toEqual({ medium: 300, high: 420, veryHigh: 480 });
    expect(s.week).toEqual({ medium: 900, high: 2000, veryHigh: 1440 });
    expect(scaleError(s)).toEqual({ kind: 'order', of: 'week', step: 'veryHigh' });
    expect(scaleError(scaleOf({ productive: 100 }))).toEqual({ kind: 'productive' });
    expect(scaleError(scaleOf())).toBeUndefined();
  });
});

describe('what counts', () => {
  it('takes 75 of the 90 minutes of a planned football training, and all of them once you report 60', () => {
    const plan = (x: Partial<Commitment>) => itemLoad(on(ctxOf([train('2027-01-05', x)]), '2027-01-05')[0]).au;
    expect(plan({ effort: 7 })).toBeCloseTo(525);
    expect(plan({ effort: 7, playMin: 90 })).toBe(630);
    const d = ctxOf([train('2027-01-05', { effort: 7 })], { now: '2027-01-06' });
    const rated = ctxOf([rateRow(d.commitments[0], '2027-01-05', effort(60, 7), d)], { now: '2027-01-06' });
    const i = on(rated, '2027-01-05')[0];
    expect(itemLoad(i).au).toBe(420);
    expect(i.plan).toMatchObject({ effort: 7, seconds: 75 * 60 });
  });
  it('counts a LevelApp workout in full', () => {
    const ctx = ctxOf([], { schedule: [entry(c, 'mon', 'tpl_la40-dumbbell-muscle-builder-intermediate', WEEK, '07:00')] });
    const i = on(ctx, WEEK)[0];
    expect(itemLoad(i).au).toBeCloseTo((i.expected!.value! * i.seconds) / 60);
  });
  it('never says below a target while an effort is missing', () => {
    const planner: PlannerSettings = { load: { targets: [{ from: '2026-01-01', v: { week: { level: 'medium' } } }] } };
    const ctx = ctxOf([train('2027-01-05', { effort: 5 }), train('2027-01-07')], { planner });
    const p = over(ctx, WEEK, '2027-01-10');
    expect(p.missing).toBe(1);
    expect(verdictOf(ctx.levels.week(WEEK)!, p)).toEqual({ kind: 'atLeast', n: 1 });
    const later = { ...ctx, now: zonedToUtc('2027-01-12', '09:00', TZ) };
    expect(verdictOf(ctx.levels.week(WEEK)!, over(later, WEEK, '2027-01-10')).kind).toBe('atLeast');
  });
  it('never counts planned training as done', () => {
    const p = over(ctxOf([train('2027-01-05', { effort: 8 })]), WEEK, '2027-01-10');
    expect([p.done.au, Math.round(p.expected.au)]).toEqual([0, 600]);
  });
  it('leaves blocked time out, and counts games', () => {
    const ctx = ctxOf([train('2027-01-05', { kind: 'busy', effort: 8 }), train('2027-01-06', { kind: 'game', effort: 8 })]);
    expect(over(ctx, WEEK, '2027-01-10').expected.n).toBe(1);
  });
});

describe('targets', () => {
  const planner: PlannerSettings = { load: { targets: [{ from: '2026-01-01', v: { week: { level: 'medium' }, month: 'follow', weekdays: { 1: { level: 'high' }, 2: 'rest' } } }] } };
  const week = (au: number, now = '2027-01-04') => { const ctx = ctxOf([log('2027-01-04', { by: 'au', au: Math.min(au, 3000) })], { planner, now }); return verdictOf(ctx.levels.week(WEEK)!, over(ctx, WEEK, '2027-01-10')); };
  it('says on course, short by and over by during the week, and on, below or above after it', () => {
    expect(week(1500)).toEqual({ kind: 'onCourse' });
    expect(week(1260)).toEqual({ kind: 'shortBy', by: 240 });
    expect(week(2100)).toEqual({ kind: 'overBy', by: 1 });
    expect([1500, 1260, 2100].map((n) => week(n, '2027-01-12').kind)).toEqual(['on', 'below', 'above']);
  });
  it('takes the month from the week', () => expect(levelsAt(planner).month('2027-01-04')).toEqual({ min: 6500, end: 9100 }));
  it('knows a rest day', () => {
    expect(levelsAt(planner).day('2027-01-06')).toBe('rest');
    expect(verdictOf('rest', over(ctxOf([train('2027-01-06', { effort: 3 })], { planner }), '2027-01-06', '2027-01-06')).kind).toBe('notRest');
  });
  it('leaves past weeks and months with the thresholds and the target they had', () => {
    const scales = withChange([{ from: '2026-01-01', v: {} }], '2027-01-12', { productive: 60 });
    const targets = withChange(planner.load!.targets, '2027-01-12', { week: { level: 'high' as const } });
    const l = levelsAt({ load: { scales, targets } });
    expect([l.scale('2027-01-10').week.medium, l.scale('2027-01-11').week.medium]).toEqual([1500, 1200]);
    expect([l.monthScale('2026-12-31').month.medium, l.monthScale('2027-01-01').month.medium]).toEqual([6500, 5200]);
    expect(l.week('2027-01-10')).toEqual({ min: 1500, end: 2100 });
    expect(l.week('2027-01-11')).toEqual({ min: 1680, end: 1920 });
  });
});

describe('training logged after the fact', () => {
  it('adds 50 minutes at effort 5 to the day, the week and the month, as achieved', () => {
    const ctx = ctxOf([log('2027-01-05', effort(50, 5))], { now: '2027-01-07' });
    for (const [a, b] of [['2027-01-05', '2027-01-05'], [WEEK, '2027-01-10'], ['2027-01-01', '2027-01-31']]) expect(over(ctx, a, b).done.au).toBe(250);
    expect(loadFor(countedItems(ctx, WEEK, '2027-01-10'), WEEK, '2027-01-10', TZ, 'planned').n).toBe(0);
  });
  it('counts 250 AU typed in the same, and makes up no effort', () => {
    const ctx = ctxOf([log('2027-01-05', { by: 'au', au: 250 })], { now: '2027-01-07' });
    expect(sumOf(over(ctx, WEEK, '2027-01-10')).au).toBe(250);
    expect(on(ctx, '2027-01-05')[0]).toMatchObject({ au: 250, adhoc: true });
    expect(on(ctx, '2027-01-05')[0].reported).toBeUndefined();
  });
  it('rates the planned one of that day, once', () => {
    const ctx = ctxOf([train('2027-01-05', { effort: 6 })], { now: '2027-01-07' });
    const [open] = openOn(ctx, '2027-01-05');
    expect(open.name).toBe('Football training');
    const next = ctxOf([rateRow(ctx.commitments[0], '2027-01-05', effort(80, 8), ctx)], { now: '2027-01-07' });
    expect(openOn(next, '2027-01-05')).toEqual([]);
    expect(over(next, WEEK, '2027-01-10').done).toMatchObject({ n: 1, au: 640 });
  });
  it('offers the names used before with their minutes', () => {
    const ctx = ctxOf([log('2026-12-20', effort(50, 5)), log('2026-12-29', effort(40, 5), 'Gym')]);
    expect(usedNames(ctx)).toEqual([{ name: 'Gym', minutes: 40 }, { name: 'Run', minutes: 50 }]);
  });
});

describe('saved for real', () => {
  beforeEach(async () => { await db.delete(); await db.open(); await ensureSeeded(db); });
  const save = async () => {
    const row = log('2027-01-05', { by: 'au', au: 250 });
    const r = await commitPlan(planRevision([], []), { commitments: [row] }, 5);
    if (r.state !== 'saved') throw new Error(r.state);
    return { row, r };
  };
  it('is taken back by Undo', async () => {
    const { r } = await save();
    await keepRecord(r.record);
    expect((await db.commitments.toArray()).filter((x) => !x.deletedAt)).toHaveLength(1);
    await undoRecord(r.record);
    expect((await db.commitments.toArray()).filter((x) => !x.deletedAt)).toHaveLength(0);
  });
  it('reaches another browser', async () => {
    const { row } = await save();
    const account = new FakeAccount();
    const other = new FitnessDB('levels-other');
    await ensureSeeded(other);
    for (const d of [db, other]) await syncOnce(d, 'me', account);
    expect(await other.commitments.get(row.id)).toMatchObject({ logs: { '2027-01-05': { au: 250 } }, adhoc: true });
    other.close(); await Dexie.delete('levels-other');
  });
  it('comes back from a backup, with the levels and targets', async () => {
    const { row } = await save();
    const s = (await db.settings.get('settings'))!;
    const load: PlannerSettings['load'] = { scales: [{ from: '2027-01-02', v: { productive: 60 } }], targets: [{ from: '2027-01-02', v: { week: { min: 1500, max: 2000 } } }] };
    await db.settings.update('settings', { calendar: { ...s.calendar!, planner: { ...s.calendar?.planner, load } } });
    const file = JSON.parse(JSON.stringify(await createBackup()));
    await db.delete(); await db.open(); await ensureSeeded(db);
    await restoreBackup(file);
    expect((await db.commitments.toArray())[0]).toMatchObject({ logs: { '2027-01-05': { au: 250 } }, adhoc: true, id: row.id });
    expect((await db.settings.get('settings'))!.calendar!.planner!.load).toEqual(load);
  });
});
