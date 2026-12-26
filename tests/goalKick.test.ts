import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { SHIPPED_EDITS } from '../src/data/seed/explainers/shippedEdits';
import { BUILTIN_EXERCISE_MEDIA } from '../src/data/seed/exerciseMedia';
import { GK, GK_FOLDER, GOAL_KICK_OBJECTIVE, goalKickLevel, goalKickWorkout } from '../src/domain/templates/goalKick';
import { circuitFromTemplate } from '../src/domain/templates/templates';
import { summarizeCircuit } from '../src/domain/summary/summary';
import { ROAD_JOURNEYS } from '../src/domain/journey/roads';

const ex = new Map(EXERCISE_SEEDS.map((e) => [e.id, e]));
const minutes = (key: string, level: number) => {
  const c = circuitFromTemplate(goalKickLevel(key, level), (id) => ex.get(id));
  return (summarizeCircuit(c, (id) => ex.get(id)).totalSec + c.getReadySec) / 60;
};
const mainIds = (key: string) => new Set(goalKickWorkout(key).blocks.filter((b) => !b.kind).flatMap((b) => b.items.map((i) => i.id)));

describe('Road to a Stronger Goal Kick', () => {
  it('every workout at every level uses library exercises', () => {
    for (const key of Object.values(GK)) for (let L = 1; L <= 4; L++)
      for (const b of goalKickLevel(key, L).blocks) for (const i of b.items) expect(ex.has(i.id), `${key} L${L}: ${i.id}`).toBe(true);
  });

  it('each workout holds the exercises the spec lists', () => {
    const spec: Record<string, string[]> = {
      [GK.lower]: ['bulgarian-split-squat', 'barbell-romanian-deadlift', 'goblet-squat', 'reverse-lunge', 'single-leg-calf-raise'],
      [GK.power]: ['jump-squat', 'broad-jump', 'single-leg-bounds', 'box-jump', 'lateral-bound-with-stick-landing'],
      [GK.core]: ['medicine-ball-rotational-throw', 'cable-woodchopper', 'pallof-press', 'side-plank', 'dead-bug'],
      [GK.mobility]: ['90-90-hip-switch', 'worlds-greatest-stretch', 'leg-swings', 'cossack-squat'],
      [GK.stability]: ['single-leg-romanian-deadlift', 'single-leg-balance-with-reach', 'single-leg-calf-raise', 'bulgarian-split-squat', 'lateral-bound-with-stick-landing'],
    };
    for (const [key, ids] of Object.entries(spec)) for (const id of ids) expect(mainIds(key).has(`ex_${id}`), `${key} ${id}`).toBe(true);
  });

  it('fits the spec durations at every level', () => {
    const range: Record<string, [number, number]> = { [GK.lower]: [30, 40], [GK.power]: [25, 35], [GK.core]: [20, 30], [GK.mobility]: [20, 25], [GK.stability]: [20, 30] };
    for (const [key, [lo, hi]] of Object.entries(range)) for (let L = 1; L <= 4; L++) {
      const m = minutes(key, L);
      expect(m, `${key} L${L}`).toBeGreaterThanOrEqual(lo);
      expect(m, `${key} L${L}`).toBeLessThanOrEqual(hi + 0.5);
    }
  });

  it('writes levels 2–4 into each exercise note and the four levels into the description', () => {
    for (const key of Object.values(GK)) {
      const w = goalKickWorkout(key);
      expect(w.description).toMatch(/Level 1 .*\n.*Level 2 .*\n.*Level 3 .*\n.*Level 4 /);
      for (const b of w.blocks.filter((x) => !x.kind)) for (const it of b.items) expect(it.notes, `${key} ${it.id}`).toMatch(/L2 .* · L3 .* · L4 /);
    }
    expect(GOAL_KICK_OBJECTIVE).toMatch(/weeks 4 and 8/);
  });

  it('documents every programme exercise, gives each one media, and has no football content', () => {
    const shipped = new Map(SHIPPED_EDITS.map((e) => [e.id, e.explainer]));
    const ids = new Set(Object.values(GK).flatMap((k) => [...mainIds(k)]));
    expect(ids.size).toBeGreaterThanOrEqual(20);
    for (const id of ids) {
      const e = shipped.get(id)!;
      expect(e.objective, id).toBeTruthy();
      expect(e.startPosition, id).toBeTruthy();
      expect(e.dosage?.sets && e.dosage.reps && e.dosage.rest, id).toBeTruthy();
      expect(BUILTIN_EXERCISE_MEDIA[id]?.video, `${id} video`).toBeTruthy();
      expect(BUILTIN_EXERCISE_MEDIA[id]?.illustration, `${id} illustration`).toBeTruthy();
    }
    // Only the app's own text: video titles are YouTube's words ("… (Running Drill)") for videos Pawel picked.
    const text = JSON.stringify([Object.values(GK).map((k) => goalKickWorkout(k)), GOAL_KICK_OBJECTIVE, [...ids].map((i) => ({ ...shipped.get(i), videos: [] }))]).toLowerCase();
    for (const w of ['football', 'ball strik', 'kick the ball', 'drill', 'goalkeeper']) expect(text.includes(w), w).toBe(false);
  });

  describe('in the app', () => {
    beforeEach(async () => {
      await db.delete();
      await db.open();
      await ensureSeeded(db);
    });

    it('adds a paused journey with its five workouts in their own folder, 4 sessions a week', async () => {
      await ensurePresetCircuits(db);
      const j = (await db.journeys.toArray()).find((x) => x.templateKey === 'road-stronger-goal-kick')!;
      expect(j.status).toBe('paused');
      expect(j.workoutIds).toHaveLength(5);
      expect(Object.values(j.perWeek ?? {}).reduce((a, b) => a + b, 0)).toBe(4);
      const folder = (await db.folders.toArray()).find((f) => f.name === GK_FOLDER)!;
      const cs = await db.circuits.bulkGet(j.workoutIds);
      expect(cs.every((c) => c?.folderId === folder.id && c.description?.includes('Level 4'))).toBe(true);
      expect(ROAD_JOURNEYS.some((r) => r.key === 'road-stronger-goal-kick')).toBe(true);
    });
  });
});
