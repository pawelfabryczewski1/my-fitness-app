import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { circuitsRepo, journeysRepo, sessionsRepo } from '../src/data/repositories';
import { definitions, definitionsRepo, guidedRepo, loadJourney } from '../src/data/guidedRepo';
import { scheduleRepo } from '../src/data/scheduleRepo';
import { createBackup, restoreBackup } from '../src/data/backup';
import { evaluate, type GuidedJourney } from '../src/domain/journey/engine/engine';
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
});
