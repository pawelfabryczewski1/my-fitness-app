import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { FitnessDB } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { defaultProfile } from '../src/domain/coach/types';
import { buildWorkout } from '../src/domain/coach/compose';
import { emptyRequest } from '../src/domain/coach/request';
import { zonedToUtc } from '../src/domain/calendar/time';
import { toLog } from '../src/domain/history/analytics';
import { heatLevels, muscleStats, trainedLeast, workoutMuscles, type MuscleStat } from '../src/domain/muscles/analysis';
import { findGroups, isMobility, MUSCLE_MAP, muscleGroups, roleOf } from '../src/domain/muscles/taxonomy';
import { MUSCLES, type Category, type Circuit, type Exercise, type SetLog, type WorkoutSession } from '../src/domain/types';
import { BACK_SHAPES, FRONT_SHAPES } from '../src/features/muscles/bodyShapes';

const TZ = 'Europe/Warsaw';
const TODAY = '2026-12-16';
const ex = (id: string, primaryMuscles: string[], secondaryMuscles: string[] = [], categoryKeys = ['strength']) => [id, { id, name: id, primaryMuscles, secondaryMuscles, categoryKeys, equipmentKeys: [] }] as unknown as [string, Exercise];
const EX = new Map([ex('bench', ['chest'], ['triceps', 'frontDelts']), ex('dip', ['triceps'], ['chest']), ex('lunge', ['quads', 'glutes']), ex('stretch', ['hamstrings'], [], ['stretches'])]);
type X = { id: string; side?: SetLog['side'] };
const plan = (ids: string[], rounds = 1, format?: object) =>
  ({ id: 'c', name: 'C', tags: [], blocks: [{ id: 'b', name: 'B', kind: 'main', rounds, format, exercises: ids.map((e, i) => ({ id: `x${i}`, exerciseId: e, mode: 'time', durationSec: 30 })) }] }) as unknown as Circuit;
let n = 0;
const did = (date: string, sets: (X | string)[], over: Partial<WorkoutSession> = {}, c = plan(['bench'])): WorkoutSession => {
  const at = zonedToUtc(date, '18:00', TZ);
  return { id: `s${n++}`, circuitId: 'c', circuitSnapshot: c, startedAt: at, endedAt: at + 1, activeDurationMs: 1, endedEarly: false, createdAt: at, updatedAt: at,
    sets: sets.map((s, i) => ({ circuitExerciseId: `x${i}`, exerciseId: typeof s === 'string' ? s : s.id, side: typeof s === 'string' ? undefined : s.side, blockIndex: 0, round: 1, status: 'completed' })), ...over };
};
const stats = (s: WorkoutSession[], o: Partial<Parameters<typeof muscleStats>[3]> = {}) => muscleStats(toLog(s, TZ), EX, MUSCLE_MAP, { today: TODAY, ...o });

describe('muscle groups', () => {
  it('hold every muscle key exactly once', () => {
    expect(MUSCLE_MAP.flatMap((g) => g.muscles).sort()).toEqual([...MUSCLES].sort());
  });
  it('are all drawn in the views they name, on both sides', () => {
    const drawn = { front: FRONT_SHAPES, back: BACK_SHAPES };
    for (const g of MUSCLE_MAP) for (const view of ['front', 'back'] as const) {
      const sides = new Set(drawn[view].filter((s) => s.muscle === g.key).map((s) => s.side));
      // The transverse abdominis has its own cut-out (BodyFigure).
      if (g.key === 'transverse') { expect(sides.size).toBe(0); continue; }
      expect([g.key, view, sides.size]).toEqual([g.key, view, g.views.includes(view) ? 2 : 0]);
    }
  });
  it('put left and right as on the person: seen from the front, their right is on your left', () => {
    const x = (d: string) => Number(/M\s*(-?[\d.]+)/.exec(d)![1]);
    for (const s of FRONT_SHAPES) if (s.muscle && s.side) expect([s.muscle, x(s.d) < 362]).toEqual([s.muscle, s.side === 'right']);
    for (const s of BACK_SHAPES) if (s.muscle && s.side) expect([s.muscle, x(s.d) < 1085]).toEqual([s.muscle, s.side === 'left']);
  });
  it('take in muscles added in Settings', () => {
    const own = { id: 'q', group: 'muscle', key: 'neck', label: 'Neck', isCustom: true } as unknown as Category;
    expect(muscleGroups([own]).at(-1)).toMatchObject({ name: 'Neck', region: 'other', views: [] });
  });
  it('are found by everyday and anatomical names', () => {
    const find = (q: string) => findGroups(MUSCLE_MAP, q).map((g) => g.key);
    expect(find('six pack')).toEqual(['abs']);
    expect(find('inner thigh')).toEqual(['adductors']);
    expect(find('lats')).toEqual(['lats']);
    expect(find('xyz')).toEqual([]);
  });
});

describe('the exercise library', () => {
  it('has a main muscle for every exercise, known muscles only, and no muscle in both roles', () => {
    const known = new Set<string>(MUSCLES);
    for (const e of EXERCISE_SEEDS) {
      expect([e.name, e.primaryMuscles.length > 0]).toEqual([e.name, true]);
      expect([e.name, [...e.primaryMuscles, ...e.secondaryMuscles].filter((m) => !known.has(m))]).toEqual([e.name, []]);
      expect([e.name, e.primaryMuscles.filter((m) => e.secondaryMuscles.includes(m))]).toEqual([e.name, []]);
    }
  });
  it('has main exercises for every group', () => {
    for (const g of MUSCLE_MAP) expect([g.key, EXERCISE_SEEDS.some((e) => roleOf(e, g) === 'primary')]).toEqual([g.key, true]);
  });
});

describe('muscles you corrected', () => {
  it('stay when the library updates, and other exercises still get the new ones', async () => {
    const db = new FitnessDB('test-muscles');
    await ensureSeeded(db);
    const [a, b] = EXERCISE_SEEDS;
    await db.exercises.update(a.id, { primaryMuscles: ['calves'], secondaryMuscles: ['abs'], musclesEdited: true });
    await db.exercises.update(b.id, { primaryMuscles: ['calves'] });
    await db.settings.update('settings', { seedVersion: 0 });
    await ensureSeeded(db);
    expect(await db.exercises.get(a.id)).toMatchObject({ primaryMuscles: ['calves'], secondaryMuscles: ['abs'], musclesEdited: true });
    expect((await db.exercises.get(b.id))!.primaryMuscles).toEqual(b.primaryMuscles);
    db.close();
  });
});

describe('what a workout trains', () => {
  it('comes from its exercises: full weight for main muscles, half for helpers', () => {
    const rows = workoutMuscles(plan(['bench', 'dip'], 3), EX, MUSCLE_MAP);
    const of = (k: string) => rows.find((r) => r.group.key === k)!;
    expect(of('chest')).toMatchObject({ primary: 1, secondary: 1, primarySets: 3, secondarySets: 3, targeted: true });
    expect(of('shoulders')).toMatchObject({ primary: 0, secondary: 1, targeted: false });
    // chest 4.5, triceps 4.5, shoulders 1.5
    expect(of('chest').share).toBeCloseTo(4.5 / 10.5);
    expect(rows.reduce((a, r) => a + r.share, 0)).toBeCloseTo(1);
    expect(of('quads')).toBeUndefined();
  });
});

describe('training statistics', () => {
  it('count completed workouts in the period, and the last date ever', () => {
    const s = stats([did('2026-12-10', ['bench', 'bench']), did('2026-12-14', ['dip']), did('2026-10-01', ['lunge'])], { range: { from: '2026-12-01', to: TODAY } });
    expect(s.get('chest')).toMatchObject({ workouts: 2, allWorkouts: 2, last: '2026-12-14', primarySets: 2, secondarySets: 1 });
    expect(s.get('quads')).toMatchObject({ workouts: 0, allWorkouts: 1, last: '2026-10-01', primarySets: 0 });
    expect(s.get('chest')!.sessions.map((x) => x.date)).toEqual(['2026-12-14', '2026-12-10']);
    expect(s.get('chest')!.perWeek).toBeCloseTo(2 / (16 / 7));
  });
  it('leave out workouts stopped early, skipped sets and planned work', () => {
    const early = did('2026-12-14', ['bench', 'bench', 'bench', 'bench'], { endedEarly: true });
    early.sets.slice(1).forEach((x) => { x.status = 'skipped'; });
    expect(stats([early]).get('chest')!.workouts).toBe(0);
    const some = did('2026-12-14', ['bench', 'lunge', 'lunge']);
    some.sets[0].status = 'skipped';
    expect(stats([some]).get('chest')!.workouts).toBe(0);
    expect(stats([some]).get('quads')!.workouts).toBe(1);
  });
  it('count left and right separately, a pair as one set', () => {
    const s = [did('2026-12-14', [{ id: 'lunge', side: 'left' }, { id: 'lunge', side: 'right' }, { id: 'lunge', side: 'left' }])];
    expect(stats(s).get('quads')).toMatchObject({ primarySets: 1.5, left: 2, right: 1 });
    expect(stats(s, { side: 'left' }).get('quads')!.primarySets).toBe(2);
    expect(stats(s, { side: 'right' }).get('quads')!.primarySets).toBe(1);
  });
  it('count stretches only when asked', () => {
    const s = [did('2026-12-14', ['stretch'])];
    expect(isMobility(EX.get('stretch')!)).toBe(true);
    expect(stats(s).get('hamstrings')!.workouts).toBe(0);
    expect(stats(s, { mobility: true }).get('hamstrings')!.workouts).toBe(1);
  });
  it('count every exercise of an AMRAP, which is logged as one long set', () => {
    const c = plan(['bench', 'lunge'], 1, { type: 'amrap', minutes: 10 });
    const s = stats([did('2026-12-14', ['bench'], {}, c)]);
    expect([s.get('chest')!.primarySets, s.get('quads')!.primarySets]).toEqual([1, 1]);
  });
});

describe('heat map and least trained', () => {
  const m = (perWeek: number, primarySets = 0) => ({ perWeek, primarySets, secondarySets: 0, workouts: 1 }) as MuscleStat;
  it('has fixed steps for frequency and thirds of the most trained muscle for sets', () => {
    const s = new Map([['a', m(0)], ['b', m(0.5, 10)], ['c', m(1, 20)], ['d', m(2, 30)]]);
    expect([...heatLevels(s, 'frequency').values()]).toEqual([0, 1, 2, 3]);
    expect([...heatLevels(s, 'primary').values()]).toEqual([0, 1, 2, 3]);
    expect([...heatLevels(s, 'secondary').values()]).toEqual([0, 0, 0, 0]);
  });
  it('says nothing about gaps before there are three workouts', () => {
    const s = stats([did('2026-12-14', ['bench'])]);
    expect(trainedLeast(s, MUSCLE_MAP, 1)).toEqual([]);
    const least = trainedLeast(s, MUSCLE_MAP, 3).map((g) => g.key);
    expect(least).toContain('quads');
    expect(least).not.toContain('chest');
  });
});

describe('a workout built from picked muscles', () => {
  const library = EXERCISE_SEEDS as unknown as Exercise[];
  const build = (keys: string[], theme: 'strength' | 'mobility' = 'strength') => {
    const chosen = MUSCLE_MAP.filter((g) => keys.includes(g.key));
    return { chosen, built: buildWorkout({ ...INPUT, library, request: emptyRequest({ theme, minutes: 30, muscles: { keys: chosen.flatMap((g) => g.muscles), names: chosen.map((g) => g.name) } }) }) };
  };
  const INPUT = { available: new Set(['bodyweight', ...EXERCISE_SEEDS.flatMap((e) => e.equipmentKeys)]), profile: { ...defaultProfile(), monthsTraining: 12, screen: { answeredAt: 0, flags: [] } }, seed: 'x' } as unknown as Parameters<typeof buildWorkout>[0];
  it.each(MUSCLE_MAP.map((g) => [g.key]))('trains %s in the main part, or says why not', (key) => {
    const { chosen, built } = build([key]);
    const session = built.plan.sessions[0];
    if (!session) return expect(built.plan.summary).toMatch(/can't build/);
    const byId = new Map(library.map((e) => [e.id, e]));
    const main = session.blocks.filter((b) => !/warm|cool/i.test(b.name)).flatMap((b) => b.exercises.map((x) => byId.get(x.library_id!)!));
    const hits = main.filter((e) => roleOf(e, chosen[0]) === 'primary').length;
    if (!built.why.some((w) => /too few matching/.test(w.text))) expect([key, hits]).toEqual([key, main.length]);
    else expect([key, hits > 0]).toEqual([key, true]);
  });
});
