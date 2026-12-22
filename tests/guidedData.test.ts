import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { circuitsRepo, journeysRepo, sessionsRepo } from '../src/data/repositories';
import { definitions, definitionsRepo, guidedRepo, loadJourney, refsOf, workoutsOf } from '../src/data/guidedRepo';
import { newMediaAsset } from '../src/domain/exercise/custom';
import { scheduleRepo } from '../src/data/scheduleRepo';
import { createBackup, restoreBackup } from '../src/data/backup';
import { evaluate, type GuidedJourney } from '../src/domain/journey/engine/engine';
import { journeyResults } from '../src/domain/journey/engine/results';
import type { WorkoutSession } from '../src/domain/types';

const LEGS = 'def_stronger-legs';
let clock = Date.now();
const finish = async (journeyId: string, circuitId: string) => {
  const at = (clock += 1000);
  const c = (await db.circuits.get(circuitId))!;
  const s: WorkoutSession = { id: `s${at}`, circuitId, journeyId, circuitSnapshot: c, startedAt: at, endedAt: at, activeDurationMs: 1, endedEarly: false, sets: [], createdAt: at, updatedAt: at };
  await sessionsRepo.save(s);
  await sessionsRepo.save(s);
  return s;
};
const state = async (id: string) => evaluate((await loadJourney(id)) as GuidedJourney, await db.sessions.toArray());

describe('guided journeys on the phone', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
    await ensureSeeded(db);
    await ensurePresetCircuits(db);
  });

  it('enrols once, adds only missing workouts and copies nothing of the definition', async () => {
    const before = await db.circuits.count();
    const [a, b] = await Promise.all([guidedRepo.enroll(LEGS), guidedRepo.enroll(LEGS)]);
    expect(a).toBe(b);
    expect(await db.circuits.count()).toBe(before + 10);
    const row = (await db.journeys.get(a!))!;
    expect(row).toMatchObject({ defId: LEGS, name: '', objective: '', workoutIds: [] });
    expect(JSON.stringify(row)).not.toContain('Foundation');
    expect(await loadJourney(a!)).toMatchObject({ name: 'Road to Stronger Legs', goal: 'strength' });
    expect(await db.journeyDefs.count()).toBe(0);
  });
  it('saving a workout moves on, survives a double save and pausing', async () => {
    const id = (await guidedRepo.enroll(LEGS))!;
    for (let i = 0; i < 5; i++) await finish(id, (await state(id)).workout!.workoutId);
    expect((await state(id)).current?.def.id).toBe('legs-strength');
    expect((await db.journeys.get(id))!.opened).toEqual(['legs-foundation', 'legs-strength']);
    await journeysRepo.setStatus(id, 'paused');
    expect((await state(id)).next).toBeUndefined();
    await journeysRepo.setStatus(id, 'active');
    expect((await state(id)).workouts.done).toBe(5);
    const stored = (await db.journeys.get(id))!;
    expect(stored).toMatchObject({ name: '', workoutIds: [] });
    expect('run' in stored).toBe(false);
  });
  it('restores a deleted workout instead of blocking the way', async () => {
    const id = (await guidedRepo.enroll(LEGS))!;
    const first = (await state(id)).workout!.workoutId;
    await circuitsRepo.remove(first);
    expect((await state(id)).next?.kind).toBe('missing');
    await guidedRepo.restoreWorkouts(id);
    expect((await state(id)).workout?.workoutId).toBe(first);
  });
  it('keeps all test results and reports what a new one reached', async () => {
    const id = (await guidedRepo.enroll('def_100-push-ups'))!;
    expect(await guidedRepo.recordAssessment(id, 'push-ups', 8, undefined, ++clock)).toEqual([]);
    expect((await guidedRepo.recordAssessment(id, 'push-ups', 22, undefined, ++clock)).map((e) => e.kind)).toEqual(['milestone', 'milestone', 'challenge', 'unlocked']);
    expect(await guidedRepo.recordAssessment(id, 'push-ups', 22, undefined, ++clock)).toEqual([]);
    expect(await guidedRepo.recordAssessment(id, 'nope', 5)).toEqual([]);
    expect(await db.assessments.count()).toBe(3);
  });
  it('an adaptive path is yours to accept', async () => {
    const id = (await guidedRepo.enroll('def_athletic-performance'))!;
    for (const [k, v] of [['push-ups', 30], ['deep-squat', 10], ['broad-jump', 180]] as const) await guidedRepo.recordAssessment(id, k, v, undefined, ++clock);
    expect((await db.journeys.get(id))!.path).toBeUndefined();
    const [best] = (await state(id)).suggestions;
    await guidedRepo.choosePath(id, best.ids, ++clock);
    expect((await state(id)).current?.def.name).toBe('Mobility Foundation');
    await guidedRepo.recordAssessment(id, 'deep-squat', 100, undefined, ++clock);
    expect((await state(id)).suggestions.length).toBeGreaterThan(0);
    await guidedRepo.keepPath(id, ++clock);
    expect((await state(id)).suggestions).toEqual([]);
    expect((await db.journeys.get(id))!.path!.ids).toEqual(best.ids);
  });
  it('the calendar gets the workouts that are left, and finishing one counts', async () => {
    const id = (await guidedRepo.enroll(LEGS))!;
    await finish(id, (await state(id)).workout!.workoutId);
    const rows = await scheduleRepo.planJourney(id, { startDate: '2026-12-28', daysPerWeek: 3, weekdays: [0, 2, 4], weeks: 4 });
    expect(rows).toHaveLength(9);
    expect(rows[0].workoutId).toBe((await state(id)).workout!.workoutId);
    await scheduleRepo.move(rows[0].id, '2026-12-29');
    expect((await state(id)).workouts.done).toBe(1);
  });
  it('one changed definition reaches everyone on it, and the original can come back', async () => {
    const id = (await guidedRepo.enroll(LEGS))!;
    const d = (await definitions()).find((x) => x.id === LEGS)!;
    await definitionsRepo.save({ ...d, name: 'Leg school' });
    expect((await loadJourney(id))!.name).toBe('Leg school');
    expect((await definitions()).filter((x) => x.id === LEGS)).toHaveLength(1);
    await definitionsRepo.remove(LEGS);
    expect((await loadJourney(id))!.name).toBe('Road to Stronger Legs');
  });
  it('a journey made here is a draft first and cannot be deleted while someone is on it', async () => {
    const copy = (await definitionsRepo.duplicate(LEGS, (n) => `${n} 2`))!;
    expect((await definitions()).find((x) => x.id === copy)).toMatchObject({ publication: 'draft', name: 'Road to Stronger Legs 2' });
    await guidedRepo.enroll(copy);
    expect(await definitionsRepo.remove(copy)).toBe(false);
  });
  it('backup and restore keep progress, results and changed definitions', async () => {
    const id = (await guidedRepo.enroll('def_100-push-ups'))!;
    await guidedRepo.recordAssessment(id, 'push-ups', 12);
    await definitionsRepo.duplicate(LEGS, (n) => n);
    const file = JSON.parse(JSON.stringify(await createBackup()));
    await db.assessments.clear();
    await db.journeyDefs.clear();
    await restoreBackup(file);
    expect((await state(id)).challenges[0].milestones[0].status).toBe('done');
    expect(await db.journeyDefs.count()).toBe(1);
  });
  it('finishes a sequence by itself after its last workout, once, with its results', async () => {
    const id = (await guidedRepo.enroll('def_advanced-core'))!;
    await guidedRepo.recordAssessment(id, 'plank-hold', 40);
    for (let i = 0; i < 15; i++) await finish(id, (await state(id)).workout!.workoutId);
    expect((await db.journeys.get(id))!).toMatchObject({ status: 'active' });
    expect((await state(id)).workouts).toMatchObject({ done: 15, total: 16 });
    await guidedRepo.recordAssessment(id, 'plank-hold', 75);
    await finish(id, (await state(id)).workout!.workoutId);
    const row = (await db.journeys.get(id))!;
    expect(row.status).toBe('completed');
    expect(row.completedAt).toBeGreaterThan(0);
    await guidedRepo.advance(id, Date.now() + 99_999);
    expect((await db.journeys.get(id))!.completedAt).toBe(row.completedAt);
    const exMap = new Map((await db.exercises.toArray()).map((e) => [e.id, e]));
    const all = await db.sessions.toArray();
    const j = (await loadJourney(id)) as GuidedJourney;
    const r = journeyResults(j, all, exMap);
    expect(r).toMatchObject({ workouts: 16, ms: 16, exercises: [] });
    expect(r.tests.map((x) => [x.baseline!.value, x.best!.value])).toEqual([[40, 75]]);
    // Logged sets: a longer plank is a gain, a longer stretch is not.
    const log = (ms: number) => ['ex_plank', 'ex_cat-cow'].map((exerciseId, i) => ({ circuitExerciseId: `${i}`, exerciseId, blockIndex: 0, round: 1, status: 'completed' as const, actualDurationMs: ms }));
    const logged = all.sort((a, b) => a.startedAt - b.startedAt).map((s, i) => ({ ...s, sets: i === 0 ? log(20_000) : i === 15 ? log(60_000) : [] }));
    expect(journeyResults(j, logged, exMap).exercises.map((x) => [x.h.exerciseId, x.first.value, x.h.record.value])).toEqual([['ex_plank', 20_000, 60_000]]);
    expect(await guidedRepo.enroll('def_advanced-core')).not.toBe(id);
  });
  it('rescheduling moves every open workout, also to a later start', async () => {
    const id = (await guidedRepo.enroll('def_advanced-core'))!;
    const plan = { daysPerWeek: 4, weekdays: [0, 1, 3, 5], weeks: 4 };
    await scheduleRepo.planJourney(id, { ...plan, startDate: '2099-01-05' });
    await scheduleRepo.planJourney(id, { ...plan, startDate: '2099-01-19' });
    const open = (await db.schedule.where('journeyId').equals(id).toArray()).filter((e) => !e.deletedAt);
    expect(open).toHaveLength(16);
    expect(open.every((e) => e.date >= '2099-01-19')).toBe(true);
  });
  it('shows a journey before it is started, without adding anything', async () => {
    const def = (await definitions()).find((d) => d.id === 'def_advanced-core')!;
    const before = await db.circuits.count();
    const refs = refsOf(def.challenges);
    const ws = workoutsOf(refs, new Map(), new Map(), new Map((await db.exercises.toArray()).map((e) => [e.id, e])));
    expect(ws.size).toBe(16);
    expect([...ws.values()].every((c) => c.description && c.blocks[1].exercises.length >= 3)).toBe(true);
    expect(await db.circuits.count()).toBe(before);
  });
  it('offers a recent result from another journey or a workout as the start, and keeps where it came from', async () => {
    const id = (await guidedRepo.enroll('def_100-push-ups'))!;
    const test = (await loadJourney(id))!.run!.def.tests[0];
    expect(await guidedRepo.knownResult(id, test)).toBeUndefined();
    const s = await finish(id, (await state(id)).workout!.workoutId);
    const set = { circuitExerciseId: 'x', exerciseId: 'ex_push-up', blockIndex: 0, round: 1, status: 'completed' as const, reps: 14 };
    await sessionsRepo.save({ ...s, journeyId: undefined, id: 'logged', startedAt: Date.now(), sets: [set] });
    await sessionsRepo.save({ ...s, journeyId: undefined, id: 'old', startedAt: Date.now() - 90 * 86_400_000, sets: [{ ...set, reps: 50 }] });
    expect(await guidedRepo.knownResult(id, test)).toMatchObject({ value: 14, source: 'workout', from: 'workout' });
    const other = (await guidedRepo.enroll('def_athletic-performance'))!;
    await guidedRepo.recordAssessment(other, 'push-ups', 25, undefined, Date.now(), { source: 'self' });
    const known = (await guidedRepo.knownResult(id, test))!;
    expect(known).toMatchObject({ value: 25, from: 'journey' });
    await guidedRepo.recordAssessment(id, 'push-ups', known.value, undefined, Date.now(), { source: known.source, at: known.at });
    expect((await state(id)).current?.def.id).toBe('push-build');
  });
  it('keeps a photo with its result, in backups too, and deletes both together', async () => {
    const id = (await guidedRepo.enroll('def_100-push-ups'))!;
    const asset = newMediaAsset(new Blob(['x'], { type: 'image/png' }), { type: 'own-upload' });
    await db.media.add(asset);
    await guidedRepo.recordAssessment(id, 'push-ups', 12, 'ok', Date.now(), { source: 'timer', mediaId: asset.id });
    const file = JSON.parse(JSON.stringify(await createBackup()));
    expect(file.assessments[0]).toMatchObject({ mediaId: asset.id, source: 'timer' });
    expect(file.media.some((m: { id: string }) => m.id === asset.id)).toBe(true);
    await guidedRepo.removeAssessment(file.assessments[0].id);
    expect(await db.media.get(asset.id)).toBeUndefined();
    expect((await db.assessments.toArray())[0].deletedAt).toBeGreaterThan(0);
  });
  it('keeps your way, your answers and skipped days, and reuses results from another journey at once', async () => {
    const other = (await guidedRepo.enroll('def_athletic-performance'))!;
    for (const [k, v] of [['broad-jump', 120], ['deep-squat', 40], ['one-leg', 12]] as const) await guidedRepo.recordAssessment(other, k, v);
    const id = (await guidedRepo.enroll('def_lower-body'))!;
    expect((await guidedRepo.knownResults(id)).map((x) => x.test.id)).toEqual(['broad-jump', 'deep-squat', 'one-leg']);
    expect(await guidedRepo.useKnownResults(id)).toBe(3);
    expect((await state(id)).next).toMatchObject({ kind: 'track' });
    await guidedRepo.chooseTrack(id, 'lb-develop', 'nope');
    expect((await db.journeys.get(id))!.tracks).toBeUndefined();
    await guidedRepo.chooseTrack(id, 'lb-develop', 'lbd-mobility');
    const next = (await state(id)).workout!;
    const row = { workoutId: next.workoutId, journeyId: id, status: 'skipped' as const, durationMin: 20, timeZone: 'Europe/Warsaw', reminderOffsets: [], createdAt: 0, updatedAt: 0 };
    await db.schedule.bulkAdd([{ ...row, id: 'a', date: '2026-01-05' }, { ...row, id: 'b', date: '2026-01-07' }] as never);
    const [p] = (await state(id)).proposals;
    expect(p).toMatchObject({ change: { kind: 'swap', stepId: next.stepId }, why: { kind: 'skipped', n: 2 } });
    await guidedRepo.adjust(id, p.change, true, 'coach');
    const after = await state(id);
    expect(after.proposals).toEqual([]);
    expect(after.workout!.workoutId).not.toBe(next.workoutId);
    const file = JSON.parse(JSON.stringify(await createBackup()));
    expect(file.journeys.find((x: { id: string }) => x.id === id)).toMatchObject({ tracks: { 'lb-develop': { id: 'lbd-mobility' } }, adjustments: [{ accepted: true, by: 'coach' }] });
  });
  it('leaves out workouts that need equipment you turned off', async () => {
    const id = (await guidedRepo.enroll('def_lower-body'))!;
    for (const [k, v] of [['squats', 40], ['broad-jump', 220], ['deep-squat', 95], ['one-leg', 40]] as const) await guidedRepo.recordAssessment(id, k, v);
    await guidedRepo.chooseTrack(id, 'lb-develop', 'lbd-strength');
    const before = (await state(id)).workout!;
    const c = (await db.circuits.get(before.workoutId))!;
    const keys = (await db.exercises.bulkGet(c.blocks.flatMap((b) => b.exercises.map((x) => x.exerciseId)))).flatMap((e) => e!.equipmentKeys).filter((k) => k !== 'bodyweight');
    expect(keys.length).toBeGreaterThan(0);
    for (const e of await db.equipment.toArray()) if (keys.includes(e.key)) await db.equipment.update(e.id, { available: false });
    expect((await state(id)).workout!.workoutId).not.toBe(before.workoutId);
  });
});
