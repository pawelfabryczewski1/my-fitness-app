// The planner's rules against the reference week in docs/PLANNER.md: 28 December 2026 to 3 January 2027, football on Tuesdays and Thursdays.
import { describe, expect, it } from 'vitest';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { loadLibrary } from '../src/data/seed/workoutLibrary';
import { calendarDefaults } from '../src/domain/calendar/schedule';
import { zonedToUtc } from '../src/domain/calendar/time';
import { bestStart, conflictAt, findTimes, freeGaps, roomFrom, windowsFor } from '../src/domain/planner/availability';
import { alternatives, applySavedWeek, copyWeek, displacedBy, displacedOps, makeRoom, previewChanges, weekItems, type PlanContext, type PlanOp } from '../src/domain/planner/changes';
import { checkProposal, coachRequest, COACH_PLANNING, type CoachProposal, type SuggestionProvider } from '../src/domain/planner/coach';
import { cancelDates, clashes, commitmentError, editCommitment, newCommitment, occurrences, removeCommitment, ruleDates } from '../src/domain/planner/commitments';
import { dropFilter, findWorkouts, NO_PICK_FILTERS, type Candidate } from '../src/domain/planner/find';
import { snapshotOf, trainingType } from '../src/domain/planner/kinds';
import { planItems, planRevision } from '../src/domain/planner/plan';
import { adherence, planStats } from '../src/domain/planner/stats';
import type { Commitment, CommitmentFields } from '../src/domain/planner/types';
import { searchWorkouts } from '../src/domain/search/workoutSearch';
import { workoutFacets } from '../src/domain/search/workoutFilters';
import { summarizeCircuit } from '../src/domain/summary/summary';
import { circuitFromLibrary } from '../src/domain/templates/library';
import type { Circuit, Exercise, WorkoutSession } from '../src/domain/types';

const TZ = 'Europe/Warsaw';
const at = (date: string, time: string, tz = TZ) => zonedToUtc(date, time, tz);
const NOW = at('2026-12-28', '05:00');
const exMap = new Map(EXERCISE_SEEDS.map((e) => [e.id, e as Exercise]));
const lib = await loadLibrary();
const circuits = new Map<string, Circuit>(lib.workouts.map((w) => circuitFromLibrary(lib, w, (id) => exMap.get(id))).map((c) => [c.id, c]));
const W = (id: string) => `tpl_la40-${id}`;

const base: CommitmentFields & { timeZone: string } = { kind: 'training', title: 'Football training', date: '2026-11-30', startTime: '19:00', endTime: '21:00', allDay: false, beforeMin: 0, afterMin: 0, timeZone: TZ };
const block = (p: Partial<Commitment> = {}, now = 1): Commitment => newCommitment({ ...base, ...p }, now);
const football = (p: Partial<Commitment> = {}) => block({ repeat: { byDay: [1, 3], interval: 1 }, ...p });

const PLAN: [string, string][] = [
  ['dumbbell-squat-and-hinge-intermediate', '2026-12-28T07:00'], ['hip-rotation-flow-beginner', '2026-12-30T08:10'], ['plank-lines-intermediate', '2026-12-30T18:00'],
  ['day-after-hip-reset-beginner', '2027-01-01T08:00'], ['30-minute-full-body-advanced', '2027-01-02T10:00'],
];
const empty = (commitments: Commitment[] = [], now = NOW): PlanContext => ({ schedule: [], commitments, sessions: [], circuits, exMap, timeZone: TZ, now, cal: calendarDefaults({ defaultReminders: [] }) });
const apply = (ctx: PlanContext, ops: PlanOp[]) => {
  const p = previewChanges(ctx, ops);
  expect(p.results.map((r) => r.problem)).toEqual(ops.map(() => undefined));
  const ids = new Set(p.rows.map((r) => r.id));
  return { ...ctx, schedule: [...ctx.schedule.filter((e) => !ids.has(e.id)), ...p.rows] };
};
const add = (id: string, localStart: string): PlanOp => ({ action: 'add', workoutId: W(id), localStart });
const reference = (commitments = [football()]) => apply(empty(commitments), PLAN.map(([id, s]) => add(id, s)));
const WEEK = ['2026-12-28', '2027-01-03'] as const;
const week = (ctx: PlanContext, [from, to]: readonly [string, string] = WEEK) => planStats(planItems(ctx, from, to), from, to, TZ);
const min = (s: { sec: number }) => s.sec / 60;

describe('the reference week', () => {
  const ctx = reference();
  const s = week(ctx);
  it('adds up', () => {
    expect([s.app.n, min(s.app), s.external.n, min(s.external), min(s), s.activeDays]).toEqual([5, 71, 2, 240, 311, 6]);
    expect([s.byLevel.beginner, s.byLevel.intermediate, s.byLevel.advanced, s.byLevel.none].map((x) => [x.n, min(x)])).toEqual([[2, 18], [2, 23], [1, 30], [0, 0]]);
    expect(s.days.map((d) => d.total / 60)).toEqual([15, 135, 153, 273, 281, 311, 311]);
    expect(Object.fromEntries(s.byType.map((x) => [x.type, x.sec / 60]))).toEqual({ fullBody: 30, strength: 15, mobility: 10, core: 8, recovery: 8 });
    expect(s.byType.reduce((n, x) => n + x.sec, 0)).toBe(s.app.sec);
    expect(LEVELS_SUM(s)).toBe(s.app.sec);
  });
  it('gives December ten practices and three workouts, nothing from January', () => {
    const d = week(ctx, ['2026-12-01', '2026-12-31']);
    expect([d.external.n, d.app.n, min(d)]).toEqual([10, 3, 1233]);
  });
  it('refuses Thursday 19:30, takes 21:00, and undoing brings 311 back', () => {
    const p = previewChanges(ctx, [add('20-minute-full-body-intermediate', '2026-12-31T19:30')], { from: WEEK[0], to: WEEK[1] });
    expect(p.ok).toBe(false);
    expect(p.results[0]).toMatchObject({ problem: 'conflict', with: { name: 'Football training', startTime: '19:00', endTime: '21:00' } });
    expect([p.before.sec, p.after.sec, p.rows.length]).toEqual([311 * 60, 311 * 60, 0]);
    const q = previewChanges(ctx, [add('20-minute-full-body-intermediate', '2026-12-31T21:00')], { from: WEEK[0], to: WEEK[1] });
    expect(q.ok).toBe(true);
    expect([q.before.sec / 60, q.after.sec / 60]).toEqual([311, 331]);
    // The evening ends at 22:00 without hours of your own, so 21:00 is offered.
    expect(alternatives(ctx, 1200, '2026-12-31', { prefer: '19:30', count: 5 }).some((x) => x.date === '2026-12-31' && x.time === '21:00')).toBe(true);
  });
  it('counts a workout in each of its tags and once in the total', () => {
    const banded = [...circuits.values()].find((c) => c.tags.includes('Bands') && c.tags.includes('Full body') && snapshotOf(c, exMap).seconds === 900)!;
    const t = week(apply(ctx, [{ action: 'add', workoutId: banded.id, localStart: '2027-01-03T10:00' }]));
    const tag = (x: typeof t, name: string) => x.byTag.find((y) => y.tag === name)?.sec ?? 0;
    expect([tag(t, 'Bands') - tag(s, 'Bands'), tag(t, 'Full body') - tag(s, 'Full body'), t.sec - s.sec]).toEqual([900, 900, 900]);
    expect(t.byType.reduce((n, x) => n + x.sec, 0)).toBe(t.app.sec);
  });
  it('leaves out skipped workouts and names those without a time', () => {
    const t = week({ ...ctx, schedule: ctx.schedule.map((e, i) => (i === 0 ? { ...e, status: 'skipped' as const } : e)) });
    expect(min(t)).toBe(296);
    const u = week(apply(ctx, [add('plank-lines-beginner', '2027-01-03')]));
    expect([min(u), min(u.unslotted), u.unslotted.n]).toEqual([319, 8, 1]);
  });
});
const LEVELS_SUM = (s: ReturnType<typeof planStats>) => Object.values(s.byLevel).reduce((n, x) => n + x.sec, 0);

describe('time around football', () => {
  it('ten minutes to get ready leave exactly 20 before 18:50', () => {
    const ctx = reference([football({ beforeMin: 10 })]);
    const items = planItems(ctx, '2026-12-29', '2026-12-29');
    const room = roomFrom(at('2026-12-29', '18:30'), items, TZ);
    expect([room.seconds, room.next?.name]).toEqual([1200, 'Football training']);
    expect(previewChanges(ctx, [add('20-minute-full-body-intermediate', '2026-12-29T18:30')]).ok).toBe(true);
    expect(previewChanges(ctx, [add('25-minute-full-body-intermediate', '2026-12-29T18:30')]).ok).toBe(false);
  });
  it('fifteen minutes after make 21:15 the first free minute', () => {
    const items = planItems(empty([football({ afterMin: 15 })]), '2026-12-29', '2026-12-29');
    expect(roomFrom(at('2026-12-29', '21:00'), items, TZ).conflict?.name).toBe('Football training');
    expect(roomFrom(at('2026-12-29', '21:15'), items, TZ).conflict).toBeUndefined();
    expect(freeGaps('2026-12-29', items, undefined, TZ).map((g) => [g.from, g.to])).toEqual([['06:00', '19:00'], ['21:15', '22:00']]);
  });
  it('one practice can move on its own', () => {
    const f = football();
    const [g] = editCommitment(f, '2026-12-29', { startTime: '18:30' }, 'this');
    const ctx = { ...reference([f]), commitments: [g] };
    expect(min(week(ctx))).toBe(341);
    expect(occurrences(g, '2026-12-31', '2027-01-05').map((o) => [o.date, o.startTime])).toEqual([['2026-12-31', '19:00'], ['2027-01-05', '19:00']]);
    expect(JSON.parse(JSON.stringify(g)).exceptions['2026-12-29'].startTime).toBe('18:30');
  });
  it('a Sunday game adds two hours, busy time none, and neither has a level', () => {
    const ctx = reference();
    const game = block({ kind: 'game', title: 'Sunday league match', date: '2027-01-03', startTime: '11:00', endTime: '13:00' });
    const s = week({ ...ctx, commitments: [...ctx.commitments, game] });
    expect([min(s), s.game.n]).toEqual([431, 1]);
    expect(s.byLevel).toEqual(week(ctx).byLevel);
    expect(min(week({ ...ctx, commitments: [...ctx.commitments, { ...game, kind: 'busy' as const }] }))).toBe(311);
  });
  it('your training hours limit what is offered', () => {
    const p = { windows: [{ days: [0, 1, 2, 3, 4], from: '17:00', to: '20:00' }, { days: [1], from: '19:30', to: '21:30' }, { date: '2026-12-30', from: '07:00', to: '08:00' }] };
    expect(windowsFor('2026-12-29', p)).toEqual([{ from: '17:00', to: '21:30' }]);
    expect(windowsFor('2026-12-30', p)).toMatchObject([{ from: '07:00', to: '08:00' }]);
    expect(windowsFor('2027-01-02', p)).toEqual([]);
    const ctx = empty([football()]);
    const free = findTimes(1800, '2026-12-28', (d) => planItems(ctx, d, d), p, TZ, NOW, { count: 4 });
    expect(free.map((x) => `${x.date} ${x.time}`)).toEqual(['2026-12-28 17:00', '2026-12-29 17:00', '2026-12-29 21:00', '2026-12-30 07:00']);
  });
  it('a workout dropped before or after noon gets a free time there', () => {
    const items = planItems(reference(), '2026-12-30', '2026-12-30');
    const gaps = freeGaps('2026-12-30', items, undefined, TZ);
    expect(bestStart('2026-12-30', 600, gaps, TZ, '18:00', 'pm')?.time).toBe('18:10');
    expect(bestStart('2026-12-30', 600, gaps, TZ, '18:00', 'am')?.time).toBe('11:25');
    expect(bestStart('2026-12-30', 600, gaps, TZ, '08:05', 'am')?.time).toBe('08:20');
  });
  it('plans the app lays out itself go around it', () => {
    const ctx = empty([football()]);
    const rows = previewChanges(empty(), [add('20-minute-full-body-intermediate', '2026-12-29T19:30'), add('plank-lines-beginner', '2026-12-30T19:30')]).rows;
    expect(makeRoom(ctx, rows).map((r) => r.startTime)).toEqual(['21:00', '19:30']);
    const full = empty([block({ kind: 'busy', title: 'Travel', date: '2026-12-29', allDay: true })]);
    expect(makeRoom(full, rows).map((r) => [r.startTime, r.allDay])).toEqual([[undefined, true], ['19:30', false]]);
  });
});

describe('repeating commitments', () => {
  it('old series are cheap to look at, and end where they should', () => {
    expect(ruleDates('2016-01-05', { byDay: [1], interval: 2 }, '2026-12-28', '2027-01-10')).toHaveLength(1);
    expect(ruleDates('2026-12-01', { byDay: [1, 3], interval: 1, count: 3 }, '2026-12-01', '2027-12-31')).toEqual(['2026-12-01', '2026-12-03', '2026-12-08']);
    expect(ruleDates('2026-12-01', { byDay: [1], interval: 1, until: '2026-12-15' }, '2026-12-10', '2027-12-31')).toEqual(['2026-12-15']);
    expect(ruleDates('2028-02-29', { byDay: [1], interval: 1 }, '2028-02-28', '2028-03-07')).toEqual(['2028-02-29', '2028-03-07']);
  });
  it('19:00 stays 19:00 when the clocks change', () => {
    const f = football({ date: '2026-03-01', repeat: { byDay: [6], interval: 1 } });
    const [a, b] = occurrences(f, '2026-03-22', '2026-03-29');
    expect([a.startTime, b.startTime, (b.start - a.start) / 3_600_000]).toEqual(['19:00', '19:00', 167]);
    expect((occurrences(f, '2026-10-25', '2026-10-25')[0].start - occurrences(f, '2026-10-18', '2026-10-18')[0].start) / 3_600_000).toBe(169);
    // The night with 23 and with 25 hours.
    const night = (date: string) => occurrences(block({ date, startTime: '01:00', endTime: '04:00' }), date, date)[0];
    expect([night('2027-03-28'), night('2026-10-25')].map((o) => (o.end - o.start) / 3_600_000)).toEqual([2, 4]);
  });
  it('splits a game over midnight, counted on the day it starts', () => {
    const ctx = empty([block({ kind: 'game', title: 'Late game', date: '2026-12-31', startTime: '23:00', endTime: '01:00' })]);
    const dec = week(ctx, ['2026-12-28', '2026-12-31']);
    const jan = week(ctx, ['2027-01-01', '2027-01-03']);
    expect([dec.n, min(dec), jan.n, min(jan), jan.carriedSec / 60, jan.activeDays]).toEqual([1, 60, 0, 60, 60, 0]);
    expect(roomFrom(at('2027-01-01', '00:30'), planItems(ctx, '2027-01-01', '2027-01-01'), TZ).conflict?.name).toBe('Late game');
  });
  it('this and following keeps the past and takes later exceptions along', () => {
    let [f] = editCommitment(football(), '2026-12-15', { title: 'Indoor' }, 'this');
    [f] = editCommitment(f, '2027-01-07', { startTime: '18:00' }, 'this');
    f = cancelDates(f, ['2027-01-12']);
    const [old, next] = editCommitment(f, '2027-01-05', { endTime: '20:30' }, 'following');
    expect(occurrences(old, '2026-12-28', '2027-02-01').map((o) => o.date)).toEqual(['2026-12-29', '2026-12-31']);
    expect(occurrences(old, '2026-12-15', '2026-12-15')[0].title).toBe('Indoor');
    expect(occurrences(next, '2026-12-28', '2027-01-14').map((o) => [o.date, o.startTime, o.endTime])).toEqual([['2027-01-05', '19:00', '20:30'], ['2027-01-07', '18:00', '20:30'], ['2027-01-14', '19:00', '20:30']]);
    expect(next.splitFrom).toBe(f.id);
  });
  it('keeps the number of times across a split', () => {
    const [old, next] = editCommitment(football({ date: '2026-12-01', repeat: { byDay: [1, 3], interval: 1, count: 6 } }), '2026-12-10', { title: 'New' }, 'following');
    expect([occurrences(old, '2026-12-01', '2027-03-01').length, occurrences(next, '2026-12-01', '2027-03-01').length]).toEqual([3, 3]);
  });
  it('removes one date, the rest, or all', () => {
    const f = football();
    const dates = (c: Commitment[]) => c.flatMap((x) => occurrences(x, ...WEEK)).map((o) => o.date);
    expect(dates(removeCommitment(f, '2026-12-29', 'this'))).toEqual(['2026-12-31']);
    expect(dates(removeCommitment(f, '2026-12-31', 'following'))).toEqual(['2026-12-29']);
    expect(dates(removeCommitment(f, '2026-12-31', 'all'))).toEqual([]);
  });
  it('a moved date keeps its key, also when it lands in another week', () => {
    const [f] = editCommitment(football(), '2026-12-31', { date: '2027-01-09' }, 'this');
    expect(occurrences(f, ...WEEK).map((o) => o.date)).toEqual(['2026-12-29']);
    expect(occurrences(f, '2027-01-09', '2027-01-09').map((o) => [o.key, o.changed])).toEqual([['2026-12-31', true]]);
    const [g] = editCommitment(f, '2026-12-31', { startTime: '10:00', endTime: '12:00' }, 'this');
    expect(occurrences(g, '2027-01-09', '2027-01-09')[0]).toMatchObject({ date: '2027-01-09', startTime: '10:00' });
  });
  it('days off cover whole local days', () => {
    const off = block({ kind: 'busy', title: 'Holiday', date: '2027-03-27', allDay: true, days: 3 });
    const [o] = occurrences(off, '2027-03-29', '2027-03-29');
    expect((o.end - o.start) / 3_600_000).toBe(71);
    expect(occurrences(off, '2027-03-30', '2027-03-30')).toEqual([]);
  });
  it('finds commitments on top of each other, now and far ahead', () => {
    const gym = football({ title: 'Gym class', startTime: '20:00', endTime: '22:00', repeat: { byDay: [3], interval: 2 } });
    const hit = clashes([gym], [football()], '2026-12-28');
    expect(hit[0].other.title).toBe('Football training');
    expect(clashes([block({ title: 'Trip', date: '2029-05-01', startTime: '18:00', endTime: '20:00' })], [football()], '2026-12-28')).toHaveLength(1);
    expect(clashes([block({ title: 'After', date: '2026-12-29', startTime: '21:00', endTime: '22:00' })], [football()], '2026-12-28')).toEqual([]);
  });
  it('says what is missing', () => {
    expect([block({ title: ' ' }), block({ endTime: '19:00' }), block({ startTime: undefined }), block({ repeat: { byDay: [], interval: 1 } }), football({ repeat: { byDay: [1], interval: 1, until: '2020-01-01' } }), football()].map(commitmentError))
      .toEqual(['title', 'sameTime', 'time', 'days', 'until', undefined]);
  });
});

describe('changing the plan', () => {
  it('copies a week once, around what is there', () => {
    const ctx = reference();
    const rows = copyWeek(ctx, '2026-12-28', '2027-01-04');
    expect(rows.map((r) => r.localStart)).toEqual(['2027-01-04T07:00', '2027-01-06T08:10', '2027-01-06T18:00', '2027-01-08T08:00', '2027-01-09T10:00']);
    const next = apply(ctx, rows.map((r) => r.op));
    const s = week(next, ['2027-01-04', '2027-01-10']);
    expect([s.app.n, s.external.n, min(s)]).toEqual([5, 2, 311]);
    expect(copyWeek(next, '2026-12-28', '2027-01-04').every((r) => r.already)).toBe(true);
    // A copy moved by hand is still that copy.
    const moved = apply(next, [{ action: 'move', id: next.schedule.at(-1)!.id, localStart: '2027-01-10T12:00' }]);
    expect(copyWeek(moved, '2026-12-28', '2027-01-04').every((r) => r.already)).toBe(true);
    const taken = { ...ctx, commitments: [...ctx.commitments, block({ kind: 'game', title: 'Cup game', date: '2027-01-09', startTime: '09:00', endTime: '11:00' })] };
    const p = previewChanges(taken, copyWeek(taken, '2026-12-28', '2027-01-04').map((r) => r.op));
    expect(p.results.map((r) => r.with?.name)).toEqual([undefined, undefined, undefined, undefined, 'Cup game']);
  });
  it('puts a saved week into several weeks', () => {
    const ctx = reference();
    const w = { id: 'w', name: 'Normal', items: weekItems(ctx, '2026-12-28'), createdAt: 1, updatedAt: 1 };
    const rows = applySavedWeek(ctx, w, '2027-01-04', 3);
    expect([rows.length, rows.at(-1)!.localStart]).toEqual([15, '2027-01-23T10:00']);
  });
  it('checks a batch against itself', () => {
    const p = previewChanges(empty(), [add('30-minute-full-body-beginner', '2026-12-28T10:00'), add('plank-lines-beginner', '2026-12-28T10:20'), add('plank-lines-advanced', '2026-12-28T10:30')]);
    expect(p.results.map((r) => r.problem)).toEqual([undefined, 'conflict', undefined]);
  });
  it('leaves locked and finished workouts alone, and does not trip over itself', () => {
    const ctx = reference();
    const [a, b] = ctx.schedule;
    const c = { ...ctx, schedule: ctx.schedule.map((e) => (e === a ? { ...e, locked: true } : e === b ? { ...e, status: 'completed' as const } : e)) };
    expect(previewChanges(c, [{ action: 'move', id: a.id, localStart: '2026-12-29T07:00' }, { action: 'move', id: b.id, localStart: '2026-12-29T07:00' }, { action: 'remove', id: 'x' }]).results.map((r) => r.problem)).toEqual(['locked', 'done', 'gone']);
    expect(previewChanges(ctx, [{ action: 'move', id: a.id, localStart: '2026-12-28T07:05' }]).ok).toBe(true);
  });
  it('checks the length again when a workout is replaced', () => {
    const ctx = apply(reference([football({ beforeMin: 10 })]), [add('20-minute-full-body-intermediate', '2026-12-29T18:30')]);
    const id = ctx.schedule.at(-1)!.id;
    expect(previewChanges(ctx, [{ action: 'replace', id, workoutId: W('25-minute-full-body-intermediate') }]).results[0].problem).toBe('conflict');
    expect(previewChanges(ctx, [{ action: 'replace', id, workoutId: W('plank-lines-beginner') }]).rows[0]).toMatchObject({ durationMin: 8, snap: { type: 'core' } });
  });
  it('a new game asks what to do with the workouts under it', () => {
    const ctx = reference();
    const game = block({ kind: 'game', title: 'Cup game', date: '2027-01-02', startTime: '09:30', endTime: '11:30' });
    const hit = displacedBy(ctx, [game]);
    expect(hit.map((i) => i.name)).toEqual(['30-minute Full Body (Advanced)']);
    const after = { ...ctx, commitments: [...ctx.commitments, game] };
    expect(displacedOps(after, hit, () => 'move')[0].to).toMatchObject({ date: '2027-01-02', time: '11:30' });
    expect(displacedOps(after, hit, () => 'anytime')[0].op).toMatchObject({ action: 'move', localStart: '2027-01-02' });
    expect(displacedOps(after, hit, () => 'skip')[0].op.action).toBe('skip');
    expect(previewChanges(after, displacedOps(after, hit, () => 'move').map((x) => x.op)).ok).toBe(true);
  });
  it('only counts what was due for sticking to the plan', () => {
    const ctx = reference();
    const session = { id: 's', circuitId: 'x', startedAt: at('2026-12-28', '07:00'), activeDurationMs: 18 * 60_000 } as WorkoutSession;
    const done = { ...ctx, sessions: [session], schedule: ctx.schedule.map((e, i) => (i === 0 ? { ...e, status: 'completed' as const, completedSessionId: 's' } : i === 1 ? { ...e, status: 'skipped' as const } : e)) };
    const items = planItems(done, ...WEEK);
    expect(adherence(items, ...WEEK, at('2026-12-30', '12:00'), '2026-12-30')).toEqual({ due: 2, done: 1, share: 0.5 });
    expect(adherence([], ...WEEK, NOW, '2026-12-28').share).toBeUndefined();
    expect(planStats(items, ...WEEK, TZ).done).toEqual({ n: 1, plannedSec: 900, actualSec: 1080, unknown: 0 });
  });
  it('the revision follows every change', () => {
    const ctx = reference();
    const r = planRevision(ctx.schedule, ctx.commitments);
    expect(planRevision([...ctx.schedule].reverse(), ctx.commitments)).toBe(r);
    expect(planRevision(ctx.schedule.map((e, i) => (i ? e : { ...e, updatedAt: e.updatedAt + 1 })), ctx.commitments)).not.toBe(r);
    expect(planRevision(ctx.schedule.slice(1), ctx.commitments)).not.toBe(r);
  });
});

describe('finding a workout', () => {
  const list = [...circuits.values()];
  const facts = { exMap, categories: [], folders: [], journeys: [], done: new Map() };
  const all: Candidate[] = list.map((c) => ({ c, snap: snapshotOf(c, exMap), facets: workoutFacets(c, summarizeCircuit(c, (id) => exMap.get(id)), facts) }));
  const x = { shortlist: new Set<string>(), now: NOW };
  const search = (q: string) => searchWorkouts(list, q, { exercise: (id) => exMap.get(id), labels: () => [], bestFirst: true }).map((h) => h.c.id);
  it('"20-minute Full Body", Intermediate, is one workout of 1,200 seconds', () => {
    const r = findWorkouts(all, { ...NO_PICK_FILTERS, levels: ['intermediate'] }, x, search('20-minute Full Body'));
    expect(r.list.map((w) => [w.c.id, w.snap.seconds])).toEqual([[W('20-minute-full-body-intermediate'), 1200]]);
  });
  it('fits a window to the second and uses it well', () => {
    const r = findWorkouts(all, NO_PICK_FILTERS, { ...x, seconds: 1200 });
    expect(r.list[0].snap.seconds).toBe(1200);
    expect(Math.max(...r.list.map((w) => w.snap.seconds))).toBe(1200);
    expect(r.list.some((w) => w.snap.seconds === 480)).toBe(true);
  });
  it('needs every piece of equipment, and says which filter is in the way', () => {
    const band = findWorkouts(all, { ...NO_PICK_FILTERS, have: ['band'] }, x).list;
    expect(band.length).toBeGreaterThan(0);
    expect(band.every((w) => w.snap.equipment.every((k) => k === 'band' || k === 'bodyweight'))).toBe(true);
    const f = { ...NO_PICK_FILTERS, have: [], uses: ['kettlebell'] };
    const none = findWorkouts(all, f, x);
    expect(none.list).toEqual([]);
    expect(none.without.map((w) => w.key).sort()).toEqual(['have', 'uses']);
    expect(findWorkouts(all, dropFilter(f, 'have'), x).list).toHaveLength(none.without.find((w) => w.key === 'have')!.n);
  });
  it('gives the ready-made workouts the expected kinds', () => {
    const type = (id: string) => trainingType(circuits.get(W(id))!, exMap);
    expect(['dumbbell-squat-and-hinge-intermediate', 'hip-rotation-flow-beginner', 'plank-lines-advanced', 'day-after-hip-reset-beginner', '30-minute-full-body-beginner'].map(type)).toEqual(['strength', 'mobility', 'core', 'recovery', 'fullBody']);
    expect(all.filter((w) => w.snap.type === 'other').map((w) => w.c.name)).toEqual([]);
    expect(trainingType({ ...circuits.get(W('plank-lines-advanced'))!, trainingType: 'balance' }, exMap)).toBe('balance');
  });
});

describe('the closed door for a planning coach', () => {
  const ctx = empty([football()]);
  const limits = { from: '2027-01-04', to: '2027-01-10', levels: ['beginner' as const, 'intermediate' as const] };
  const proposal = (operations: PlanOp[]): CoachProposal => ({ baseRevision: planRevision(ctx.schedule, ctx.commitments), zone: TZ, operations, reason: 'test' });
  const good = [add('hip-rotation-flow-beginner', '2027-01-06T08:00'), add('30-minute-full-body-intermediate', '2027-01-09T10:00')];
  const problems = (p: CoachProposal, c = ctx) => checkProposal(c, p, limits).problems.map((x) => x.problem);
  it('is off, and tells nothing without consent', () => {
    expect(COACH_PLANNING).toBe(false);
    expect(coachRequest(ctx, limits, false)).toBeUndefined();
    expect(JSON.stringify(coachRequest({ ...ctx, commitments: [football({ note: 'at the school' })] }, limits, true))).not.toMatch(/Football training|school/);
  });
  it('passes a good suggestion on without saving it', async () => {
    const mock: SuggestionProvider = { suggest: async () => proposal(good) };
    const r = checkProposal(ctx, await mock.suggest(coachRequest(ctx, limits, true)!, 'two short ones'), limits);
    expect([r.ok, r.preview!.after.app.n, ctx.schedule.length]).toEqual([true, 2, 0]);
  });
  it('refuses unknown workouts, football evenings, rest days, other actions and old plans', () => {
    expect(problems(proposal([add('invented', '2027-01-06T08:00')]))).toEqual(['plan']);
    expect(problems(proposal([add('hip-rotation-flow-beginner', '2027-01-05T19:30')]))).toEqual(['plan']);
    expect(problems(proposal([add('30-minute-full-body-advanced', '2027-01-06T08:00')]))).toEqual(['level']);
    expect(problems(proposal([{ action: 'remove', id: 'x' }]))).toContain('action');
    expect(problems(proposal(good), { ...ctx, cal: { ...ctx.cal, restDates: { '2027-01-09': true } } })).toEqual(['rest']);
    expect(problems({ ...proposal(good), baseRevision: 'old' })).toEqual(['stale']);
    expect(problems(proposal([]))).toEqual(['empty']);
  });
});

it('conflicts are half-open', () => {
  const items = planItems(empty([football()]), '2026-12-29', '2026-12-29');
  expect([conflictAt(at('2026-12-29', '18:40'), 1200, items), conflictAt(at('2026-12-29', '21:00'), 1200, items)]).toEqual([undefined, undefined]);
  expect(conflictAt(at('2026-12-29', '18:41'), 1200, items)?.name).toBe('Football training');
});
