import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { CLIPS } from '../src/animation/rig/clips';
import { EXERCISE_RIG } from '../src/animation/rig/exerciseClips';
import { createBackup, restoreBackup } from '../src/data/backup';
import { db } from '../src/data/db';
import { sessionsRepo } from '../src/data/repositories';
import { EXERCISE_SEEDS, SEED_VERSION } from '../src/data/seed/exercises';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { BUILTIN_EXERCISE_MEDIA } from '../src/data/seed/exerciseMedia';
import { classify } from '../src/domain/balance/taxonomy';
import { createBlock, createCircuit, createCircuitExercise } from '../src/domain/circuit/factory';
import { makePool } from '../src/domain/coach/rules';
import { averages, distanceIn, effortOf, formatKm, formatPace, formatTime, kmText, paceOf, parseKm, runResult, speedAndPace } from '../src/domain/running/pace';
import { allRuns, isFreeRun, measured, newRunRecords, runRecords, runSession, runTotal, withRun } from '../src/domain/running/runs';
import { begin, elapsed, finish, pause, resume } from '../src/domain/running/stopwatch';
import { EMPTY_FILTERS, searchExercises } from '../src/domain/search/search';
import { buildTimeline } from '../src/domain/timeline/buildTimeline';
import type { Exercise } from '../src/domain/types';
import { repeatUrl } from '../src/features/history/HistoryRow';
import { t } from '../src/i18n/en';

const SPEEDS: [string, number, string, string][] = [
  ['Easy Walk', 5, '12:00', 'Recovery'], ['Light Jog', 7.5, '8:00', 'Easy'], ['Steady Run', 10, '6:00', 'Moderate'],
  ['Tempo Run', 12.5, '4:48', 'Hard'], ['Fast Run', 15, '4:00', 'Very hard'], ['Speed Run', 17.5, '3:26', 'Near sprint'],
];
const seed = (name: string) => EXERCISE_SEEDS.find((e) => e.name === name)!;
const live = (e: ReturnType<typeof seed>): Exercise => ({ ...e, isFavorite: false, createdAt: 0, updatedAt: 0 });
const MIN = 60_000;
const run = (day: number, km: number | undefined, ms: number) => runSession({ startedAt: Date.UTC(2026, 11, day, 8), endedAt: Date.UTC(2026, 11, day, 9), ms, distanceM: km && km * 1000, now: 1 });

describe('the exercises', () => {
  it.each(SPEEDS)('%s: %s km/h, %s min/km, %s', (name, kmh, pace, effort) => {
    const e = seed(name);
    expect(e.speedKmh).toBe(kmh);
    expect(e.defaultMode).toBe('time');
    expect(speedAndPace(kmh)).toBe(`${kmh} km/h · ${pace} min/km`);
    expect(t.running.effort[effortOf(kmh)]).toBe(effort);
  });

  it('have everything the others have, and a movement of their own', () => {
    const seven = [...SPEEDS.map(([n]) => seed(n)), seed('Free Run')];
    for (const e of seven) {
      const slug = e.id.slice(3);
      expect(e.instructions.length).toBeGreaterThanOrEqual(3);
      expect(e.commonMistakes.length).toBe(2);
      expect(e.categoryKeys).toContain('running');
      expect(BUILTIN_EXERCISE_MEDIA[e.id]).toMatchObject({ video: expect.anything(), illustration: expect.anything() });
      expect(CLIPS[EXERCISE_RIG[slug].clip]).toBeDefined();
      expect(classify(e).main).toBe('cardio');
    }
    expect(new Set(seven.map((e) => JSON.stringify(CLIPS[EXERCISE_RIG[e.id.slice(3)].clip].frames))).size).toBe(7);
    const flies = (e: { id: string }) => CLIPS[EXERCISE_RIG[e.id.slice(3)].clip].frames.some((f) => (f.lift ?? 0) > 0);
    expect(seven.map(flies)).toEqual([false, true, true, true, true, true, true]);
    // Slow running is not HIIT; the old neighbours stay.
    expect(seven.filter((e) => e.categoryKeys.includes('hiit')).map((e) => e.name)).toEqual(['Fast Run', 'Speed Run']);
    for (const n of ['Treadmill Run', 'Jog in Place', 'Sprint Intervals']) expect(seed(n)).toBeDefined();
    expect(new Set(EXERCISE_SEEDS.map((e) => e.name.toLowerCase())).size).toBe(EXERCISE_SEEDS.length);
  });

  it('are found by name, speed and pace', () => {
    const all = EXERCISE_SEEDS.map(live);
    const find = (q: string) => searchExercises(all, q, EMPTY_FILTERS, new Set()).map((e) => e.name);
    for (const [name, kmh, pace] of SPEEDS) for (const q of [name, `${kmh} km/h`, pace]) expect(find(q).slice(0, 5), q).toContain(name);
    expect(find('free run')[0]).toBe('Free Run');
  });

  it('are not put into automatic workouts', () => {
    const pool = makePool(EXERCISE_SEEDS.map(live), new Set(['bodyweight']), { level: 'advanced', goal: 'endurance' } as never, 'x');
    expect([...pool.byPattern.values()].flat().filter((e) => e.categoryKeys.includes('running'))).toEqual([]);
  });

  it('can be added to a workout and run on its timer', () => {
    const c = createCircuit('Runs');
    c.blocks = [createBlock('main', { rounds: 1, exercises: [createCircuitExercise(live(seed('Steady Run'))), createCircuitExercise(live(seed('Free Run')))] })];
    expect(buildTimeline(c).phases.filter((p) => p.kind === 'work').map((p) => p.durationMs)).toEqual([10 * MIN, 20 * MIN]);
  });
});

describe('the numbers', () => {
  it('works out pace and distance from the speed', () => {
    expect(paceOf(17.5)).toBe(206);
    expect(formatKm(distanceIn(10, 600))).toBe('1.67 km');
    expect(formatKm(distanceIn(5, 1800))).toBe('2.5 km');
  });

  it('5 km in 27:30 is 10.9 km/h and 5:30 min/km', () => {
    const r = runResult(5000, 27.5 * MIN)!;
    expect(averages(r)).toBe('10.9 km/h · 5:30 min/km');
  });

  it('never divides by nothing', () => {
    for (const [m, ms] of [[undefined, MIN], [0, MIN], [5000, 0], [5000, undefined], [NaN, MIN], [-1, MIN]] as const) expect(runResult(m, ms)).toBeUndefined();
  });

  it.each([['5.2', 5200], ['5,2', 5200], [' 10 km ', 10_000], ['0,75', 750], ['.5', 500], ['7,', 7000], ['42.195', 42_195]])('reads %s as a distance', (text, m) => expect(parseKm(text)).toEqual({ distanceM: m }));
  it.each(['', '0', '0,0', '  '])('takes "%s" as no distance', (text) => expect(parseKm(text)).toEqual({}));
  it.each(['abc', '5.2.1', '1.234,5', '-3', '501', '5 miles'])('refuses "%s"', (text) => expect(parseKm(text)).toEqual({ error: true }));

  it('writes times and distances', () => {
    expect([0, 59, 600, 3600, 3725].map(formatTime)).toEqual(['0:00', '0:59', '10:00', '1:00:00', '1:02:05']);
    expect(formatPace(359)).toBe('5:59 min/km');
    expect([kmText(undefined), kmText(5200)]).toEqual(['', '5.2']);
  });
});

describe('the stopwatch', () => {
  it('leaves out pauses, and is right after a long time in the background', () => {
    let w = begin(1000);
    expect(elapsed(w, 61_000)).toBe(60_000);
    w = pause(w, 61_000);
    expect(elapsed(w, 999_000)).toBe(60_000);
    w = resume(w, 1_000_000);
    expect(elapsed(w, 1_000_000 + 3_600_000)).toBe(3_660_000);
    w = finish(w, 1_000_000 + 30_400);
    expect(w).toMatchObject({ bankedMs: 90_000, finishedAt: 1_030_400, since: undefined });
    // Not finished after all: goes on where it was.
    expect(elapsed(resume(w, 2_000_000), 2_005_000)).toBe(95_000);
  });
  it('does not run backwards when the clock of the phone is changed', () => expect(elapsed(begin(5000), 1000)).toBe(0));
});

describe('records', () => {
  it('longest run, and best pace only from 1 km', () => {
    const all = [run(1, 5, 27.5 * MIN), run(2, 0.4, 1.5 * MIN), run(3, 8, 48 * MIN), run(4, undefined, 30 * MIN)];
    const r = runRecords(all)!;
    expect([r.count, r.totalM, r.longest.distanceM, r.bestPace!.paceSec]).toEqual([3, 13_400, 8000, 330]);
    expect(runRecords([run(1, undefined, MIN)])).toBeUndefined();
    expect(runRecords([run(1, 0.5, 3 * MIN)])!.bestPace).toBeUndefined();
    expect(allRuns([{ ...all[0], deletedAt: 1 }])).toEqual([]);
  });
  it('a first run beats nothing; a longer or faster one does', () => {
    const first = run(1, 5, 27.5 * MIN);
    expect(newRunRecords([], first)).toEqual({ longest: false, pace: false });
    expect(newRunRecords([first, run(2, 6, 36 * MIN)], run(2, 6, 36 * MIN))).toEqual({ longest: true, pace: false });
    expect(newRunRecords([first], run(3, 3, 15 * MIN))).toEqual({ longest: false, pace: true });
  });
  it('adds up several runs in one workout', () => {
    const s = run(1, 5, 25 * MIN);
    s.sets.push({ ...s.sets[0], round: 2, distanceM: 3000, actualDurationMs: 15 * MIN }, { ...s.sets[0], round: 3, distanceM: undefined });
    expect(runTotal(s)).toMatchObject({ distanceM: 8000, ms: 40 * MIN, paceSec: 300 });
    expect(measured(s.sets, new Map([['ex_free-run', live(seed('Free Run'))]])).map((x) => x.i)).toEqual([0, 1, 2]);
  });
});

describe('saving a run', () => {
  beforeEach(async () => { await db.delete(); await db.open(); await ensureSeeded(db); });

  it('saves, edits and deletes it', async () => {
    const s = run(5, 5, 27.5 * MIN);
    await sessionsRepo.save(s);
    await sessionsRepo.save(s); // tapped twice
    expect(await db.sessions.count()).toBe(1);
    expect(isFreeRun(s)).toBe(true);
    expect(repeatUrl(s, undefined, undefined)).toBe('/run');
    expect((await db.exercises.get('ex_free-run'))!.lastUsedAt).toBe(s.endedAt);

    await sessionsRepo.update(s.id, withRun(s, 0, 5200, 28 * MIN));
    const changed = (await db.sessions.get(s.id))!;
    expect([changed.activeDurationMs, runTotal(changed)!.distanceM, runTotal(changed)!.ms]).toEqual([28 * MIN, 5200, 28 * MIN]);
    await sessionsRepo.update(s.id, withRun(changed, 0, undefined, 28 * MIN));
    expect(runTotal((await db.sessions.get(s.id))!)).toBeUndefined();

    await sessionsRepo.remove(s.id);
    expect(runRecords(await db.sessions.toArray())).toBeUndefined();
  });

  it('a run inside a workout leaves the length of the workout alone', () => {
    const s = { ...run(5, 5, 20 * MIN), circuitId: 'other', activeDurationMs: 45 * MIN };
    expect(withRun(s, 0, 4000, 18 * MIN).activeDurationMs).toBe(45 * MIN);
  });

  it('is in the backup file', async () => {
    await sessionsRepo.save(run(5, 5, 27.5 * MIN));
    const file = JSON.parse(JSON.stringify(await createBackup()));
    await db.sessions.clear();
    await restoreBackup(file);
    expect(runTotal((await db.sessions.toArray())[0])!.distanceM).toBe(5000);
  });

  it('an existing library gets the new ones and keeps your own changes', async () => {
    const old = SEED_VERSION - 1;
    await db.exercises.bulkDelete(['ex_free-run', 'ex_easy-walk']);
    await db.exercises.update('ex_treadmill-run', { isFavorite: true });
    await db.settings.update('settings', { seedVersion: old, sound: false });
    await ensureSeeded(db);
    expect((await db.exercises.get('ex_easy-walk'))!.speedKmh).toBe(5);
    expect((await db.exercises.get('ex_free-run'))!.logsDistance).toBe(true);
    expect((await db.exercises.get('ex_treadmill-run'))!.isFavorite).toBe(true);
    expect((await db.settings.get('settings'))!.sound).toBe(false);
    expect(await db.categories.where('key').equals('running').count()).toBe(1);
  });
});
