import { describe, expect, it } from 'vitest';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { createBlock, createCircuit, createCircuitExercise } from '../src/domain/circuit/factory';
import { buildTimeline } from '../src/domain/timeline/buildTimeline';
import { activeMs, adjust, done, finish, isFinished, logResult, next, pause, previous, progress, remainingMs, repeat, resume, skip, startPlayer, tick } from '../src/domain/clock/playerClock';
import type { Exercise } from '../src/domain/types';

const all = new Map<string, Exercise>(EXERCISE_SEEDS.map((s) => [s.id, { ...s, isFavorite: false, createdAt: 0, updatedAt: 0 }]));
const ex = (id: string) => all.get(`ex_${id}`)!;

// getReady 10 | work 40 | rest 20 | work reps(12) | rest 20 | work 30
function timeline() {
  const c = createCircuit();
  c.getReadySec = 10;
  c.blocks = [createBlock('main', { rounds: 1, restBetweenExercisesSec: 20, exercises: [
    createCircuitExercise(ex('jump-squat'), { mode: 'time', durationSec: 40 }),
    createCircuitExercise(ex('goblet-squat'), { mode: 'reps', reps: 12, weightKg: 16 }),
    createCircuitExercise(ex('plank'), { mode: 'time', durationSec: 30 }),
  ] })];
  return buildTimeline(c);
}

describe('player clock', () => {
  it('counts down from timestamps and advances exactly at phase end', () => {
    const t = timeline();
    let s = startPlayer(0);
    expect(remainingMs(t, s, 4000)).toBe(6000);
    const r = tick(t, s, 10_000);
    s = r.state;
    expect(r.events).toEqual([{ type: 'phaseStart', phaseIndex: 1 }]);
    expect(s.phaseStartedAt).toBe(10_000);
    expect(remainingMs(t, s, 10_500)).toBe(39_500);
  });

  it('catches up after the app was in the background, without drift', () => {
    const t = timeline();
    // 10 + 40 + 20 = 70 s later we should be at the reps phase, which waits for Done.
    const { state, events } = tick(t, startPlayer(0), 95_000);
    expect(state.phaseIndex).toBe(3);
    expect(state.phaseStartedAt).toBe(70_000);
    expect(events.map((e) => e.type === 'phaseStart' && e.phaseIndex)).toEqual([1, 2, 3]);
    expect(remainingMs(t, state, 200_000)).toBeNull();
    expect(state.results[1]).toMatchObject({ status: 'completed', actualMs: 40_000 });
  });

  it('pauses and resumes without losing time', () => {
    const t = timeline();
    let s = pause(startPlayer(0), 3000);
    expect(remainingMs(t, s, 60_000)).toBe(7000);
    expect(tick(t, s, 60_000).state.phaseIndex).toBe(0);
    s = resume(s, 60_000);
    expect(remainingMs(t, s, 61_000)).toBe(6000);
    expect(activeMs(s, 61_000)).toBe(4000);
  });

  it('Done finishes a reps phase and logs reps and kg', () => {
    const t = timeline();
    let s = tick(t, startPlayer(0), 70_000).state;
    const r = done(t, s, 95_000, { reps: 10, weightKg: 18 });
    s = r.state;
    expect(s.phaseIndex).toBe(4);
    expect(s.phaseStartedAt).toBe(95_000);
    expect(s.results[3]).toEqual({ status: 'completed', actualMs: 25_000, reps: 10, weightKg: 18 });
    s = logResult(s, 3, { reps: 11 });
    expect(s.results[3].reps).toBe(11);
  });

  it('skip logs a skipped exercise; previous goes back, repeat starts it again', () => {
    const t = timeline();
    let s = tick(t, startPlayer(0), 10_000).state; // at work 40
    s = skip(t, s, 15_000).state;
    expect(s.phaseIndex).toBe(2);
    expect(s.results[1].status).toBe('skipped');
    s = previous(t, s, 16_000).state; // from the rest: the exercise just left
    expect(s.phaseIndex).toBe(1);
    s = repeat(t, s, 30_000).state;
    expect(s.phaseIndex).toBe(1);
    expect(s.phaseStartedAt).toBe(30_000);
    s = tick(t, s, 70_000).state; // done this time
    expect(s.results[1].status).toBe('completed');
    s = next(t, s, 71_000).state; // skips the rest
    expect(s.phaseIndex).toBe(3);
    s = previous(t, s, 90_000).state; // however long it ran, back means the exercise before
    expect(s.phaseIndex).toBe(1);
    s = skip(t, s, 91_000).state; // it was done before, so it stays done
    expect(s.results[1].status).toBe('completed');
    expect(previous(t, startPlayer(0), 5000).state).toMatchObject({ phaseIndex: 0, phaseStartedAt: 5000 });
  });

  it('Next counts the exercise from half of it on', () => {
    const t = timeline();
    const work = tick(t, startPlayer(0), 10_000).state;
    expect(next(t, work, 29_000).state.results[1].status).toBe('skipped');
    expect(next(t, work, 30_000).state.results[1]).toMatchObject({ status: 'completed', actualMs: 20_000 });
    // 12 reps are planned as 36 s
    const reps = tick(t, startPlayer(0), 70_000).state;
    expect(next(t, reps, 80_000).state.results[3].status).toBe('skipped');
    expect(next(t, reps, 88_000).state.results[3]).toMatchObject({ status: 'completed', reps: 12, weightKg: 16 });
    // a paused timer does not count as doing it
    expect(next(t, pause(work, 15_000), 60_000).state.results[1].status).toBe('skipped');
  });

  it('left and right side are one exercise for skip, repeat and previous', () => {
    const c = createCircuit();
    c.getReadySec = 0;
    c.blocks = [createBlock('main', { rounds: 1, restBetweenExercisesSec: 0, exercises: [
      createCircuitExercise(ex('plank'), { mode: 'time', durationSec: 30 }),
      createCircuitExercise(ex('goblet-squat'), { mode: 'time', durationSec: 20, splitSides: true }),
      createCircuitExercise(ex('jump-squat'), { mode: 'time', durationSec: 20 }),
    ] })];
    const t = buildTimeline(c); // plank | left | switch | right | jump
    const left = tick(t, startPlayer(0), 30_000).state;
    const skipped = skip(t, left, 32_000).state;
    expect(skipped.phaseIndex).toBe(4);
    expect([skipped.results[1].status, skipped.results[3].status]).toEqual(['skipped', 'skipped']);
    const right = tick(t, startPlayer(0), 60_000).state;
    expect(right.phaseIndex).toBe(3);
    expect(repeat(t, right, 61_000).state.phaseIndex).toBe(1);
    expect(previous(t, right, 61_000).state.phaseIndex).toBe(0);
    expect(previous(t, skipped, 61_000).state.phaseIndex).toBe(1);
    const half = skip(t, right, 61_000).state; // left was done
    expect([half.results[1].status, half.results[3].status]).toEqual(['completed', 'skipped']);
  });

  it('+10 s / −10 s adjusts the current phase but never below 1 s', () => {
    const t = timeline();
    let s = adjust(t, startPlayer(0), 0, 10_000);
    expect(remainingMs(t, s, 0)).toBe(20_000);
    s = adjust(t, s, 5000, -60_000);
    expect(remainingMs(t, s, 5000)).toBe(1000);
    s = tick(t, s, 6000).state;
    expect(s.phaseIndex).toBe(1);
    expect(s.adjustMs).toBe(0);
  });

  it('finishes at the end and can end early', () => {
    const t = timeline();
    let s = tick(t, startPlayer(0), 70_000).state;
    s = done(t, s, 80_000).state;
    const end = tick(t, s, 200_000);
    expect(isFinished(end.state)).toBe(true);
    expect(end.events.at(-1)).toEqual({ type: 'finished' });
    expect(end.state.finishedAt).toBe(80_000 + 20_000 + 30_000);
    expect(progress(t, end.state, 300_000)).toBe(1);

    const early = finish(startPlayer(0), 5000);
    expect(isFinished(early)).toBe(true);
    expect(activeMs(early, 99_999)).toBe(5000);
  });
});
