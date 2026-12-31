import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/data/db';
import { sessionsRepo } from '../src/data/repositories';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { createBlock, createCircuit, createCircuitExercise } from '../src/domain/circuit/factory';
import { activeMs, finish, remainingMs, resume, startPlayer, tick } from '../src/domain/clock/playerClock';
import { exerciseNumber, exerciseTally, newRecords, sessionSets } from '../src/domain/history/outcome';
import { buildTimeline, timelineSec } from '../src/domain/timeline/buildTimeline';
import type { Circuit, Exercise, WorkoutSession } from '../src/domain/types';
import { canResume, resumeState, type SavedWorkout } from '../src/features/player/savedWorkout';

const ex = (id: string): Exercise => ({ ...EXERCISE_SEEDS.find((s) => s.id === `ex_${id}`)!, isFavorite: false, createdAt: 0, updatedAt: 0 });

// plank 30 s straight into squats × 12, then a second block: jump squat 20 s; no rests planned
function circuit(): Circuit {
  const c = createCircuit();
  c.getReadySec = 10;
  c.restBetweenBlocksSec = 0;
  c.blocks = [
    createBlock('main', { rounds: 2, restBetweenExercisesSec: 0, restBetweenRoundsSec: 15, exercises: [
      createCircuitExercise(ex('plank'), { mode: 'time', durationSec: 30 }),
      createCircuitExercise(ex('goblet-squat'), { mode: 'reps', reps: 12, weightKg: 16 }),
    ] }),
    createBlock('main', { rounds: 1, exercises: [createCircuitExercise(ex('jump-squat'), { mode: 'time', durationSec: 20 })] }),
  ];
  return c;
}
const saved = (c: Circuit, over: Partial<SavedWorkout> = {}): SavedWorkout => ({ circuitId: c.id, circuitUpdatedAt: c.updatedAt, circuit: c, state: startPlayer(0), ...over });

describe('transitions between exercises', () => {
  it('adds a countdown only where one exercise runs straight into another', () => {
    const kinds = (n?: number) => buildTimeline(circuit(), { transitionSec: n }).phases.map((p) => p.kind);
    expect(kinds()).toEqual(['getReady', 'work', 'work', 'roundRest', 'work', 'work', 'work']);
    expect(kinds(5)).toEqual(['getReady', 'work', 'getReady', 'work', 'roundRest', 'work', 'getReady', 'work', 'getReady', 'work']);
    const t = buildTimeline(circuit(), { transitionSec: 5 });
    expect(t.phases[t.phases[2].nextWorkPhaseIndex!].exerciseId).toBe('ex_goblet-squat');
    expect(timelineSec(t)).toBe(10 + 2 * (30 + 5 + 36) + 15 + 5 + 20);
  });

  it('leaves one exercise in rounds without rest, and EMOM, alone', () => {
    const c = circuit();
    c.blocks = [createBlock('main', { rounds: 3, restBetweenRoundsSec: 0, exercises: [c.blocks[0].exercises[0]] })];
    expect(buildTimeline(c, { transitionSec: 5 }).phases.map((p) => p.kind)).toEqual(['getReady', 'work', 'work', 'work']);
    c.blocks = [{ ...circuit().blocks[0], format: { type: 'emom', minutes: 4, minuteSec: 60 } }];
    expect(buildTimeline(c, { transitionSec: 5 }).phases).toHaveLength(5);
  });
});

describe('interrupted workouts', () => {
  it('continues where it was last seen: time while the app was closed is not training', () => {
    const c = circuit();
    const t = buildTimeline(c);
    // seen last 12 s into the plank, opened again an hour later
    const s = resumeState(saved(c, { state: tick(t, startPlayer(0), 10_000).state }), 3_600_000, 22_000);
    expect(remainingMs(t, s, 3_600_000)).toBe(18_000);
    const on = resume(s, 3_600_000);
    expect(tick(t, on, 3_601_000).state.phaseIndex).toBe(1);
    expect(activeMs(on, 3_601_000)).toBe(23_000);
  });

  it('can be continued for 24 hours, also after the plan was edited, and when finished but not saved', () => {
    const c = circuit();
    const edited = { ...c, updatedAt: c.updatedAt + 1 };
    expect(canResume(saved(c), edited, 20 * 3_600_000)).toBe(true);
    expect(canResume(saved(c), edited, 25 * 3_600_000)).toBe(false);
    // Finished: kept until it is in History, however long that takes.
    expect(canResume(saved(c, { state: finish(startPlayer(0), 5000) }), c, 40 * 24 * 3_600_000)).toBe(true);
    expect(canResume(saved(c, { state: finish(startPlayer(0), 5000) }), c, 6000)).toBe(true);
    expect(canResume(saved(c, { circuit: undefined }), edited, 1000)).toBe(false);
    expect(canResume(saved(c), { ...c, deletedAt: 1 }, 1000)).toBe(false);
  });
});

describe('summary', () => {
  const session = (id: string, at: number, over: Partial<WorkoutSession> = {}): WorkoutSession => {
    const c = circuit();
    const x = c.blocks[0].exercises[1];
    return { id, circuitId: c.id, circuitSnapshot: c, startedAt: at, endedAt: at + 1000, activeDurationMs: 1000, endedEarly: false, createdAt: at, updatedAt: at,
      sets: [{ circuitExerciseId: x.id, exerciseId: x.exerciseId, blockIndex: 0, round: 1, status: 'completed', reps: 12, weightKg: 16 }], ...over };
  };

  it('counts exercises, not sets', () => {
    const c = circuit();
    const t = buildTimeline(c);
    const s = finish(tick(t, startPlayer(0), 45_000).state, 46_000); // plank done once, squats started
    const sets = sessionSets(t, s);
    expect(sets).toHaveLength(5);
    expect(exerciseTally(c, sets)).toEqual({ done: 1, skipped: 2 });
    expect(exerciseNumber(c, t.phases.at(-1)!)).toBe(3);
  });

  it('finds the records this workout sets, but not for a first result', () => {
    const heavier = session('b', 100);
    heavier.sets[0].weightKg = 20;
    expect(newRecords([], heavier)).toEqual([]);
    expect(newRecords([session('a', 0)], heavier).map((h) => [h.record.value, h.previous?.value])).toEqual([[20, 16]]);
    expect(newRecords([session('a', 0), heavier], heavier)).toHaveLength(1); // same after saving
    expect(newRecords([session('a', 0)], session('c', 100))).toEqual([]);
  });

  describe('saving', () => {
    beforeEach(async () => { await Promise.all([db.sessions.clear(), db.schedule.clear()]); });
    it('stores a workout once, however often it is saved', async () => {
      const s = session('once', Date.now());
      await Promise.all([sessionsRepo.save(s), sessionsRepo.save({ ...s, rpe: 9 })]);
      await sessionsRepo.save(s);
      expect(await db.sessions.count()).toBe(1);
      expect((await db.sessions.get('once'))?.rpe).toBeUndefined();
    });
  });
});
