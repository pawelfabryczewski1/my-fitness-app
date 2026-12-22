import { describe, expect, it } from 'vitest';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { NO_CRITERIA, recommend, type Criteria, type RecommendInput } from '../src/domain/coach/recommend';
import { createBlock, createCircuit, createCircuitExercise } from '../src/domain/circuit/factory';
import { createJourney } from '../src/domain/journey/journey';
import { doneByWorkout, workoutFacets } from '../src/domain/search/workoutFilters';
import { summarizeCircuit } from '../src/domain/summary/summary';
import type { Circuit, Exercise, WorkoutSession } from '../src/domain/types';

const LIB: Exercise[] = EXERCISE_SEEDS.map((s) => ({ ...s, createdAt: 0, updatedAt: 0, isFavorite: false }));
const exMap = new Map(LIB.map((e) => [e.id, e]));
const workout = (id: string, names: string[], minutes: number): Circuit => ({
  ...createCircuit(id, 0), id, blocks: [createBlock('main', { rounds: 1, restBetweenExercisesSec: 0, exercises: names.map((n) => createCircuitExercise(LIB.find((e) => e.name === n)!, { mode: 'time', durationSec: (minutes * 60) / names.length, splitSides: false })) })],
});
const LEGS = workout('legs', ['Goblet Squat', 'Kettlebell Swing'], 30);
const HIPS = workout('hips', ['Pigeon Stretch', '90/90 Hip Opener'], 15);
const PUSH = workout('push', ['Push-up', 'Bench Dip'], 20);
const TODAY = '2026-12-16';
const at = (d: string) => new Date(`${d}T12:00:00`).getTime();
const done = (c: Circuit, d: string): WorkoutSession => ({
  id: `${c.id}${d}`, createdAt: 0, updatedAt: 0, circuitId: c.id, circuitSnapshot: c, startedAt: at(d), endedAt: at(d), activeDurationMs: 6e5, endedEarly: false,
  sets: c.blocks[0].exercises.map((x) => ({ circuitExerciseId: x.id, exerciseId: x.exerciseId, blockIndex: 0, round: 1, status: 'completed' as const })),
});
const run = (q: Partial<Criteria>, o: Partial<RecommendInput> = {}, circuits = [LEGS, HIPS, PUSH]) => {
  const sessions = o.sessions ?? [];
  const ctx = { exMap, categories: [], folders: [], journeys: [], done: doneByWorkout(sessions) };
  return recommend({
    today: TODAY, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, now: at(TODAY), circuits: new Map(circuits.map((c) => [c.id, c])), journeys: new Map(), schedule: [], sessions, exMap,
    facets: (c) => workoutFacets(c, summarizeCircuit(c, (id) => exMap.get(id)), ctx), available: new Set(['bodyweight', 'bench']), ...o,
  }, { ...NO_CRITERIA, ...q });
};
const ids = (r: ReturnType<typeof run>) => r.map((x) => x.circuit.id);

describe('finding one of your workouts', () => {
  it('matches time, kind, area, goal and equipment, and says why', () => {
    expect(ids(run({ minutes: 20 })).sort()).toEqual(['hips', 'push']);
    expect(ids(run({ categories: ['mobility'] }))).toEqual(['hips']);
    expect(ids(run({ muscles: ['chest'] }))).toEqual(['push']);
    expect(ids(run({ goal: 'mobility' }))).toEqual(['hips']);
    expect(ids(run({ equipment: 'none' }))).toEqual(['hips']);
    expect(ids(run({ equipment: 'mine' })).sort()).toEqual(['hips', 'push']);
    expect(run({ minutes: 20, muscles: ['chest'] })[0].reasons).toEqual(expect.arrayContaining([{ kind: 'time', minutes: 20, have: 20 }, { kind: 'muscle', keys: ['chest'], ok: true }]));
  });
  it('shows the closest ones with what is wrong when nothing fits', () => {
    const [best] = run({ minutes: 10, muscles: ['chest'] });
    expect(best.circuit.id).toBe('push');
    expect(best.misses).toBe(1);
    expect(best.reasons.at(-1)).toMatchObject({ kind: 'miss', of: { kind: 'time', minutes: 20 } });
  });
  it('journeys and history shape the order', () => {
    const journey = { ...createJourney({ name: 'Road', startDate: '2026-12-14', workoutIds: ['push'] }), id: 'j', status: 'active' as const };
    expect(run({}, { journeys: new Map([['j', journey]]) })[0]).toMatchObject({ circuit: { id: 'push' }, journeyId: 'j' });
    const after = run({}, { sessions: [done(LEGS, '2026-12-15')] });
    expect(after.at(-1)!.circuit.id).toBe('legs');
    expect(after.at(-1)!.reasons.some((r) => r.kind === 'overlap')).toBe(true);
    expect(run({}, { sessions: [done(PUSH, TODAY)] }).at(-1)).toMatchObject({ circuit: { id: 'push' }, reasons: expect.arrayContaining([{ kind: 'doneToday' }]) });
  });
  it('is empty without workouts', () => expect(run({}, {}, [])).toEqual([]));
});
