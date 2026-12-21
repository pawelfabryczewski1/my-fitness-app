import { describe, expect, it } from 'vitest';
import { axisTicks, exerciseHistories, formatBest, formatGain } from '../src/domain/history/records';
import type { SetLog, WorkoutSession } from '../src/domain/types';

const set = (exerciseId: string, o: Partial<SetLog> = {}): SetLog => ({ circuitExerciseId: 'c', exerciseId, blockIndex: 0, round: 1, status: 'completed', ...o });
const ses = (day: number, sets: SetLog[], o: Partial<WorkoutSession> = {}): WorkoutSession => {
  const at = new Date(2026, 11, day, 18).getTime();
  return { id: `s${day}`, circuitId: 'c1', circuitSnapshot: {} as WorkoutSession['circuitSnapshot'], startedAt: at, endedAt: at + 1, activeDurationMs: 1, endedEarly: false, sets, createdAt: at, updatedAt: at, ...o };
};
const of = (sessions: WorkoutSession[], id = 'a') => exerciseHistories(sessions).get(id)!;

describe('personal records', () => {
  it('takes the heaviest completed set per workout, oldest first', () => {
    const h = of([
      ses(10, [set('a', { weightKg: 22.5, reps: 8 }), set('a', { weightKg: 40, reps: 1, status: 'skipped' })]),
      ses(3, [set('a', { weightKg: 20, reps: 8 }), set('a', { weightKg: 15, reps: 15 })]),
      ses(12, [set('a', { weightKg: 50 })], { deletedAt: 1 }),
    ]);
    expect(h.kind).toBe('weight');
    expect(h.points.map((p) => p.value)).toEqual([20, 22.5]);
    expect(h.record.sessionId).toBe('s10');
    expect(formatBest(h.kind, h.record)).toBe('22.5 kg × 8');
    expect(formatGain(h)).toBe('+2.5 kg');
  });
  it('keeps the date a record was first reached; more reps at the same weight is a new one', () => {
    const w = (reps: number) => [set('a', { weightKg: 20, reps })];
    expect(of([ses(1, w(8)), ses(5, w(8))]).record.sessionId).toBe('s1');
    const h = of([ses(1, w(8)), ses(5, w(10)), ses(8, w(9))]);
    expect(h.record.sessionId).toBe('s5');
    expect(formatGain(h)).toBe('+2 reps');
    expect(formatGain(of([ses(1, w(8)), ses(5, w(9))]))).toBe('+1 rep');
  });
  it('falls back to reps, then time', () => {
    const reps = of([ses(1, [set('a', { reps: 12, actualDurationMs: 90000 })])]);
    expect([reps.kind, formatBest(reps.kind, reps.record), formatGain(reps)]).toEqual(['reps', '12 reps', undefined]);
    const time = of([ses(1, [set('a', { actualDurationMs: 30000 })]), ses(2, [set('a', { actualDurationMs: 75000 })])]);
    expect([time.kind, formatBest(time.kind, time.record), formatGain(time)]).toEqual(['time', '1:15 min', '+45 s']);
  });
  it('a few ms more is not a new record', () => {
    const h = of([ses(1, [set('a', { actualDurationMs: 30010 })]), ses(2, [set('a', { actualDurationMs: 30200 })])]);
    expect([h.record.sessionId, formatGain(h)]).toEqual(['s1', undefined]);
  });
  it('once weights are logged, workouts without one leave no point', () => {
    expect(of([ses(1, [set('a', { reps: 12 })]), ses(2, [set('a', { reps: 8, weightKg: 10 })])]).points).toHaveLength(1);
    expect(exerciseHistories([ses(1, [set('a', { status: 'skipped', reps: 5 }), set('b')])]).size).toBe(0);
  });
  it('axis values are round and cover the data', () => {
    expect(axisTicks([20, 27.5])).toEqual([20, 22, 24, 26, 28]);
    for (const v of [[20], [0.5, 1], [100, 142.5], [8, 9], [3, 200]]) {
      const ticks = axisTicks(v);
      expect(ticks[0]).toBeLessThanOrEqual(Math.min(...v));
      expect(ticks.at(-1)).toBeGreaterThanOrEqual(Math.max(...v));
      expect(ticks.length).toBeLessThanOrEqual(6);
    }
  });
});
