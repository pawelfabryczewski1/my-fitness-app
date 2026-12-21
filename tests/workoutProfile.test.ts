import { describe, expect, it } from 'vitest';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { buildCircuitFile, planCircuitImport } from '../src/domain/circuit/circuitFile';
import { circuitsToRows, rowsToCircuitFile } from '../src/domain/circuit/circuitTable';
import { createBlock, createCircuit, createCircuitExercise, duplicateCircuit } from '../src/domain/circuit/factory';
import { estimateLevel, workoutCategory, workoutLevel } from '../src/domain/circuit/profile';
import type { Circuit, Difficulty, Exercise } from '../src/domain/types';

const LIB: Exercise[] = EXERCISE_SEEDS.map((s) => ({ ...s, createdAt: 0, updatedAt: 0, isFavorite: false }));
const exMap = new Map(LIB.map((e) => [e.id, e]));
const of = (d: Difficulty) => LIB.filter((e) => e.difficulty === d && !e.categoryKeys.includes('warmup'));
const workout = (list: Exercise[], o: Partial<Circuit> = {}): Circuit => ({ ...createCircuit('W'), blocks: [createBlock('main', { exercises: list.map((e) => createCircuitExercise(e)) })], ...o });
const [b, i, a] = [of('beginner'), of('intermediate'), of('advanced')];

describe('workout difficulty', () => {
  it('is estimated from the main exercises', () => {
    expect(estimateLevel(workout(b.slice(0, 4)), exMap)).toBe('beginner');
    expect(estimateLevel(workout([...b.slice(0, 2), ...i.slice(0, 2)]), exMap)).toBe('intermediate');
    expect(estimateLevel(workout([...b.slice(0, 2), a[0]]), exMap)).toBe('advanced');
    expect(estimateLevel(workout([]), exMap)).toBeUndefined();
    const warmup = { ...workout(b.slice(0, 2)) };
    warmup.blocks = [createBlock('warmup', { exercises: a.slice(0, 3).map((e) => createCircuitExercise(e)) }), ...warmup.blocks];
    expect(estimateLevel(warmup, exMap)).toBe('beginner');
  });
  it('your own choice wins, and nonsense from a file does not', () => {
    expect(workoutLevel(workout(b.slice(0, 3), { difficulty: 'advanced' }), exMap)).toBe('advanced');
    expect(workoutLevel(workout(b.slice(0, 3), { difficulty: 'extreme' as Difficulty }), exMap)).toBe('beginner');
  });
  it('survives duplicating, sharing and the spreadsheet', () => {
    const c = workout(b.slice(0, 2), { difficulty: 'advanced' });
    expect(duplicateCircuit(c).difficulty).toBe('advanced');
    const file = buildCircuitFile([c], exMap, new Map());
    const plan = planCircuitImport(file, LIB, []);
    expect(plan.ok && plan.circuits[0].difficulty).toBe('advanced');
    const rows = (list: Circuit[]) => circuitsToRows(buildCircuitFile(list, exMap, new Map())).map((r) => r.map(String));
    expect(rowsToCircuitFile(rows([c])).circuits[0].difficulty).toBe('advanced');
    expect(rowsToCircuitFile(rows([workout(b.slice(0, 2))])).circuits[0].difficulty).toBeUndefined();
  });
});

describe('workout category', () => {
  const byName = (n: string) => LIB.find((e) => e.name === n)!;
  it('names the area, Full body or Mobility', () => {
    expect(workoutCategory(workout(LIB.filter((e) => e.categoryKeys.includes('stretches')).slice(0, 4)), exMap)).toBe('Mobility');
    expect(workoutCategory(workout([byName('Plank')]), exMap)).toContain('Core');
    expect(workoutCategory(workout([]), exMap)).toBeUndefined();
  });
});
