import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { createBackup, restoreBackup } from '../src/data/backup';
import { db } from '../src/data/db';
import { questsRepo } from '../src/data/questsRepo';
import { sessionsRepo } from '../src/data/repositories';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { zonedToUtc } from '../src/domain/calendar/time';
import { createCircuit } from '../src/domain/circuit/factory';
import * as clock from '../src/domain/clock/playerClock';
import { sessionSets } from '../src/domain/history/outcome';
import { exerciseHistories } from '../src/domain/history/records';
import { createJourney, journeyProgress } from '../src/domain/journey/journey';
import { contributions, countedIds, sessionAmount, unknownReps, workOf, type History } from '../src/domain/quests/count';
import { FAMILIES, FAMILY, familyIds } from '../src/domain/quests/families';
import { closest, gains, impossible, pace, questProgress } from '../src/domain/quests/progress';
import { READY_MADE } from '../src/domain/quests/readyMade';
import type { Activity, Measure, Quest, QuestDef } from '../src/domain/quests/types';
import { buildTimeline } from '../src/domain/timeline/buildTimeline';
import type { Block, Circuit, CircuitExercise, Exercise, SetLog, WorkoutSession } from '../src/domain/types';

const TZ = 'Europe/Warsaw';
const exMap = new Map(EXERCISE_SEEDS.map((e) => [e.id, e as Exercise]));
const at = (date: string, time = '18:00') => zonedToUtc(date, time, TZ);
const h = (sessions: WorkoutSession[], patch: Partial<History> = {}): History => ({ sessions, activities: [], exMap, timeZone: TZ, today: '2026-12-20', isRest: () => false, ...patch });

const item = (exerciseId: string, patch: Partial<CircuitExercise> = {}): CircuitExercise => ({ id: `c_${exerciseId}`, exerciseId, mode: 'reps', reps: 10, splitSides: false, ...patch });
const plan = (exercises: CircuitExercise[], block: Partial<Block> = {}): Circuit => { const c = createCircuit('W'); return { ...c, id: 'w', blocks: [{ ...c.blocks[0], rounds: 1, exercises, ...block }] }; };
/** A workout done as planned, saved the way the player saves it. */
const run = (circuit: Circuit, start: number, patch: Partial<WorkoutSession> = {}, edit: (x: SetLog, i: number) => SetLog = (x) => x): WorkoutSession => {
  const timeline = buildTimeline(circuit);
  const state = clock.startPlayer(start);
  timeline.phases.forEach((p) => { if (p.kind === 'work') state.results[p.index] = { status: 'completed', actualMs: p.durationMs ?? 30_000, reps: p.targetReps, weightKg: p.weightKg }; });
  const sets = sessionSets(timeline, state).map(edit);
  return { id: `s${start}`, circuitId: circuit.id, circuitSnapshot: circuit, startedAt: start, endedAt: start + 1_800_000, activeDurationMs: 1_800_000, endedEarly: sets.some((x) => x.status !== 'completed'), sets, createdAt: start, updatedAt: start, ...patch };
};
const PUSH: Measure = { kind: 'reps', families: ['pushups'] };
const quest = (patch: Partial<Quest> = {}): Quest => ({ id: 'q', defId: 'd', startDate: '2026-12-01', createdAt: 0, updatedAt: 0, ...patch });
const def = (measure: Measure, levels: number[], patch: Partial<QuestDef> = {}): QuestDef => ({ id: 'd', kind: 'quest', name: 'D', icon: '💪', color: 'category', goal: 'custom', measure, levels, createdAt: 0, updatedAt: 0, ...patch });
const pushWorkout = plan([item('ex_push-up', { reps: 12 }), item('ex_bodyweight-squat', { reps: 20 })], { rounds: 3 });

describe('exercise families', () => {
  it('lists only exercises that exist, each once', () => {
    for (const f of FAMILIES) {
      const all = [...FAMILY[f].core, ...FAMILY[f].combo, ...FAMILY[f].not];
      expect(all.filter((id) => !exMap.has(id)), f).toEqual([]);
      expect(new Set(all).size, f).toBe(all.length);
    }
    expect((['pushups', 'squats', 'planks'] as const).map((f) => familyIds(f).length)).toEqual([40, 62, 38]);
  });
  it('is not a name match', () => {
    const ids = countedIds(PUSH)!;
    expect(['ex_archer-push-up', 'ex_push-up-burpee'].every((x) => ids.has(x))).toBe(true);
    expect(['ex_scapular-push-up', 'ex_burpee', 'ex_pike-push-up-hold'].some((x) => ids.has(x))).toBe(false);
  });
  it('can be widened and narrowed', () => {
    const ids = countedIds({ ...PUSH, add: ['ex_burpee'], remove: ['ex_push-up'] })!;
    expect([ids.has('ex_burpee'), ids.has('ex_push-up')]).toEqual([true, false]);
  });
});

describe('what a workout adds', () => {
  const s = run(pushWorkout, at('2026-12-05'));
  it('a single workout with push-ups adds the right number', () => {
    expect(sessionAmount(s, PUSH, exMap)).toBe(36);
    expect(questProgress(quest(), def(PUSH, [100]), h([s])).value).toBe(36);
  });
  it('the same workout inside a journey updates both, once each', () => {
    const j = createJourney({ id: 'j', workoutIds: ['w'], startDate: '2026-12-01' }, at('2026-12-01'));
    const inJourney = { ...s, journeyId: 'j' };
    expect(questProgress(quest(), def(PUSH, [100]), h([inJourney])).value).toBe(36);
    expect(journeyProgress(j, [inJourney], at('2026-12-20'), new Set(['w'])).done).toBe(1);
  });
  it('one workout updates two challenges', () => {
    const list = gains([{ q: quest(), def: def(PUSH, [100]) }, { q: quest({ id: 'q2' }), def: def({ kind: 'reps', families: ['squats'] }, [50]) }, { q: quest({ id: 'q3' }), def: def({ kind: 'time', families: ['planks'] }, [60]) }], h([]), s);
    expect(list.map((g) => [g.q.id, g.added, g.reached.length])).toEqual([['q', 36, 0], ['q2', 60, 1]]);
  });
  it('skipped sets add nothing, completed sets of an unfinished workout do', () => {
    const half = run(pushWorkout, at('2026-12-05'), {}, (x, i) => (i > 0 ? { ...x, status: 'skipped' } : x));
    expect(half.endedEarly).toBe(true);
    expect(sessionAmount(half, PUSH, exMap)).toBe(12);
    expect(sessionAmount(half, { kind: 'workouts' }, exMap)).toBe(0);
  });
  it('left and right count on their own', () => {
    expect(sessionAmount(run(plan([item('ex_archer-push-up', { reps: 8, splitSides: true })]), 1e12), PUSH, exMap)).toBe(16);
  });
  it('never makes up reps for sets on a timer', () => {
    const timed = run(plan([item('ex_push-up', { mode: 'time', reps: undefined, durationSec: 40 })], { rounds: 3 }), at('2026-12-05'));
    expect(sessionAmount(timed, PUSH, exMap)).toBe(0);
    expect(unknownReps(timed, countedIds(PUSH)!)).toEqual(['ex_push-up']);
    expect(gains([{ q: quest(), def: def(PUSH, [100]) }], h([]), timed)).toMatchObject([{ added: 0, missing: true }]);
    const typed = { ...timed, counts: { 'ex_push-up': 45 } };
    expect(sessionAmount(typed, PUSH, exMap)).toBe(45);
    expect(unknownReps(typed, countedIds(PUSH)!)).toEqual([]);
    // The typed number leaves the records about time.
    expect(exerciseHistories([typed]).get('ex_push-up')!.kind).toBe('time');
  });
  it('counts plank time on a timer only', () => {
    const TIME: Measure = { kind: 'time', families: ['planks'] };
    const plank = item('ex_plank', { mode: 'time', reps: undefined, durationSec: 45 });
    expect(sessionAmount(run(plan([plank], { rounds: 2 }), 1e12), TIME, exMap)).toBe(90);
    expect(sessionAmount(run(plan([item('ex_plank')]), 1e12), TIME, exMap)).toBe(0);
    expect(sessionAmount(run(plan([plank], { format: { type: 'emom', minuteSec: 60, minutes: 5 } }), 1e12), TIME, exMap)).toBe(0);
  });
  it('an EMOM counts its reps', () => {
    expect(sessionAmount(run(plan([item('ex_push-up')], { format: { type: 'emom', minuteSec: 60, minutes: 5 } }), 1e12), PUSH, exMap)).toBe(50);
  });
  it('an AMRAP counts its rounds, and nothing without them', () => {
    const c = plan([item('ex_push-up'), item('ex_bodyweight-squat', { reps: 15 }), item('ex_plank', { mode: 'time', reps: undefined, durationSec: 30 })], { format: { type: 'amrap', capSec: 600 } });
    const old = run(c, 1e12);
    expect(old.sets).toHaveLength(1);
    expect(sessionAmount(old, PUSH, exMap)).toBe(0);
    const w = workOf({ ...old, sets: [{ ...old.sets[0], rounds: 4 }] });
    expect([w.get('ex_push-up')!.reps, w.get('ex_bodyweight-squat')!.reps, w.get('ex_plank')!.sec]).toEqual([40, 60, 120]);
  });
  it('keeps the rounds tapped in the player', () => {
    const t = buildTimeline(plan([item('ex_push-up')], { format: { type: 'amrap', capSec: 600 } }));
    const p = t.phases.find((x) => x.kind === 'work')!;
    const state = { ...clock.startPlayer(0), results: { [p.index]: { status: 'completed' as const, actualMs: 600_000, amrapRounds: 5 } } };
    expect(sessionSets(t, state)[0].rounds).toBe(5);
  });
  it('counts weight only where it was logged', () => {
    const c = plan([item('ex_goblet-squat', { weightKg: 20 }), item('ex_bodyweight-squat')]);
    expect(sessionAmount(run(c, 1e12), { kind: 'weight' }, exMap)).toBe(200);
    expect(sessionAmount(run(c, 1e12), { kind: 'sets' }, exMap)).toBe(2);
  });
  it('mobility minutes are the mobility and flexibility part of a workout', () => {
    const M: Measure = { kind: 'minutes', areas: ['mobility', 'flexibility'] };
    expect(sessionAmount(run(plan([item('ex_push-up')]), 1e12), M, exMap)).toBe(0);
    expect(sessionAmount(run(plan([item('ex_push-up')]), 1e12), { kind: 'minutes' }, exMap)).toBe(30);
    const stretch = [...exMap.values()].find((e) => e.categoryKeys.includes('mobility') && sessionAmount(run(plan([item(e.id)]), 1e12), M, exMap) === 30);
    expect(stretch).toBeDefined();
  });
});

describe('progress', () => {
  const a = run(pushWorkout, at('2026-12-05'));
  const b = run(pushWorkout, at('2026-12-06'));
  const d = def(PUSH, [30, 70, 500]);
  it('is worked out from history, so asking again never changes it', () => {
    const first = questProgress(quest(), d, h([a, b]));
    expect(questProgress(quest(), d, h([b, a]))).toEqual(first);
    expect(first).toMatchObject({ value: 72, level: 2, target: 500, left: 428, status: 'active' });
    expect(first.levels.map((l) => l.on)).toEqual(['2026-12-05', '2026-12-06', undefined]);
  });
  it('follows deleted and corrected workouts, and takes a level back', () => {
    expect(questProgress(quest(), d, h([a, { ...b, deletedAt: 1 }]))).toMatchObject({ value: 36, level: 1 });
    expect(questProgress(quest(), d, h([a, { ...b, sets: b.sets.map((x) => ({ ...x, reps: 5 })) }])).value).toBe(51);
  });
  it('uses the day in your time zone, around midnight and on the last day', () => {
    const q = quest({ startDate: '2026-12-05', endDate: '2026-12-06' });
    const on = (date: string, time: string) => questProgress(q, d, h([run(pushWorkout, at(date, time))])).value;
    expect([on('2026-12-04', '23:59'), on('2026-12-05', '00:00'), on('2026-12-06', '23:59'), on('2026-12-07', '00:00')]).toEqual([0, 36, 36, 0]);
    expect(questProgress(q, d, h([], { today: '2026-12-06' }))).toMatchObject({ status: 'active', daysLeft: 1 });
    expect(questProgress(q, d, h([], { today: '2026-12-07' })).status).toBe('expired');
    expect(questProgress(q, def(PUSH, [30]), h([a])).status).toBe('done');
  });
  it('includes earlier workouts only when asked', () => {
    const late = quest({ startDate: '2026-12-06' });
    expect(questProgress(late, d, h([a, b])).value).toBe(36);
    expect(questProgress({ ...late, countFrom: '2026-12-01' }, d, h([a, b])).value).toBe(72);
  });
  it('counts nothing while paused', () => {
    const paused = quest({ pauses: [{ from: at('2026-12-05', '20:00') }] });
    expect(questProgress(paused, d, h([a, b]))).toMatchObject({ value: 36, status: 'paused' });
    expect(questProgress(quest({ pauses: [{ from: at('2026-12-05', '12:00'), to: at('2026-12-06', '08:00') }] }), d, h([a, b]))).toMatchObject({ value: 36, status: 'active' });
  });
  it('counts training days once and weeks in a row at their best', () => {
    const c = run(pushWorkout, at('2026-12-06', '08:00'));
    expect(questProgress(quest(), def({ kind: 'days' }, [5]), h([a, b, c])).value).toBe(2);
    const weekly = ['2026-11-02', '2026-11-09', '2026-11-18', '2026-12-02'].map((x) => run(pushWorkout, at(x)));
    const S = def({ kind: 'streak' }, [2, 3, 4]);
    const q = quest({ startDate: '2026-11-01' });
    expect(questProgress(q, S, h(weekly))).toMatchObject({ value: 3, current: 0, level: 2 });
    expect(questProgress(q, S, h(weekly, { isRest: (x) => x >= '2026-11-23' && x <= '2026-11-29' }))).toMatchObject({ value: 4, status: 'done' });
    expect(questProgress({ ...q, pauses: [{ from: at('2026-11-22'), to: at('2026-11-30') }] }, S, h(weekly)).value).toBe(4);
  });
  it('counts activity added by hand, for the right kind only', () => {
    const act = (patch: Partial<Activity>): Activity => ({ id: 'a', date: '2026-12-10', createdAt: at('2026-12-10'), updatedAt: 0, ...patch });
    const value = (m: Measure, x: Activity) => questProgress(quest(), def(m, [100]), h([], { activities: [x] })).value;
    const push = act({ exerciseId: 'ex_push-up', reps: 25 });
    expect([value(PUSH, push), value({ kind: 'workouts' }, push), value({ kind: 'reps', families: ['squats'] }, push)]).toEqual([25, 0, 0]);
    const yoga = act({ minutes: 40, area: 'mobility' });
    expect([value({ kind: 'minutes', areas: ['mobility'] }, yoga), value({ kind: 'minutes', areas: ['strength'] }, yoga), value({ kind: 'workouts' }, yoga), value({ kind: 'days' }, yoga)]).toEqual([40, 0, 1, 1]);
    expect(value(PUSH, { ...push, deletedAt: 1 })).toBe(0);
  });
  it('warns when a target asks far more than lately', () => {
    const lately = Array.from({ length: 28 }, (_, i) => run(pushWorkout, at('2026-11-22') + i * 86_400_000));
    expect(pace({ left: 1000, daysLeft: 20 }, PUSH, h(lately))).toMatchObject({ need: 50, recent: 36, heavy: false });
    expect(pace({ left: 1000, daysLeft: 10 }, PUSH, h(lately))!.heavy).toBe(true);
    expect(pace({ left: 1000, daysLeft: undefined }, PUSH, h(lately))).toBeUndefined();
  });
  it('spots targets that can not be reached', () => {
    expect([impossible({ kind: 'days' }, 31, 30), impossible({ kind: 'days' }, 30, 30), impossible({ kind: 'streak' }, 8, 30), impossible({ kind: 'streak' }, 5, 30), impossible(PUSH, 1e6, 1)]).toEqual(['days', undefined, 'weeks', undefined, undefined]);
  });
  it('offers the one closest to its target or its end', () => {
    const j = (id: string, target: number, endDate?: string) => { const q = quest({ id, endDate }); const x = def(PUSH, [target]); return { q, def: x, p: questProgress(q, x, h([a, b])) }; };
    expect(closest([j('far', 5000), j('near', 80)])!.q.id).toBe('near');
    expect(closest([j('near', 80), j('ending', 5000, '2026-12-20')])!.q.id).toBe('ending');
    expect(closest([j('done', 10)])).toBeUndefined();
  });
  it('the ready-made set rises level by level and gives each something to count', () => {
    for (const x of READY_MADE) { expect(x.levels).toEqual([...x.levels].sort((m, n) => m - n)); expect(x.kind === 'challenge').toBe(x.levels.length === 1 && x.days === 30); }
    expect(contributions(READY_MADE[0].measure, h([a, b]))).toHaveLength(2);
  });
});

describe('saving', () => {
  beforeEach(async () => { await db.delete(); await db.open(); });
  it('leaving, deleting and restarting never touch history', async () => {
    const s = run(pushWorkout, at('2026-12-05'));
    await sessionsRepo.save(s);
    const id = await questsRepo.join('qd_pushups30', { startDate: '2026-12-01', endDate: '2026-12-30' });
    await questsRepo.pause(id, at('2026-12-10'));
    await questsRepo.pause(id, at('2026-12-11'));
    await questsRepo.resume(id, at('2026-12-13'));
    expect(await db.quests.get(id)).toMatchObject({ endDate: '2027-01-02', pauses: [{ from: at('2026-12-10'), to: at('2026-12-13') }] });
    await questsRepo.restart(id, '2026-12-20');
    expect(await db.quests.get(id)).toMatchObject({ startDate: '2026-12-20', endDate: '2027-01-18' });
    expect((await db.quests.get(id))!.pauses).toBeUndefined();
    await questsRepo.leave(id);
    expect((await db.sessions.toArray()).map((x) => [x.id, x.deletedAt])).toEqual([[s.id, undefined]]);
  });
  it('changing a ready-made one makes your own copy and keeps your progress', async () => {
    const id = await questsRepo.join('qd_pushups30', { startDate: '2026-12-01' });
    await questsRepo.save({ ...READY_MADE[0], name: 'Mine', levels: [600] }, (await db.quests.get(id))!);
    const q = (await db.quests.get(id))!;
    expect(await db.questDefs.get(q.defId)).toMatchObject({ name: 'Mine', levels: [600], basedOn: 'qd_pushups30' });
    await questsRepo.remove(q.defId);
    expect((await db.quests.get(id))!.deletedAt).toBeDefined();
    await questsRepo.restore(q.defId);
    expect((await db.quests.get(id))!.deletedAt).toBeUndefined();
  });
  it('goes into a backup and comes back; an older backup has none', async () => {
    await questsRepo.save(def(PUSH, [10]), quest());
    await questsRepo.saveActivity({ date: '2026-12-10', exerciseId: 'ex_push-up', reps: 5 });
    const file = JSON.parse(JSON.stringify(await createBackup()));
    await db.delete(); await db.open();
    await restoreBackup(file);
    expect(await Promise.all([db.questDefs.count(), db.quests.count(), db.activities.count()])).toEqual([1, 1, 1]);
    const { questDefs: _a, quests: _b, activities: _c, ...old } = file;
    await restoreBackup(old);
    expect(await db.quests.count()).toBe(0);
  });
});
