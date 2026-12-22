import { describe, expect, it } from 'vitest';
import { zonedToUtc } from '../src/domain/calendar/time';
import {
  buckets, categoryShares, compareMonth, comparePeriod, compareWeek, customRange, frequency, insights, journeyLines, muscleShares, periodRange, toLog, totalsOf, trainingRecords,
} from '../src/domain/history/analytics';
import { barTicks } from '../src/domain/history/barTicks';
import { consistency, weekStreaks } from '../src/domain/history/consistency';
import { createJourney } from '../src/domain/journey/journey';
import type { Circuit, Exercise, SetLog, WorkoutSession } from '../src/domain/types';

const TZ = 'Europe/Warsaw';
const TODAY = '2026-12-16'; // a Wednesday
const MIN = 60_000;
const EX = new Map([
  ['squat', { id: 'squat', name: 'Squat', primaryMuscles: ['quads', 'glutes'], secondaryMuscles: [], categoryKeys: ['quads'] }],
  ['plank', { id: 'plank', name: 'Plank', primaryMuscles: ['abs'], secondaryMuscles: [], categoryKeys: ['core'] }],
  ['run', { id: 'run', name: 'Run', primaryMuscles: [], secondaryMuscles: [], categoryKeys: [] }],
] as unknown as [string, Exercise][]);
const plan = (id: string, exercises: string[], format?: object) =>
  ({ id, name: id.toUpperCase(), tags: [], blocks: [{ kind: 'main', rounds: 1, format, exercises: exercises.map((e, i) => ({ id: `${id}${i}`, exerciseId: e })) }] }) as unknown as Circuit;
const sets = (c: Circuit, done = Infinity): SetLog[] => c.blocks[0].exercises.map((x, i) => ({ circuitExerciseId: x.id, exerciseId: x.exerciseId, blockIndex: 0, round: 1, status: i < done ? 'completed' : 'skipped' }));
const CORE = plan('core', ['plank', 'plank']);
const LEGS = plan('legs', ['squat', 'squat', 'plank']);
let n = 0;
const did = (date: string, c = CORE, min = 30, over: Partial<WorkoutSession> = {}, at = '18:00'): WorkoutSession => {
  const t = zonedToUtc(date, at, TZ);
  return { id: `s${n++}`, circuitId: c.id, circuitSnapshot: c, startedAt: t, endedAt: t + min * MIN, activeDurationMs: min * MIN, endedEarly: false, sets: sets(c), createdAt: t, updatedAt: t, ...over };
};
const stopped = (date: string, min = 5) => did(date, LEGS, min, { endedEarly: true, sets: sets(LEGS, 1) });
const log = (...s: WorkoutSession[]) => toLog(s, TZ);
const never = () => false;

describe('periods', () => {
  it('include today and the right number of days', () => {
    expect(periodRange('7d', TODAY)).toEqual({ from: '2026-12-10', to: TODAY });
    expect(periodRange('12m', TODAY)).toEqual({ from: '2025-12-17', to: TODAY });
  });
  it('refuse a custom period that makes no sense, and end today at the latest', () => {
    expect(customRange('2026-12-01', '2027-01-31', TODAY)).toEqual({ from: '2026-12-01', to: TODAY });
    expect(customRange('2026-12-10', '2026-12-01', TODAY)).toBeUndefined();
    expect(customRange('2026-12-20', '2026-12-31', TODAY)).toBeUndefined();
    expect(customRange('', TODAY, TODAY)).toBeUndefined();
    expect(customRange('2026-02-31', TODAY, TODAY)).toBeUndefined();
  });
});

describe('totals and time charts', () => {
  const l = log(did('2026-12-01', CORE, 20), did('2026-12-08', CORE, 40), stopped('2026-12-09'), did('2026-12-15', LEGS, 60));
  it('count completed workouts, all time, and average only completed ones', () => {
    expect(totalsOf(l)).toEqual({ workouts: 3, ms: 125 * MIN, averageMs: 40 * MIN });
    expect(totalsOf([])).toEqual({ workouts: 0, ms: 0, averageMs: undefined });
  });
  it('show whole weeks, also the one the period starts in, and empty ones between', () => {
    expect(buckets(l, periodRange('7d', TODAY), 'week', TODAY)).toEqual([
      { start: '2026-12-07', workouts: 1, ms: 45 * MIN, running: false }, { start: '2026-12-14', workouts: 1, ms: 60 * MIN, running: true },
    ]);
    const gap = buckets(log(did('2026-11-30'), did('2026-12-15')), periodRange('90d', TODAY), 'week', TODAY);
    expect(gap.map((b) => b.workouts)).toEqual([1, 0, 1]); // starts with the first workout, not 90 days ago
  });
  it('group months in the time zone of the calendar', () => {
    const late = log(did('2026-11-30', CORE, 30, {}, '23:30'), did('2026-12-01', CORE, 30, {}, '00:15'));
    expect(buckets(late, periodRange('30d', TODAY), 'month', TODAY).map((b) => [b.start, b.workouts, b.running])).toEqual([['2026-11-01', 1, false], ['2026-12-01', 1, true]]);
  });
  it('are empty for a period before the first workout', () => {
    expect(buckets(l, { from: '2026-10-01', to: '2026-10-31' }, 'week', TODAY)).toEqual([]);
  });
  it('average per week from the first workout, and only after a week', () => {
    expect(frequency(l, periodRange('90d', TODAY))).toEqual({ byWeekday: [0, 3, 0, 0, 0, 0, 0], perWeek: 1.3 }); // 3 in 16 days
    expect(frequency(log(did('2026-12-15')), periodRange('30d', TODAY)).perWeek).toBeUndefined();
  });
});

describe('what was trained', () => {
  it('categories come from completed workouts', () => {
    expect(categoryShares(log(did('2026-12-01'), did('2026-12-02'), did('2026-12-03', LEGS), stopped('2026-12-04')), EX).map((s) => s.count)).toEqual([2, 1]);
  });
  it('muscles count completed sets once per area, and every exercise of an AMRAP', () => {
    const by = (l: ReturnType<typeof log>) => { const m = muscleShares(l, EX); return { sets: m.sets, ...Object.fromEntries(m.areas.map((a) => [a.key, a.count])) }; };
    expect(by(log(did('2026-12-01', LEGS), stopped('2026-12-02')))).toMatchObject({ sets: 4, legs: 3, hips: 3, core: 1, back: 0 });
    const amrap = plan('amrap', ['plank', 'squat', 'run'], { type: 'amrap', capSec: 600 });
    expect(by(log(did('2026-12-01', amrap, 10, { sets: sets(amrap).slice(0, 1) })))).toMatchObject({ sets: 2, core: 1, legs: 1, hips: 1 });
  });
});

describe('records', () => {
  it('keep the first workout to reach a value and ignore stopped ones', () => {
    const first = did('2026-12-01', LEGS, 45);
    const r = trainingRecords(log(first, did('2026-12-02', LEGS, 45), did('2026-12-10'), stopped('2026-12-11', 300)), { today: TODAY, isRest: never });
    expect(r.longest).toEqual({ session: first, ms: 45 * MIN });
    expect(r.mostExercises).toEqual({ session: first, count: 3 });
    expect(r.bestWeek).toEqual({ start: '2026-11-30', workouts: 2 });
    expect(r.streak).toEqual({ weeks: 2, end: '2026-12-07', current: true });
    expect(trainingRecords([], { today: TODAY, isRest: never })).toEqual({});
  });
  it('streaks: a missed week ends one, a week of rest days does not, and the running week never does', () => {
    const dates = ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-30', '2026-12-08'];
    expect(weekStreaks(dates, { today: TODAY, isRest: never })).toEqual({ current: 2, longest: 3, longestEnd: '2026-11-16' });
    expect(weekStreaks(dates, { today: TODAY, isRest: (d) => d >= '2026-11-23' && d <= '2026-11-29' })).toEqual({ current: 5, longest: 5, longestEnd: '2026-12-07' });
    expect(weekStreaks(['2026-11-02'], { today: TODAY, isRest: never }).current).toBe(0);
    expect(consistency(dates.map((d) => did(d)), { today: TODAY, timeZone: TZ }).streak).toBe(2);
  });
});

describe('comparisons', () => {
  it('put the same days side by side', () => {
    const l = log(did('2026-10-31'), did('2026-11-10'), did('2026-11-25'), did('2026-12-09'), did('2026-12-11'), did('2026-12-14'), did('2026-12-16'));
    expect(compareWeek(l, TODAY)).toMatchObject({ before: { from: '2026-12-07', to: '2026-12-09' }, current: { workouts: 2 }, previous: { workouts: 1 } }); // not the Friday
    expect(compareMonth(l, TODAY)).toMatchObject({ before: { from: '2026-11-01', to: '2026-11-16' }, current: { workouts: 4 }, previous: { workouts: 1 } });
    expect(comparePeriod(l, periodRange('7d', TODAY)).before).toEqual({ from: '2026-12-03', to: '2026-12-09' });
  });
  it('stop at the end of a shorter month', () => {
    expect(compareMonth([], '2026-03-31').before).toEqual({ from: '2026-02-01', to: '2026-02-28' });
  });
  it('do not compare with a time before you started', () => {
    const l = log(did('2026-12-08'), did('2026-12-15'));
    expect(compareWeek(l, TODAY).previous).toBeUndefined();
    expect(compareMonth(l, TODAY).previous).toBeUndefined();
  });
});

describe('insights', () => {
  const name = (s: WorkoutSession) => s.circuitSnapshot.name;
  const range = periodRange('90d', TODAY);
  it('say nothing about fewer than five workouts', () => {
    expect(insights(log(did('2026-12-01'), did('2026-12-02'), did('2026-12-03'), did('2026-12-04')), range, EX, name)).toEqual([]);
  });
  it('find the regular day, the usual workout and the areas trained least', () => {
    const mondays = ['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14'];
    const found = insights(log(...mondays.map((d) => did(d, LEGS)), did('2026-11-26'), ...['2026-12-03', '2026-12-10'].map((d) => did(d, plan('long', Array(12).fill('plank'))))), range, EX, name);
    expect(found.find((i) => i.kind === 'weekday')).toEqual({ kind: 'weekday', days: [0], count: 5, of: 5 });
    expect(found.find((i) => i.kind === 'workout')).toEqual({ kind: 'workout', names: ['LEGS'], count: 5 });
    expect(found.find((i) => i.kind === 'category')).toMatchObject({ count: 5, of: 8 });
    expect(found.find((i) => i.kind === 'low')).toMatchObject({ of: 41, areas: [{ sets: 0 }, { sets: 0 }, { sets: 0 }] });
  });
  it('name no favourite when everything is even', () => {
    const l = log(...['a', 'b', 'c', 'd', 'e'].map((k, i) => did(`2026-12-0${i + 1}`, plan(k, ['plank']))));
    expect(insights(l, range, EX, name).some((i) => i.kind === 'workout')).toBe(false);
  });
});

describe('journeys and axis', () => {
  it('list trained journeys with what was done in the period, and when the plan was finished', () => {
    const j = createJourney({ id: 'j', startDate: '2026-12-01', endDate: '2026-12-14', workoutIds: ['core'], perWeek: { core: 1 }, status: 'completed' });
    const idle = createJourney({ id: 'idle', status: 'paused' });
    const all = [did('2026-12-02', CORE, 30, { journeyId: 'j' }), did('2026-12-12', CORE, 30, { journeyId: 'j' })];
    const now = zonedToUtc(TODAY, '12:00', TZ);
    const lines = journeyLines([idle, j], all, toLog(all, TZ).filter((r) => r.date >= '2026-12-10'), new Set(['core']), now);
    expect(lines.map((l) => [l.journey.id, l.inPeriod, l.progress.pct, l.finishedAt])).toEqual([['j', 1, 1, all[1].endedAt]]);
  });
  it('axis values are whole steps that cover the highest bar', () => {
    expect(barTicks(1, [1, 2, 5])).toEqual([0, 1, 2]);
    expect(barTicks(7, [1, 2, 5])).toEqual([0, 2, 4, 6, 8]);
    expect(barTicks(0, [1, 2, 5])).toEqual([0, 1, 2]);
  });
});
