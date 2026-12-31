import 'fake-indexeddb/auto';
import { beforeAll, describe, expect, it } from 'vitest';
import { db } from '../src/data/db';
import { journeysRepo, sessionsRepo } from '../src/data/repositories';
import { scheduleRepo } from '../src/data/scheduleRepo';
import { ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { equipmentAsked, equipmentFor } from '../src/domain/exercise/equipment';
import { parseKg, setWeight, weightRows } from '../src/domain/history/weights';
import { buildTimeline } from '../src/domain/timeline/buildTimeline';
import { dateIn } from '../src/domain/calendar/time';
import type { Circuit, Exercise, ScheduledWorkout, SetLog, WorkoutSession } from '../src/domain/types';

let exMap: Map<string, Exercise>;
let circuits: Circuit[];
beforeAll(async () => {
  await ensureSeeded(db);
  await ensurePresetCircuits(db);
  exMap = new Map((await db.exercises.toArray()).map((e) => [e.id, e]));
  circuits = await db.circuits.toArray();
});

const setsOf = (c: Circuit): SetLog[] => buildTimeline(c).phases.filter((p) => p.kind === 'work').map((p) => ({ circuitExerciseId: p.circuitExerciseId!, exerciseId: p.exerciseId!, blockIndex: p.blockIndex, round: p.round, side: p.side, status: 'completed', reps: p.targetReps }));
const session = (c: Circuit, o: Partial<WorkoutSession> = {}): WorkoutSession => {
  const now = Date.now();
  return { id: `${c.id}-${now}`, circuitId: c.id, circuitSnapshot: c, startedAt: now - 60_000, endedAt: now, activeDurationMs: 60_000, endedEarly: false, sets: setsOf(c), createdAt: now, updatedAt: now, ...o };
};

describe('a finished workout is saved by itself', () => {
  it('starts a waiting journey and marks the calendar; deleting takes both back, Undo repeats them', async () => {
    const j = (await db.journeys.toArray()).find((x) => x.status === 'paused' && x.workoutIds.length && !x.defId)!;
    const c = circuits.find((x) => x.id === j.workoutIds[0])!;
    const today = dateIn(Date.now(), Intl.DateTimeFormat().resolvedOptions().timeZone);
    const entry = { id: 'e1', workoutId: c.id, journeyId: j.id, date: today, durationMin: 20, status: 'planned', createdAt: 1, updatedAt: 1 } as unknown as ScheduledWorkout;
    await db.schedule.add(entry);
    const s = session(c, { journeyId: j.id });
    const state = async () => [(await db.journeys.get(j.id))!.status, (await db.schedule.get('e1'))!.status, !!(await db.sessions.get(s.id))?.deletedAt];
    const { takeBack } = await sessionsRepo.finish(s, 'e1');
    expect(await state()).toEqual(['active', 'completed', false]);
    await sessionsRepo.finish(s, 'e1');
    expect(await db.sessions.where('circuitId').equals(c.id).count()).toBe(1);
    await sessionsRepo.update(s.id, { rpe: 7, notes: 'fine' });
    await takeBack();
    expect(await state()).toEqual(['paused', 'planned', true]);
    expect((await db.journeys.get(j.id))!.startDate).toBe(j.startDate);
    await sessionsRepo.restore(s.id, 'e1');
    expect(await state()).toEqual(['active', 'completed', false]);
    expect(await db.sessions.get(s.id)).toMatchObject({ rpe: 7, notes: 'fine' });
  });
  it('counts and removes only what is still planned for a journey', async () => {
    const add = (id: string, status: string, journeyId = 'jx') => db.schedule.add({ id, workoutId: circuits[0].id, journeyId, date: '2027-01-05', durationMin: 20, status, createdAt: 1, updatedAt: 1 } as unknown as ScheduledWorkout);
    await add('p1', 'planned'); await add('p2', 'planned'); await add('d1', 'completed'); await add('o1', 'planned', 'other');
    expect(await scheduleRepo.countOpen('jx')).toBe(2);
    await scheduleRepo.removeOpen((e) => e.journeyId === 'jx', 777);
    expect(await scheduleRepo.countOpen('jx')).toBe(0);
    expect(await scheduleRepo.countOpen('other')).toBe(1);
    await scheduleRepo.restoreOpen((e) => e.journeyId === 'jx', 777);
    expect(await scheduleRepo.countOpen('jx')).toBe(2);
    expect(journeysRepo).toBeTruthy();
  });
});

describe('weights', () => {
  it('every weighted set of every ready-made workout can get one', () => {
    let n = 0;
    for (const c of circuits) {
      let sets = setsOf(c);
      const rows = weightRows(sets, exMap);
      n += rows.reduce((a, r) => a + r.sets, 0);
      for (const r of rows) sets = setWeight(sets, r.exerciseId, 20);
      for (const r of weightRows(sets, exMap)) expect(r.kg).toEqual([20, 20]);
    }
    expect(n).toBe(180);
    expect(weightRows(setsOf(circuits.find((c) => c.name === 'Dumbbell Full Body')!), exMap).reduce((a, r) => a + r.sets, 0)).toBe(39);
  });
  it('skipped sets get none, different weights show as a range, empty takes it away', () => {
    const c = circuits.find((x) => x.name === 'Dumbbell Full Body')!;
    const base = setsOf(c);
    const id = weightRows(base, exMap)[0].exerciseId;
    const x = base.find((s) => s.exerciseId === id)!;
    const sets: SetLog[] = [{ ...x, weightKg: 10 }, { ...x, weightKg: 14 }, { ...x, status: 'skipped' }];
    expect(weightRows(sets, exMap)).toEqual([{ exerciseId: id, sets: 2, kg: [10, 14] }]);
    expect(setWeight(sets, id, 12).map((s) => s.weightKg)).toEqual([12, 12, undefined]);
    expect(weightRows(setWeight(sets, id, undefined), exMap)[0].kg).toBeUndefined();
  });
  it('reads a comma or a point', () => {
    expect(['12,5', '12.5', ' 20 ', '', '0'].map((x) => parseKg(x).kg)).toEqual([12.5, 12.5, 20, undefined, undefined]);
    expect(['abc', '-5', '501', '1000', '1.234'].every((x) => parseKg(x).error)).toBe(true);
  });
});

describe('equipment of a new app', () => {
  it('means bodyweight until somebody says what there is', async () => {
    const list = await db.equipment.toArray();
    expect([...equipmentFor(list, undefined)]).toEqual(['bodyweight']);
    expect(equipmentFor(list, { equipmentAsked: true }).size).toBe(new Set(['bodyweight', ...list.map((e) => e.key)]).size);
    expect(equipmentAsked(list.map((e, i) => (i ? e : { ...e, available: false })), undefined)).toBe(true);
  });
});
