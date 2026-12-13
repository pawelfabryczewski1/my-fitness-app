import { describe, expect, it } from 'vitest';
import { byExercise, formatLast, lastPerformance, lastPerformanceMap, monthGrid, totals, weekStart, weekStreak, bestWeight } from '../src/domain/history/stats';
import type { SetLog, WorkoutSession } from '../src/domain/types';

const day = (y: number, m: number, d: number, h = 18) => new Date(y, m - 1, d, h).getTime();
const set = (exerciseId: string, o: Partial<SetLog> = {}): SetLog => ({ circuitExerciseId: 'c', exerciseId, blockIndex: 0, round: 1, status: 'completed', ...o });
const ses = (startedAt: number, sets: SetLog[] = [], o: Partial<WorkoutSession> = {}): WorkoutSession => ({
  id: String(startedAt), circuitId: 'c1', circuitSnapshot: {} as WorkoutSession['circuitSnapshot'], startedAt, endedAt: startedAt + 1, activeDurationMs: 30 * 60000,
  endedEarly: false, sets, createdAt: startedAt, updatedAt: startedAt, ...o,
});

describe('history stats', () => {
  it('weeks start on Monday', () => {
    expect(new Date(weekStart(day(2026, 12, 13))).getDay()).toBe(1); // Sunday 13 Dec → Monday 7 Dec
    expect(new Date(weekStart(day(2026, 12, 13))).getDate()).toBe(7);
    expect(new Date(weekStart(day(2026, 12, 7, 0))).getDate()).toBe(7);
  });
  it('counts a week streak, current week optional', () => {
    const now = day(2026, 12, 13);
    expect(weekStreak([], now)).toBe(0);
    expect(weekStreak([ses(day(2026, 12, 8)), ses(day(2026, 12, 1)), ses(day(2026, 11, 24))], now)).toBe(3);
    // nothing this week yet, last two weeks trained
    expect(weekStreak([ses(day(2026, 12, 1)), ses(day(2026, 11, 24))], now)).toBe(2);
    // gap breaks it
    expect(weekStreak([ses(day(2026, 12, 9)), ses(day(2026, 11, 24))], now)).toBe(1);
  });
  it('totals', () => {
    const s = [ses(day(2026, 12, 8), [set('a', { reps: 10, weightKg: 20 }), set('a', { status: 'skipped' })]), ses(day(2026, 11, 1))];
    expect(totals(s, weekStart(day(2026, 12, 13)))).toEqual({ workouts: 1, activeMin: 30, sets: 1, volumeKg: 200 });
  });
  it('groups sets by exercise', () => {
    const lines = byExercise(ses(1, [set('a'), set('b'), set('a', { status: 'skipped' })]));
    expect(lines.map((l) => [l.exerciseId, l.completed, l.skipped])).toEqual([['a', 1, 1], ['b', 1, 0]]);
  });
  it('finds the last kg and reps, newest session first, ignoring deleted', () => {
    const s = [
      ses(day(2026, 12, 1), [set('sq', { reps: 8, weightKg: 60 })]),
      ses(day(2026, 12, 8), [set('sq', { reps: 10, weightKg: 50 }), set('sq', { reps: 8, weightKg: 55 }), set('sq')]),
      ses(day(2026, 12, 10), [set('sq', { reps: 5, weightKg: 100 })], { deletedAt: 1 }),
    ];
    expect(lastPerformance(s, 'sq')).toMatchObject({ weightKg: 55, reps: 8 });
    expect(lastPerformanceMap(s).get('sq')).toMatchObject({ weightKg: 55 });
    expect(bestWeight(s, 'sq')).toBe(60);
    expect(lastPerformance(s, 'none')).toBeUndefined();
    expect(formatLast({ weightKg: 55, reps: 8, at: 0 })).toBe('55 kg × 8');
    expect(formatLast({ at: 0 })).toBeUndefined();
  });
  it('builds a Monday-first month grid', () => {
    const g = monthGrid(2026, 11); // December 2026 starts on a Tuesday
    expect(g.slice(0, 2)).toEqual([null, 1]);
    expect(g.length % 7).toBe(0);
    expect(g.filter(Boolean).length).toBe(31);
  });
});
