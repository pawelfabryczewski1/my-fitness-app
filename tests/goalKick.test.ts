import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { journeysRepo } from '../src/data/repositories';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { SHIPPED_EDITS } from '../src/data/seed/explainers/shippedEdits';
import { GK, GK_FOLDER, GOAL_KICK_PROGRAMME as P, goalKickWorkout } from '../src/domain/templates/goalKick';
import { circuitFromTemplate } from '../src/domain/templates/templates';
import { summarizeCircuit } from '../src/domain/summary/summary';
import { ROAD_JOURNEYS } from '../src/domain/journey/roads';
import { dueTestWeek, e1rm, journeyWeek, levelForWeek, milestones, perWeekOnDate, plannedSessions, testRows } from '../src/domain/journey/programme';
import { planJourney } from '../src/domain/calendar/schedule';
import { addDays } from '../src/domain/journey/journey';
import type { Journey } from '../src/domain/types';

const ex = new Map(EXERCISE_SEEDS.map((e) => [e.id, e]));
const minutes = (key: string, level: number) => {
  const c = circuitFromTemplate(goalKickWorkout(key, level), (id) => ex.get(id));
  return (summarizeCircuit(c, (id) => ex.get(id)).totalSec + c.getReadySec) / 60;
};
const mainIds = (key: string, level: number) => new Set(goalKickWorkout(key, level).blocks.filter((b) => !b.kind).flatMap((b) => b.items.map((i) => i.id)));

describe('Road to a Stronger Goal Kick: content', () => {
  it('every workout at every level uses library exercises', () => {
    for (const key of Object.values(GK)) for (let L = 1; L <= 4; L++)
      for (const b of goalKickWorkout(key, L).blocks) for (const i of b.items) expect(ex.has(i.id), `${key} L${L}: ${i.id}`).toBe(true);
  });

  it('each workout holds the exercises the spec lists', () => {
    const spec: Record<string, string[]> = {
      [GK.lower]: ['bulgarian-split-squat', 'barbell-romanian-deadlift', 'goblet-squat', 'reverse-lunge', 'single-leg-calf-raise'],
      [GK.power]: ['jump-squat', 'broad-jump', 'single-leg-bounds', 'box-jump', 'lateral-bound-with-stick-landing'],
      [GK.core]: ['medicine-ball-rotational-throw', 'cable-woodchopper', 'pallof-press', 'side-plank', 'dead-bug'],
      [GK.mobility]: ['90-90-hip-switch', 'worlds-greatest-stretch', 'leg-swings', 'cossack-squat'],
      [GK.stability]: ['single-leg-romanian-deadlift', 'single-leg-balance-with-reach', 'single-leg-calf-raise', 'bulgarian-split-squat', 'lateral-bound-with-stick-landing'],
    };
    for (const [key, ids] of Object.entries(spec)) for (let L = 1; L <= 4; L++) for (const id of ids) expect(mainIds(key, L).has(`ex_${id}`), `${key} L${L} ${id}`).toBe(true);
  });

  it('fits the spec durations at every level', () => {
    const range: Record<string, [number, number]> = { [GK.lower]: [30, 40], [GK.power]: [25, 35], [GK.core]: [20, 30], [GK.mobility]: [20, 25], [GK.stability]: [20, 30] };
    for (const [key, [lo, hi]] of Object.entries(range)) for (let L = 1; L <= 4; L++) {
      const m = minutes(key, L);
      expect(m, `${key} L${L}`).toBeGreaterThanOrEqual(lo);
      expect(m, `${key} L${L}`).toBeLessThanOrEqual(hi + 0.5);
    }
  });

  it('has full documentation for every programme exercise and no football content', () => {
    const shipped = new Map(SHIPPED_EDITS.map((e) => [e.id, e.explainer]));
    const ids = new Set(Object.values(GK).flatMap((k) => [...mainIds(k, 1)]));
    expect(ids.size).toBeGreaterThanOrEqual(20);
    for (const id of ids) {
      const e = shipped.get(id)!;
      expect(e.objective, id).toBeTruthy();
      expect(e.startPosition, id).toBeTruthy();
      expect(e.dosage?.sets && e.dosage.reps && e.dosage.rest, id).toBeTruthy();
      expect(e.breathing, id).toBeTruthy();
    }
    const text = JSON.stringify([Object.values(GK).map((k) => [1, 2, 3, 4].map((L) => goalKickWorkout(k, L))), P.tests, P.schedule.slice(0, 1), [...ids].map((i) => shipped.get(i))]).toLowerCase();
    for (const w of ['football', 'ball strik', 'kick the ball', 'drill', 'goalkeeper']) expect(text.includes(w), w).toBe(false);
  });

  it('runs four levels over eight weeks with 4 sessions a week and tests at 0, 4 and 8', () => {
    expect(P.levels.map((l) => [l.fromWeek, l.toWeek])).toEqual([[1, 2], [3, 4], [5, 6], [7, 8]]);
    for (const l of P.levels) expect(Object.values(l.perWeek).reduce((a, b) => a + b, 0)).toBe(4);
    expect(plannedSessions(P)).toBe(32);
    expect(P.testWeeks).toEqual([0, 4, 8]);
    expect(levelForWeek(P, 5).n).toBe(3);
  });
});

describe('Road to a Stronger Goal Kick: journey', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
    await ensureSeeded(db);
  });

  it('adds a paused programme journey with its five workouts in their own folder', async () => {
    await ensurePresetCircuits(db);
    const j = (await db.journeys.toArray()).find((x) => x.templateKey === 'road-stronger-goal-kick')!;
    expect(j.programmeKey).toBe('goal-kick');
    expect(j.level).toBe(1);
    expect(j.status).toBe('paused');
    expect(j.workoutIds).toHaveLength(5);
    const folder = (await db.folders.toArray()).find((f) => f.name === GK_FOLDER)!;
    const cs = await db.circuits.bulkGet(j.workoutIds);
    expect(cs.every((c) => c?.folderId === folder.id)).toBe(true);
    const power = cs.find((c) => c?.templateKey === GK.power)!;
    expect(j.perWeek?.[power.id]).toBe(0);
    expect(ROAD_JOURNEYS.some((r) => r.key === 'road-stronger-goal-kick')).toBe(true);
  });

  it('levelling up rewrites the same workouts and the weekly counts', async () => {
    await ensurePresetCircuits(db);
    const j = (await db.journeys.toArray()).find((x) => x.programmeKey)!;
    const before = await db.circuits.bulkGet(j.workoutIds);
    await journeysRepo.applyLevel(j.id, 3);
    const after = await db.circuits.bulkGet(j.workoutIds);
    const j2 = (await db.journeys.get(j.id))!;
    expect(j2.level).toBe(3);
    const lower = after.find((c) => c?.templateKey === GK.lower)!;
    const power = after.find((c) => c?.templateKey === GK.power)!;
    expect(j2.perWeek?.[lower.id]).toBe(0);
    expect(j2.perWeek?.[power.id]).toBe(1);
    expect(lower.id).toBe(before.find((c) => c?.templateKey === GK.lower)!.id);
    expect(power.blocks[1].name).toMatch(/^L3 · /);
    expect(power.blocks[1].exercises[0].notes).toMatch(/Max height/);
  });

  it('a journey made from the template gets its own copies of the workouts', async () => {
    await ensurePresetCircuits(db);
    const tpl = ROAD_JOURNEYS.find((r) => r.key === 'road-stronger-goal-kick')!;
    const preset = (await db.journeys.toArray()).find((x) => x.programmeKey)!;
    const mine = await journeysRepo.fromTemplate(tpl);
    expect(mine.programmeKey).toBe('goal-kick');
    expect(mine.workoutIds.some((id) => preset.workoutIds.includes(id))).toBe(false);
  });

  it('saves test rounds and shows start, previous, current and % change', async () => {
    await ensurePresetCircuits(db);
    const j = (await db.journeys.toArray()).find((x) => x.programmeKey)!;
    await journeysRepo.saveAssessment(j.id, { week: 0, date: '2027-01-01', results: { 'broad-jump': 200, 'side-plank:L': 40, 'side-plank:R': 50, 'rdl:kg': 60, 'rdl:reps': 8 } });
    await journeysRepo.saveAssessment(j.id, { week: 4, date: '2027-01-29', results: { 'broad-jump': 210 } });
    await journeysRepo.saveAssessment(j.id, { week: 8, date: '2027-02-26', results: { 'broad-jump': 220, 'side-plank:L': 60, 'rdl:kg': 70, 'rdl:reps': 8 } });
    const rows = testRows(P, (await db.journeys.get(j.id))!.assessments);
    const bj = rows.find((r) => r.test.key === 'broad-jump')!;
    expect([bj.start, bj.previous, bj.current, bj.change, bj.sincePrevious]).toEqual([200, 210, 220, 10, 4.8]);
    const spL = rows.find((r) => r.test.key === 'side-plank' && r.side === 'L')!;
    expect([spL.start, spL.previous, spL.current, spL.change]).toEqual([40, undefined, 60, 50]);
    const spR = rows.find((r) => r.test.key === 'side-plank' && r.side === 'R')!;
    expect(spR.current).toBeUndefined();
    const rdl = rows.find((r) => r.test.key === 'rdl')!;
    expect([rdl.start, rdl.current]).toEqual([e1rm(60, 8), e1rm(70, 8)]);
    // clearing a round removes it
    await journeysRepo.saveAssessment(j.id, { week: 4, date: '2027-01-29', results: {} });
    expect((await db.journeys.get(j.id))!.assessments?.map((r) => r.week)).toEqual([0, 8]);
  });
});

describe('Road to a Stronger Goal Kick: weeks, milestones, planning', () => {
  const start = '2027-01-04'; // a Monday
  const at = (d: string) => new Date(`${d}T12:00`).getTime();
  const j: Journey = { id: 'j', name: 'GK', objective: '', goal: 'strength', startDate: start, endDate: addDays(start, 55), color: 'accent', icon: '🧤', status: 'active',
    workoutIds: ['a', 'b', 'c', 'd', 'e'], perWeek: {}, programmeKey: 'goal-kick', level: 1, createdAt: 0, updatedAt: 0 };
  const circuits = [{ id: 'a', templateKey: GK.lower }, { id: 'b', templateKey: GK.power }, { id: 'c', templateKey: GK.core }, { id: 'd', templateKey: GK.mobility }, { id: 'e', templateKey: GK.stability }];

  it('works out the week and the tests that are due', () => {
    expect(journeyWeek(j, P, at('2027-01-03'))).toBe(0);
    expect(journeyWeek(j, P, at('2027-01-04'))).toBe(1);
    expect(journeyWeek(j, P, at('2027-02-01'))).toBe(5);
    expect(journeyWeek(j, P, at('2027-06-01'))).toBe(8);
    expect(dueTestWeek(P, j, at('2027-01-04'))).toBe(0);
    const tested = { ...j, assessments: [{ week: 0, date: start, results: { 'broad-jump': 200 } }] };
    expect(dueTestWeek(P, tested, at('2027-01-20'))).toBeUndefined();
    expect(dueTestWeek(P, tested, at('2027-01-27'))).toBe(4);
    const ms = milestones(P, tested, at('2027-01-27'));
    expect(ms.find((m) => m.key === 'test-0')!.done).toBe(true);
    expect(ms.find((m) => m.key === 'level-1')!.done).toBe(true);
    expect(ms.find((m) => m.key === 'test-4')!.due).toBe(true);
  });

  it('plans each week with that level’s workouts', () => {
    const rows = planJourney({ journey: j, plan: { startDate: start, daysPerWeek: 4, weekdays: [0, 2, 3, 5], weeks: 8 }, durationOf: () => 30, timeZone: 'Europe/Warsaw', reminderOffsets: [],
      perWeekOn: perWeekOnDate(P, j, circuits) });
    expect(rows).toHaveLength(32);
    const week = (n: number) => rows.filter((r) => r.date >= addDays(start, (n - 1) * 7) && r.date <= addDays(start, n * 7 - 1)).map((r) => r.workoutId).sort();
    expect(week(1)).toEqual(['a', 'c', 'd', 'e']);
    expect(week(5)).toEqual(['b', 'c', 'd', 'e']);
    expect(week(8)).toEqual(['a', 'b', 'c', 'd']);
  });
});
