import 'fake-indexeddb/auto';
import { beforeAll, describe, expect, it } from 'vitest';
import { FitnessDB } from '../src/data/db';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { balanceScore, balanceStat, findings, mixOf, trainedRows, weeklyTimes, workoutMix } from '../src/domain/balance/analysis';
import { BALANCE_GOALS, goalsOf, goalTargets, sharesOf, shiftTarget, toPercent } from '../src/domain/balance/goals';
import { candidatesOf, draftFor, isDismissed, recommend, type Candidate, type RecommendInput } from '../src/domain/balance/recommend';
import { AREAS_OF, classify, DIMENSIONS, dimensionOf, type Dimension } from '../src/domain/balance/taxonomy';
import { isEasy, maxHardDays, mixTotal, planBalancedWeek, takenOn, trainingDates, weekNotes, type WeekInput } from '../src/domain/balance/week';
import { newEntry } from '../src/domain/calendar/schedule';
import { diffDays, plusDays, zonedToUtc } from '../src/domain/calendar/time';
import { defaultProfile, type CoachProfile } from '../src/domain/coach/types';
import { toLog } from '../src/domain/history/analytics';
import { EMPTY_FILTERS, matchesFilters } from '../src/domain/search/search';
import type { Circuit, Exercise, SetLog, WorkoutSession } from '../src/domain/types';

const TZ = 'Europe/Warsaw';
const TODAY = '2026-12-23';
const MONTH = { from: plusDays(TODAY, -29), to: TODAY };
const sum = (o: Record<Dimension, number>) => DIMENSIONS.reduce((n, d) => n + o[d], 0);

// ---------- a small library ----------
const ex = (id: string, categoryKeys: string[], over: Partial<Exercise> = {}) => [id, { id, name: id, categoryKeys, equipmentKeys: ['bodyweight'], primaryMuscles: [], secondaryMuscles: [], difficulty: 'beginner', defaultMode: 'time', ...over }] as unknown as [string, Exercise];
const EX = new Map([
  ex('Squat', ['quads', 'strength']), ex('Push-up', ['chest', 'strength']), ex('Plank', ['core', 'planks']), ex('Hip CARs', ['glutes', 'mobility']),
  ex('Ladder Run', ['ladder']), ex('Jog in Place', ['cardio']), ex('Hamstring Stretch', ['hamstrings', 'stretches']), ex('Single-leg Balance Hold', ['calves']),
]);
const plan = (ids: string[], format?: object) => ({ id: ids.join(), name: ids.join(), tags: [], blocks: [{ id: 'b', name: 'B', kind: 'main', rounds: 1, format, restBetweenExercisesSec: 0, restBetweenRoundsSec: 0, exercises: ids.map((e, i) => ({ id: `x${i}`, exerciseId: e, mode: 'time', durationSec: 60 })) }] }) as unknown as Circuit;
let n = 0;
const did = (ago: number, ids: string[], over: Partial<WorkoutSession> = {}, set: Partial<SetLog>[] = []): WorkoutSession => {
  const at = zonedToUtc(plusDays(TODAY, -ago), '12:00', TZ);
  return { id: `s${n++}`, circuitId: ids.join(), circuitSnapshot: plan(ids), startedAt: at, endedAt: at, activeDurationMs: 30 * 60_000, endedEarly: false, createdAt: at, updatedAt: at,
    sets: ids.map((exerciseId, i) => ({ circuitExerciseId: `x${i}`, exerciseId, blockIndex: 0, round: 1, status: 'completed', actualDurationMs: 60_000, ...set[i] })), ...over } as WorkoutSession;
};
const rowsOf = (list: WorkoutSession[]) => trainedRows(toLog(list, TZ), EX);
const targets = goalsOf({}).targets;

describe('classification', () => {
  const of = (name: string) => { const e = EXERCISE_SEEDS.find((x) => x.name === name); if (!e) throw new Error(name); return classify(e); };
  it('gives every exercise of the library one main area and a kind of training inside it', () => {
    for (const e of EXERCISE_SEEDS) {
      const c = classify(e);
      expect(c.primary.length, e.name).toBeGreaterThan(0);
      expect(c.primary.every((a) => dimensionOf(a) === c.main), e.name).toBe(true);
      expect(c.also.includes(c.main), e.name).toBe(false);
      expect(c.secondary.some((a) => c.primary.includes(a)), e.name).toBe(false);
    }
  });
  it('uses every area and every kind of training', () => {
    const used = new Set(EXERCISE_SEEDS.flatMap((e) => { const c = classify(e); return [...c.primary, ...c.secondary]; }));
    expect(DIMENSIONS.flatMap((d) => AREAS_OF[d].filter((a) => !used.has(a)))).toEqual([]);
  });
  it.each<[string, Dimension]>([
    ['Barbell Back Squat', 'strength'], ['Plank', 'strength'], ['Sprinter Sit-up', 'strength'], ['Hip CARs', 'mobility'], ['Cat-Cow', 'mobility'], ['Icky Shuffle', 'speed'], ['Box Jump', 'speed'],
    ['Build-up Run', 'speed'], ['Low Ball Scoop', 'speed'], ['Tree Pose', 'balance'], ['Hip Airplane', 'balance'], ['Pancake Stretch', 'flexibility'], ['Legs Up the Wall', 'flexibility'], ['Jumping Jack', 'cardio'], ['Burpee', 'cardio'],
  ])('%s is mainly %s', (name, d) => expect(of(name).main).toBe(d));
  it('keeps what an exercise trains besides apart from its main area', () => {
    expect(of('Bulgarian Split Squat')).toMatchObject({ main: 'strength', also: ['balance'] });
    expect(of('Barbell Back Squat').primary).toEqual(['lowerStrength', 'maxStrength']);
    expect(of('Single-leg Bounds').also).toEqual(expect.arrayContaining(['strength', 'balance']));
    expect(of('Reclined Bound Angle Pose').also).toEqual([]);
  });
  it('classifies an exercise you made yourself, even without any type', () => {
    expect(classify({ name: 'My hop', categoryKeys: ['plyometric'], equipmentKeys: [] }).main).toBe('speed');
    expect(classify({ name: 'Something', categoryKeys: [], equipmentKeys: [] })).toMatchObject({ main: 'strength', primary: ['functionalStrength'] });
  });
  it('filters the exercise library, and an older saved filter still works', () => {
    expect(matchesFilters(EX.get('Squat')!, { ...EMPTY_FILTERS, areas: ['mobility'] }, new Set())).toBe(false);
    expect(matchesFilters(EX.get('Hip CARs')!, { ...EMPTY_FILTERS, areas: ['mobility'] }, new Set())).toBe(true);
    expect(matchesFilters(EX.get('Squat')!, EMPTY_FILTERS, new Set())).toBe(true);
  });
});

describe('one workout', () => {
  it('splits its work over the areas, adding up to one', () => {
    const m = workoutMix(plan(['Squat', 'Hip CARs']), EX)!;
    expect(m.share.strength).toBeCloseTo(0.5);
    expect(m.share.mobility).toBeCloseTo(0.5);
    expect(sum(m.share)).toBeCloseTo(1);
  });
  it('shares a third of the time of an exercise that trains more than one area', () => {
    const m = mixOf([['Ladder Run', 60]], EX)!;
    expect(m.main).toBe('speed');
    expect(m.share.speed).toBeCloseTo(2 / 3);
    expect(sum(m.share)).toBeCloseTo(1);
  });
  it('counts every exercise of an AMRAP, not only the first', () => {
    const m = workoutMix(plan(['Squat', 'Jog in Place'], { type: 'amrap', capSec: 600 }), EX)!;
    expect(m.share.strength).toBeCloseTo(m.share.cardio);
  });
  it('is nothing when no exercise is known', () => expect(workoutMix(plan(['gone']), EX)).toBeUndefined());
});

describe('your training', () => {
  it('counts only completed workouts and sets that were done', () => {
    const rows = rowsOf([did(1, ['Squat', 'Hip CARs'], {}, [{}, { status: 'skipped' }]), did(2, ['Squat', 'Push-up', 'Plank'], { endedEarly: true }, [{}, { status: 'skipped' }, { status: 'skipped' }]), did(3, ['Squat'], { deletedAt: 1 })]);
    const s = balanceStat(rows, MONTH);
    expect(s.workouts).toBe(1);
    expect(s.by.strength).toMatchObject({ ms: 30 * 60_000, share: 1, workouts: 1, last: plusDays(TODAY, -1) });
    expect(s.by.mobility).toMatchObject({ ms: 0, workouts: 0, last: undefined });
  });
  it('gives the whole training time to the areas and stays inside the period', () => {
    const rows = rowsOf([did(1, ['Squat', 'Ladder Run']), did(5, ['Hamstring Stretch', 'Jog in Place']), did(40, ['Squat'])]);
    const s = balanceStat(rows, MONTH);
    expect(s.workouts).toBe(2);
    expect(DIMENSIONS.reduce((x, d) => x + s.by[d].ms, 0)).toBeCloseTo(60 * 60_000);
    expect(balanceStat(rows, { from: '2020-01-01', to: '2020-02-01' })).toMatchObject({ workouts: 0, ms: 0 });
  });
  it('has weeks from the first workout on, the running one last', () => {
    const w = weeklyTimes(rowsOf([did(9, ['Squat'])]), TODAY);
    expect(w.map((x) => [x.start, x.ms.strength / 60_000, x.running])).toEqual([['2026-12-14', 30, false], ['2026-12-21', 0, true]]);
    expect(weeklyTimes([], TODAY)).toEqual([]);
  });
});

describe('score and target', () => {
  it('every goal adds up to 100, and preferred areas get more', () => {
    for (const g of BALANCE_GOALS) for (const g2 of [undefined, ...BALANCE_GOALS]) expect(sum(goalTargets(g, g2, ['balance']))).toBeCloseTo(1);
    expect(goalTargets('strength', undefined, ['mobility']).mobility).toBeGreaterThan(goalTargets('strength', undefined, []).mobility);
    expect(goalTargets('strength', 'flexibility', []).flexibility).toBeCloseTo((10 * 2 + 35) / 300);
  });
  it('follows the coach goal until you choose one, and survives broken data', () => {
    expect(goalsOf({ coach: { ...defaultProfile(), goal: 'strength' } }).goal).toBe('strength');
    expect(goalsOf({ balance: { goal: 'goalkeeper' }, coach: { ...defaultProfile(), goal: 'strength' } }).goal).toBe('goalkeeper');
    expect(goalsOf({ balance: { goal: 'nope' as never, targets: sharesOf(() => 0) } })).toMatchObject({ goal: 'athleticism', custom: false });
  });
  it('shows whole percents that add up to 100, also after a change by hand', () => {
    expect(sum(toPercent(sharesOf(() => 1 / 6)))).toBe(100);
    const next = shiftTarget(toPercent(targets), 'balance', 40);
    expect(next.balance).toBe(40);
    expect(sum(next)).toBe(100);
    expect(shiftTarget(shiftTarget(next, 'cardio', 100), 'cardio', 40)).toMatchObject({ cardio: 40, strength: 12 });
  });
  it('is 100 for exactly the target, lower for one-sided training, and hidden for too few workouts', () => {
    const one = balanceStat(rowsOf([did(1, ['Squat']), did(3, ['Squat']), did(5, ['Squat'])]), MONTH);
    expect(balanceScore(one, targets)).toBe(30);
    expect(balanceScore(one, sharesOf((d) => (d === 'strength' ? 1 : 0)))).toBe(100);
    expect(balanceScore(balanceStat(rowsOf([did(1, ['Squat']), did(3, ['Squat'])]), MONTH), targets)).toBeUndefined();
  });
});

describe('what stands out', () => {
  const strength = (k: number, ids = ['Squat', 'Push-up', 'Plank']) => Array.from({ length: k }, (_, i) => did(i * 2 + 1, ids));
  const found = (list: WorkoutSession[], t = targets) => findings(balanceStat(rowsOf(list), MONTH), t);
  it('names little mobility next to a lot of strength', () => {
    expect(found(strength(6))).toEqual(expect.arrayContaining([expect.objectContaining({ kind: 'low', dimension: 'mobility', over: 'strength', workouts: 0 })]));
  });
  it('says nothing from one or two workouts, and only what so few can show from three', () => {
    expect(found(strength(2))).toEqual([]);
    expect(found(strength(3)).some((f) => f.kind === 'low' && f.target < 0.15)).toBe(false);
  });
  it('depends on your goals, not on minutes alone', () => {
    expect(found(strength(6), sharesOf((d) => (d === 'strength' ? 1 : 0)))).toEqual([]);
  });
  it('leaves an area alone that comes up often enough in short parts', () => {
    const mixed = Array.from({ length: 6 }, (_, i) => did(i * 2 + 1, ['Squat', 'Squat', 'Squat', 'Hip CARs']));
    expect(found(mixed).some((f) => f.dimension === 'mobility')).toBe(false);
  });
  it('sees missing upper body and core inside strength', () => {
    const parts = found(strength(6, ['Squat'])).flatMap((f) => (f.kind === 'part' ? [f.part] : []));
    expect(parts).toEqual(['upperStrength', 'coreStrength']);
    expect(found(strength(6)).some((f) => f.kind === 'part')).toBe(false);
  });
});

// ---------- with the real workouts ----------
let lib: Map<string, Exercise>;
let all: Candidate[];
beforeAll(async () => {
  const db = new FitnessDB('balance-test');
  await ensureSeeded(db);
  await ensurePresetCircuits(db);
  lib = new Map((await db.exercises.toArray()).map((e) => [e.id, e]));
  all = candidatesOf(await db.circuits.toArray(), lib);
});
const me = (over: Partial<CoachProfile> = {}): CoachProfile => ({ ...defaultProfile(), freeDays: [0, 1, 2, 3, 4, 5], sessionsPerWeek: 4, ...over });

describe('recommendations', () => {
  const ask = (list: WorkoutSession[], over: Partial<RecommendInput> = {}) => {
    const rows = rowsOf(list);
    const goals = over.goals ?? goalsOf({});
    const stat = balanceStat(rows, MONTH);
    const profile = over.profile ?? me();
    return recommend({ today: TODAY, candidates: all, rows, stat, findings: findings(stat, goals.targets, goals.areas), goals, profile, available: new Set(['bodyweight']), dismissed: {},
      day: { today: TODAY, timeZone: TZ, now: zonedToUtc(TODAY, '12:00', TZ), circuits: new Map(all.map((x) => [x.c.id, x.c])), journeys: new Map(), schedule: [], sessions: list, exMap: lib, profile }, ...over });
  };
  const strong = Array.from({ length: 6 }, (_, i) => did(i * 2 + 1, ['Squat', 'Push-up', 'Plank']));
  it('answers a gap with a workout that really trains it, fits the time and needs nothing you lack', () => {
    const { picks } = ask(strong);
    expect(picks.length).toBeGreaterThan(0);
    expect(picks.length).toBeLessThanOrEqual(3);
    expect(picks.some((p) => p.dimension === 'mobility')).toBe(true);
    for (const p of picks) {
      expect(p.x.mix.share[p.dimension]).toBeGreaterThanOrEqual(1 / 3);
      expect(p.x.summary.equipmentKeys).toEqual([]);
      expect(p.x.minutes).toBeLessThanOrEqual(46);
      expect(p.why.kind).toBe('finding');
    }
    expect(new Set(picks.map((p) => p.x.c.id)).size).toBe(picks.length);
  });
  it('follows the goal when there is no history, and changes with it', () => {
    expect(ask([], { goals: goalsOf({ balance: { goal: 'strength' } }) }).picks[0]).toMatchObject({ dimension: 'strength', why: { kind: 'goal' } });
    expect(ask([], { goals: goalsOf({ balance: { goal: 'flexibility' } }) }).picks[0].dimension).toBe('flexibility');
  });
  it('leaves out what you put aside until its date, and short time', () => {
    const first = ask(strong).picks[0].x.c.id;
    expect(ask(strong, { dismissed: { [first]: plusDays(TODAY, 14) } }).picks.some((p) => p.x.c.id === first)).toBe(false);
    expect(isDismissed({ a: TODAY }, 'a', TODAY)).toBe(false);
    for (const p of ask(strong, { profile: me({ sessionMinutes: 15 }) }).picks) expect(p.x.minutes).toBeLessThanOrEqual(16);
  });
  it('never suggests a workout made for half-time or the desk', () => {
    expect(ask([], { profile: me({ sessionMinutes: 10 }) }).picks.map((p) => p.x.c.name).filter((x) => /Half-Time|Desk|Game/.test(x))).toEqual([]);
  });
  it('makes a new workout for an area from the library, only with what you have', () => {
    for (const d of DIMENSIONS) {
      const c = draftFor('New', d, undefined, lib.values(), new Set(['bodyweight']), me())!;
      expect(c.blocks[0].exercises.length, d).toBe(6);
      expect(workoutMix(c, lib)!.main, d).toBe(d);
      expect(candidatesOf([c], lib)[0].summary.equipmentKeys).toEqual([]);
    }
    expect(draftFor('New', 'speed', undefined, [], new Set(), me())).toBeUndefined();
  });
});

describe('weekly plan', () => {
  const dates = Array.from({ length: 7 }, (_, i) => plusDays('2026-12-28', i));
  const input = (over: Partial<WeekInput> = {}): WeekInput => ({ dates, candidates: all, goals: goalsOf({}), profile: me(), available: new Set(['bodyweight']), taken: new Map(), rest: new Set(), hardBefore: false, extras: true, recent: new Set(), ...over });
  const byId = (id: string) => all.find((x) => x.c.id === id)!;
  const hard = (items: ReturnType<typeof planBalancedWeek>) => [...new Set(items.filter((i) => !isEasy(byId(i.workoutId).mix)).map((i) => i.date))].sort();
  it('fills the wanted number of days near the target, without repeats or two demanding days in a row, for every goal', () => {
    for (const goal of BALANCE_GOALS) for (const shuffle of [0, 1, 2]) {
      const goals = goalsOf({ balance: { goal } });
      const items = planBalancedWeek(input({ goals, shuffle }));
      expect(new Set(items.map((i) => i.date)).size, goal).toBe(4);
      expect(new Set(items.map((i) => i.workoutId)).size).toBe(items.length);
      const h = hard(items);
      expect(h.every((d, i) => !i || diffDays(h[i - 1], d) > 1)).toBe(true);
      expect(h.length).toBeLessThanOrEqual(maxHardDays(me()));
      for (const d of dates) expect(items.filter((i) => i.date === d).reduce((m, i) => m + byId(i.workoutId).minutes, 0)).toBeLessThanOrEqual(46);
      if (!shuffle) {
        const { share } = mixTotal(items.map((i) => byId(i.workoutId)));
        expect(DIMENSIONS.reduce((x, d) => x + Math.min(share[d], goals.targets[d]), 0), goal).toBeGreaterThan(0.75);
      }
    }
  });
  it('keeps off rest days, days you have no time, match days, and days with a workout', () => {
    const busy = { id: 'x', name: 'X', minutes: 30, mix: undefined, hard: true, done: false };
    const i = input({ rest: new Set([dates[0]]), taken: new Map([[dates[2], [busy]]]), profile: me({ commitments: [{ id: 'm', day: 5, kind: 'match', label: 'Game' }] }) });
    const items = planBalancedWeek(i);
    expect(items.map((x) => x.date).filter((d) => [dates[0], dates[2], dates[5], dates[6]].includes(d))).toEqual([]);
    // Next to a demanding day or a match, only easy work.
    for (const d of hard(items)) expect([dates[1], dates[3], dates[4]]).not.toContain(d);
  });
  it('plans fewer when the calendar already holds some, and nothing without free days', () => {
    const busy = (id: string) => [{ id, name: id, minutes: 30, hard: false, done: false }];
    expect(trainingDates(input({ taken: new Map([[dates[0], busy('a')], [dates[2], busy('b')], [dates[4], busy('c')]]) }))).toHaveLength(1);
    expect(planBalancedWeek(input({ profile: me({ freeDays: [] }) }))).toEqual([]);
    expect(planBalancedWeek(input({ candidates: [] }))).toEqual([]);
  });
  it('reads done and planned workouts from history and the calendar, not cancelled, moved or past ones', () => {
    const cals = new Map(all.map((x) => [x.c.id, x]));
    const id = all[0].c.id;
    const entry = (over: object) => ({ ...newEntry({ workoutId: id, date: TODAY, durationMin: 20, timeZone: TZ }), ...over });
    const log = toLog([did(0, ['Squat'], { rpe: 5 })], TZ);
    const on = takenOn(TODAY, TODAY, [entry({}), entry({ status: 'skipped' }), entry({ deletedAt: 1 }), entry({ status: 'completed' })], log, cals, EX);
    expect(on.map((x) => [x.done, x.hard])).toEqual([[true, false], [false, !isEasy(all[0].mix)]]);
    const past = plusDays(TODAY, -1);
    expect(takenOn(past, TODAY, [entry({ date: past })], [], cals, EX)).toEqual([]);
  });
  it('points out demanding days in a row and days that got too long after your own changes', () => {
    const item = (minutes: number, isHard: boolean) => ({ minutes, hard: isHard });
    const days = dates.map((date, i) => ({ date, items: i < 2 ? [item(30, true)] : i === 3 ? [item(60, false)] : [] }));
    expect(weekNotes(days, me(), false)).toEqual([{ kind: 'hardInRow', date: dates[1], after: dates[0] }, { kind: 'long', date: dates[3], minutes: 60, have: 45 }]);
    expect(weekNotes(days, me(), true)[0]).toMatchObject({ kind: 'hardInRow', date: dates[0] });
  });
});
