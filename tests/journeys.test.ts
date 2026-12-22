import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import { db, FitnessDB } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { journeysRepo } from '../src/data/repositories';
import { createBackup, restoreBackup } from '../src/data/backup';
import { JOURNEY_TEMPLATES, addDays, createJourney, daysBetween, duplicateJourney, journeyMilestones, journeyProgress, journeyState, newMilestones, nextInJourney } from '../src/domain/journey/journey';
import type { Journey, WorkoutSession } from '../src/domain/types';

const day = (d: string, h = 12) => { const [y, m, dd] = d.split('-').map(Number); return new Date(y, m - 1, dd, h).getTime(); };
const session = (journeyId: string | undefined, at: number, circuitId = 'a', patch: Partial<WorkoutSession> = {}): WorkoutSession => ({
  id: `s${at}`, circuitId, journeyId, circuitSnapshot: {} as never, startedAt: at, endedAt: at + 1, activeDurationMs: 1, endedEarly: false, sets: [], createdAt: at, updatedAt: at, ...patch,
});

describe('journey maths', () => {
  const j: Journey = createJourney({ id: 'j1', startDate: '2026-12-07', endDate: addDays('2026-12-07', 27), workoutIds: ['a', 'b'], perWeek: { a: 2 } });
  it('dates', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2); // across DST
  });
  it('planned = weekly plan × weeks, progress counts only this journey', () => {
    const p = journeyProgress(j, [session('j1', day('2026-12-08')), session('j1', day('2026-12-14')), session('other', day('2026-12-14')), session(undefined, day('2026-12-14'))], day('2026-12-15'));
    expect(p.weekly).toBe(3);
    expect(p.planned).toBe(12);
    expect(p.done).toBe(2);
    expect(p.day).toBe(9);
    expect(p.totalDays).toBe(28);
    expect(p.streak).toBe(2);
  });
  it('removed workouts drop out of the plan', () => {
    expect(journeyProgress(j, [], day('2026-12-15'), new Set(['b'])).weekly).toBe(1);
  });
  it('open-ended journeys have no planned total', () => {
    expect(journeyProgress({ ...j, endDate: undefined }, [], day('2026-12-15')).planned).toBeUndefined();
  });
  it('state: on track, behind and the ends of a journey', () => {
    const at = (d: string, n: number, patch: Partial<Journey> = {}) => {
      const jj = { ...j, ...patch };
      return journeyState(jj, journeyProgress(jj, Array.from({ length: n }, (_, i) => session('j1', day('2026-12-07') + i, i % 3 === 2 ? 'b' : 'a')), day(d)), day(d));
    };
    expect(at('2026-12-13', 0)).toEqual({ kind: 'onTrack' }); // the first week is still running
    expect(at('2026-12-14', 1)).toEqual({ kind: 'behind', by: 2 }); // week 1 planned 3
    expect(at('2026-12-20', 3)).toEqual({ kind: 'onTrack' });
    expect(at('2026-12-06', 0)).toEqual({ kind: 'upcoming' });
    expect(at('2026-12-20', 12)).toEqual({ kind: 'finished' });
    expect(at('2027-01-03', 5)).toEqual({ kind: 'behind', by: 4 }); // last day
    expect(at('2027-01-04', 5)).toEqual({ kind: 'ended' });
    expect(at('2026-12-20', 0, { status: 'paused' })).toEqual({ kind: 'notStarted' });
    expect(at('2026-12-20', 1, { status: 'paused' })).toEqual({ kind: 'paused' });
    expect(at('2026-12-20', 0, { status: 'completed' })).toEqual({ kind: 'completed' });
    expect(at('2026-12-20', 0, { workoutIds: [] })).toEqual({ kind: 'open' });
    expect(at('2027-03-01', 60, { endDate: undefined })).toEqual({ kind: 'onTrack' });
  });
  const at0 = day('2026-12-08');
  const many = (id: string, n: number, from = 0) => Array.from({ length: n }, (_, i) => session('j1', at0 + from + i, id));
  const now = day('2026-12-15');
  it('repeating one workout does not stand in for the others', () => {
    const p = journeyProgress(j, many('a', 10), now);
    expect(p).toMatchObject({ done: 8, planned: 12, extra: 2 });
    expect(p.workouts.get('a')).toMatchObject({ done: 10, goal: 8 });
  });
  it('adding and removing workouts updates the total; work already done stays', () => {
    const s = many('a', 3);
    expect(journeyProgress({ ...j, workoutIds: ['a', 'b', 'c'] }, s, now)).toMatchObject({ done: 3, planned: 16 });
    expect(journeyProgress({ ...j, workoutIds: ['b'] }, s, now)).toMatchObject({ done: 3, planned: 7 });
    expect(journeyProgress({ ...j, workoutIds: ['a'] }, s, now)).toMatchObject({ done: 3, planned: 8 });
  });
  it('a workout counts when at least half of its sets were done', () => {
    const sets = (n: number) => Array.from({ length: 4 }, (_, i) => ({ status: i < n ? 'completed' : 'skipped' })) as WorkoutSession['sets'];
    const list = [session('j1', at0, 'a', { endedEarly: true, sets: sets(2) }), session('j1', at0 + 1, 'a', { endedEarly: true, sets: sets(1) }), session('j1', at0 + 2, 'a', { endedEarly: true })];
    expect(journeyProgress(j, list, now).done).toBe(1);
  });
  it('optional workouts leave the plan, the pace and the next workout alone', () => {
    const o = { ...j, optionalIds: ['a'] };
    const p = journeyProgress(o, [...many('a', 2), ...many('b', 1, 9)], now);
    expect(p).toMatchObject({ planned: 4, done: 1, extra: 2, weekly: 1 });
    expect(nextInJourney(o, [], new Set(['a', 'b']), now)).toBe('b');
  });
  it('skipping makes the plan smaller and moves on to the next workout', () => {
    const live = new Set(['a', 'b']);
    const skips = [{ workoutId: 'a', at: now }, { workoutId: 'a', at: now }];
    expect(nextInJourney(j, [], live, now)).toBe('a');
    expect(nextInJourney({ ...j, skips }, [], live, now)).toBe('b');
    const p = journeyProgress({ ...j, skips }, [], now);
    expect(p).toMatchObject({ planned: 10, done: 0, skipped: 2 });
    expect(journeyState({ ...j, skips }, p, now)).toEqual({ kind: 'behind', by: 1 }); // week 1 planned 3, 2 skipped
    // A skipped session that is done after all counts.
    expect(journeyProgress({ ...j, skips }, many('a', 8), now)).toMatchObject({ planned: 12, done: 8 });
  });
  it('locks only when the journey asks for it', () => {
    const three = { ...j, workoutIds: ['a', 'b', 'c'] };
    const locked = (x: Journey, s: WorkoutSession[] = []) => [...journeyProgress(x, s, now).workouts].filter(([, w]) => w.locked).map(([id]) => id);
    expect(locked(three)).toEqual([]);
    expect(locked({ ...three, inOrder: true })).toEqual(['b', 'c']);
    expect(locked({ ...three, inOrder: true }, many('a', 1))).toEqual(['c']);
    expect(locked({ ...three, inOrder: true, optionalIds: ['a'] })).toEqual(['c']);
    expect(locked({ ...three, inOrder: true, skips: [{ workoutId: 'a', at: 1 }] })).toEqual(['c']);
  });
  it('milestones: reached at the right workout, your own included', () => {
    const own = { ...j, milestones: [{ id: 'm1', name: 'Two done', workouts: 2 }, { id: 'm2', name: 'Touch my toes' }] };
    const list = [...many('a', 2), session('j1', at0 + 50, 'b')];
    const keys = (s: WorkoutSession[]) => journeyMilestones(own, journeyProgress(own, s, now)).filter((m) => m.at).map((m) => m.key);
    expect(journeyMilestones(own, journeyProgress(own, [], now)).map((m) => [m.key, m.need])).toEqual([['first', 1], ['m1', 2], ['p25', 3], ['p50', 6], ['p75', 9], ['finish', 12], ['m2', undefined]]);
    expect(keys(list)).toEqual(['first', 'm1', 'p25']);
    expect(journeyMilestones(own, journeyProgress(own, list, now)).find((m) => m.key === 'p25')!.at).toBe(at0 + 51);
    expect(newMilestones(own, list.slice(0, 2), list[2], new Set(['a', 'b'])).map((m) => m.key)).toEqual(['p25']);
    expect(newMilestones(own, list, session('j1', now, 'a', { endedEarly: true }), new Set(['a', 'b']))).toEqual([]);
  });
  it('without an end date there are no quarters, only the first workout and your own', () => {
    const o = { ...j, endDate: undefined, milestones: [{ id: 'm', name: 'Ten', workouts: 10 }] };
    expect(journeyMilestones(o, journeyProgress(o, [], now)).map((m) => m.key)).toEqual(['first', 'm']);
  });
  it('duplicate keeps the length and restarts today', () => {
    const d = duplicateJourney(j, day('2027-01-04'));
    expect(d.id).not.toBe(j.id);
    expect(d.startDate).toBe('2027-01-04');
    expect(daysBetween(d.startDate, d.endDate!)).toBe(27);
  });
});

describe('journeys in the database', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
    await ensureSeeded(db);
    await ensurePresetCircuits(db);
  });

  it('templates reuse ready-made workouts; one workout can be in several journeys', async () => {
    const before = await db.circuits.count();
    const a = await journeysRepo.fromTemplate(JOURNEY_TEMPLATES[2]); // core: abs-01, abs-02, mix-01
    const b = await journeysRepo.fromTemplate(JOURNEY_TEMPLATES[3]); // lean: mix-01, …
    expect(await db.circuits.count()).toBe(before); // all ready-made already there
    const mix = (await db.circuits.toArray()).find((c) => c.name === 'MIX-01')!;
    expect(a.workoutIds).toContain(mix.id);
    expect(b.workoutIds).toContain(mix.id);
    expect((await db.journeys.where('workoutIds').equals(mix.id).toArray()).map((j) => j.id).sort()).toEqual([a.id, b.id].sort());
  });

  it('template creates a missing workout (HIIT 40/20)', async () => {
    const before = await db.circuits.count();
    const j = await journeysRepo.fromTemplate(JOURNEY_TEMPLATES[1]);
    expect(j.workoutIds).toHaveLength(3);
    expect(await db.circuits.count()).toBe(before + 1);
  });

  it('add, reorder, per-week, remove, toggle', async () => {
    const ids = (await db.circuits.toArray()).map((c) => c.id).slice(0, 3);
    const j = createJourney();
    await journeysRepo.save(j);
    await journeysRepo.addWorkouts(j.id, ids);
    await journeysRepo.addWorkouts(j.id, [ids[0]]); // no duplicates
    await journeysRepo.reorder(j.id, [ids[2], ids[0], ids[1]]);
    await journeysRepo.setPerWeek(j.id, ids[2], 3);
    await journeysRepo.removeWorkout(j.id, ids[0]);
    let got = (await db.journeys.get(j.id))!;
    expect(got.workoutIds).toEqual([ids[2], ids[1]]);
    expect(got.perWeek).toEqual({ [ids[2]]: 3 });
    await journeysRepo.toggleWorkout(j.id, ids[0]);
    got = (await db.journeys.get(j.id))!;
    expect(got.workoutIds).toEqual([ids[2], ids[1], ids[0]]);
  });

  it('optional, skip, undo and milestones are saved', async () => {
    const j = await journeysRepo.fromTemplate(JOURNEY_TEMPLATES[2]);
    const [a, b] = j.workoutIds;
    await journeysRepo.setOptional(j.id, a, true);
    await journeysRepo.skipOnce(j.id, b, 1000);
    await journeysRepo.skipOnce(j.id, b, 2000);
    await journeysRepo.undoSkip(j.id, b);
    await journeysRepo.setMilestones(j.id, [{ id: 'm', name: 'Mine', workouts: 3 }]);
    expect(await db.journeys.get(j.id)).toMatchObject({ optionalIds: [a], skips: [{ workoutId: b, at: 1000 }], milestones: [{ name: 'Mine' }] });
    await journeysRepo.setPerWeek(j.id, a, 0);
    await journeysRepo.setOptional(j.id, a, false);
    expect(await db.journeys.get(j.id)).toMatchObject({ optionalIds: [], perWeek: { [a]: 1 } });
    await journeysRepo.removeWorkout(j.id, b);
    expect((await db.journeys.get(j.id))!.skips).toEqual([]);
  });

  it('deleting a journey keeps its workouts and sessions', async () => {
    const j = await journeysRepo.fromTemplate(JOURNEY_TEMPLATES[0]);
    await db.sessions.add(session(j.id, Date.now()));
    await journeysRepo.remove(j.id);
    expect((await db.journeys.get(j.id))!.deletedAt).toBeDefined();
    expect(await db.sessions.where('journeyId').equals(j.id).count()).toBe(1);
    for (const id of j.workoutIds) expect((await db.circuits.get(id))!.deletedAt).toBeUndefined();
  });

  it('backup round-trips journeys; old backups without journeys still restore', async () => {
    const j = await journeysRepo.fromTemplate(JOURNEY_TEMPLATES[0]);
    const file = await createBackup();
    await db.journeys.clear();
    await restoreBackup(JSON.parse(JSON.stringify(file)));
    expect((await db.journeys.get(j.id))!.name).toBe(j.name);
    const { journeys: _drop, ...old } = file;
    await restoreBackup(JSON.parse(JSON.stringify(old)));
    expect(await db.journeys.count()).toBe(0);
  });
});

describe('database upgrade v1 → v2', () => {
  it('keeps every existing row', async () => {
    const name = 'upgrade-test';
    await Dexie.delete(name);
    const v1 = new Dexie(name);
    v1.version(1).stores({
      exercises: 'id, name, *categoryKeys, *equipmentKeys, difficulty, isFavorite, lastUsedAt, isCustom',
      categories: 'id, &key, group', equipment: 'id, &key, available', circuits: 'id, name, folderId, isFavorite, *tags, updatedAt',
      folders: 'id, sortOrder', sessions: 'id, circuitId, startedAt', media: 'id', settings: 'id',
    });
    await v1.open();
    await v1.table('circuits').add({ id: 'c1', name: 'Mine', tags: [], blocks: [] });
    await v1.table('sessions').add({ id: 's1', circuitId: 'c1', startedAt: 1 });
    await v1.table('settings').add({ id: 'settings', seedVersion: 3 });
    v1.close();
    const v2 = new FitnessDB(name);
    await v2.open();
    expect((await v2.circuits.get('c1'))!.name).toBe('Mine');
    expect(await v2.sessions.count()).toBe(1);
    expect((await v2.settings.get('settings'))!.seedVersion).toBe(3);
    expect(await v2.journeys.count()).toBe(0);
    expect(await v2.sessions.where('journeyId').equals('x').count()).toBe(0);
    v2.close();
  });
});
