import { describe, expect, it } from 'vitest';
import { readXlsx, writeXlsx } from '../src/domain/table/xlsx';
import { parseCsv, toCsv } from '../src/domain/table/csv';
import { TableError } from '../src/domain/table/headers';
import { circuitsToRows, rowsToCircuitFile } from '../src/domain/circuit/circuitTable';
import { buildCircuitFile, planCircuitImport } from '../src/domain/circuit/circuitFile';
import { appendExercises, createBlock, createCircuit } from '../src/domain/circuit/factory';
import { exercisesToRows, rowsToLibraryFile, type Lookups } from '../src/domain/exercise/libraryTable';
import { planImport } from '../src/domain/exercise/libraryFile';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { BODY_REGIONS, EQUIPMENT_SEEDS, TYPES } from '../src/data/seed/taxonomy';
import { MUSCLES, type Exercise } from '../src/domain/types';
import { MUSCLE_LABELS } from '../src/ui/labels';

const lib: Exercise[] = EXERCISE_SEEDS.map((e) => ({ ...e, media: [], isFavorite: false, isCustom: false, createdAt: 0, updatedAt: 0 }));
const byId = new Map(lib.map((e) => [e.id, e]));
const lk: Lookups = { regions: BODY_REGIONS, types: TYPES, muscles: MUSCLES.map((m) => ({ key: m, label: MUSCLE_LABELS[m] })), equipment: EQUIPMENT_SEEDS };
const str = (rows: unknown[][]) => rows.map((r) => r.map((c) => (c === null || c === undefined ? '' : String(c))));

describe('xlsx writer and reader', () => {
  it('round-trips text, numbers, booleans, line breaks, accents and blanks', () => {
    const rows = [['Name', 'N', 'B'], ['Łódź & <tags> "q"', 42.5, true], ['a\nb', null, false], ['', '', ''], ['after gap', 1, '']];
    const [s, h] = readXlsx(writeXlsx([{ name: 'Data', rows }, { name: 'How to use', rows: [['hi']] }]));
    expect(s.name).toBe('Data');
    expect(s.rows[1]).toEqual(['Łódź & <tags> "q"', '42.5', 'TRUE']);
    expect(s.rows[2]).toEqual(['a\nb', '', 'FALSE']);
    expect(s.rows[4]).toEqual(['after gap', '1']);
    expect(h.rows).toEqual([['hi']]);
  });
});

describe('csv', () => {
  it('quotes and parses commas, quotes and new lines', () => {
    const rows = [['a', 'b,c', 'say "hi"'], ['line\nbreak', 2, '']];
    expect(parseCsv(toCsv(rows))).toEqual(str(rows));
  });
  it('reads semicolon CSV from Polish Excel', () => {
    expect(parseCsv('Workout;Exercise;Time (s)\r\nLegs;Goblet Squat;40\r\n')).toEqual([['Workout', 'Exercise', 'Time (s)'], ['Legs', 'Goblet Squat', '40']]);
  });
});

describe('workouts as a table', () => {
  const w = (() => {
    let c = { ...createCircuit('Leg Day'), tags: ['Leg day'], defaultWorkSec: undefined };
    c = { ...c, blocks: [createBlock('warmup'), { ...c.blocks[0], name: 'Main', rounds: 2, restBetweenRoundsSec: 120 }] };
    c = appendExercises(c, [byId.get('ex_jumping-jack')!], c.blocks[0].id);
    c = appendExercises(c, [byId.get('ex_goblet-squat')!, byId.get('ex_reverse-lunge')!], c.blocks[1].id);
    c.blocks[1].exercises[0] = { ...c.blocks[1].exercises[0], mode: 'reps', reps: 12, durationSec: undefined, weightKg: 16, notes: 'slow down' };
    return c;
  })();
  const names = new Map([['f1', 'Legs']]);

  it('export → sheet → import gives the same workout', () => {
    const rows = circuitsToRows(buildCircuitFile([{ ...w, folderId: 'f1' }], byId, names));
    const back = rowsToCircuitFile(readXlsx(writeXlsx([{ name: 'Workouts', rows }]))[0].rows);
    const plan = planCircuitImport(back, lib, []);
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    const c = plan.circuits[0];
    expect(c).toMatchObject({ name: 'Leg Day', folderName: 'Legs', tags: ['Leg day'], getReadySec: w.getReadySec });
    expect(c.blocks.map((b) => [b.name, b.kind, b.rounds, b.restBetweenRoundsSec])).toEqual(w.blocks.map((b) => [b.name, b.kind, b.rounds, b.restBetweenRoundsSec]));
    expect(c.blocks[1].exercises.map((x) => [x.exerciseId, x.mode, x.reps ?? x.durationSec, x.weightKg, x.splitSides, x.notes]))
      .toEqual(w.blocks[1].exercises.map((x) => [x.exerciseId, x.mode, x.reps ?? x.durationSec, x.weightKg, x.splitSides, x.notes]));
  });

  it('a hand-made sheet works with aliases, any column order and only first-row settings', () => {
    const rows = [
      ['Exercise', 'Reps', 'Workout', 'Rounds', 'Time (s)', 'Block'],
      ['kb swing', '', 'Quick', '3', '40', 'A'],
      ['Push-up', '10', 'Quick', '', '', 'A'],
      ['farmers walk', '', 'Quick', '', '60', 'B'],
    ];
    const plan = planCircuitImport(rowsToCircuitFile(rows), lib, ['Quick']);
    expect(plan.ok && plan.circuits[0].name).toBe('Quick (2)');
    if (!plan.ok) return;
    expect(plan.circuits[0].blocks.map((b) => b.exercises.map((x) => x.exerciseId))).toEqual([['ex_kettlebell-swing', 'ex_push-up'], ['ex_farmer-carry']]);
    expect(plan.circuits[0].blocks[0].rounds).toBe(3);
  });

  it('unknown exercises are listed and nothing is imported', () => {
    const plan = planCircuitImport(rowsToCircuitFile([['Workout', 'Exercise', 'Time'], ['X', 'Moon walk', '30']]), lib, []);
    expect(plan.ok).toBe(false);
    if (!plan.ok) expect(plan.missing[0].name).toBe('Moon walk');
  });

  it('missing columns or values give row numbers', () => {
    expect(() => rowsToCircuitFile([['Name', 'Thing']])).toThrow(TableError);
    try { rowsToCircuitFile([['Workout', 'Exercise', 'Time'], ['', 'Plank', '30'], ['W', 'Plank', '']]); } catch (e) {
      expect((e as TableError).problems).toEqual(['Row 2: the Workout name is empty.', 'Row 3: "Plank" needs a Time or Reps value.']);
    }
  });
});

describe('library as a table', () => {
  it('lists every exercise with labels', () => {
    const rows = exercisesToRows(lib, lk);
    expect(rows).toHaveLength(lib.length + 1);
    const swing = rows.find((r) => r[1] === 'Kettlebell Swing')!;
    expect(swing[7]).toBe('Kettlebell');
  });

  it('adds a new exercise from a row, updates favourites of built-ins, and reports unknown labels', () => {
    const rows = [
      ['Name', 'Body regions', 'Types', 'Primary muscles', 'Equipment', 'Level', 'Reps', 'Steps', 'Favourite'],
      ['Towel Row', 'Back', 'Strength', 'Lats, Biceps', 'Bodyweight', 'Beginner', '12', 'Loop a towel\nPull', ''],
      ['Kettlebell Swing', '', '', '', '', '', '', '', 'yes'],
    ];
    const file = rowsToLibraryFile(rows, lib, lk, 1000);
    expect(file.customExercises).toHaveLength(1);
    expect(file.customExercises[0]).toMatchObject({ name: 'Towel Row', categoryKeys: ['back', 'strength'], primaryMuscles: ['lats', 'biceps'], defaultMode: 'reps', defaultReps: 12, instructions: ['Loop a towel', 'Pull'], isCustom: true });
    expect(file.favoriteIds).toEqual(['ex_kettlebell-swing']);
    const plan = planImport(file, byId);
    expect(plan.add).toHaveLength(1);
    expect(() => rowsToLibraryFile([['Name', 'Equipment'], ['X', 'Hoverboard']], lib, lk)).toThrow(/Hoverboard/);
  });

  it('a custom exercise exported to a sheet updates in place on import', () => {
    const mine: Exercise = { ...lib[0], id: 'cx_1', name: 'My Move', isCustom: true, updatedAt: 5 };
    const rows = str(exercisesToRows([mine], lk));
    rows[1][1] = 'My Move v2';
    const file = rowsToLibraryFile(rows, [...lib, mine], lk, 10);
    expect(file.customExercises[0]).toMatchObject({ id: 'cx_1', name: 'My Move v2' });
    expect(planImport(file, new Map([...byId, ['cx_1', mine]])).update).toHaveLength(1);
  });
});
