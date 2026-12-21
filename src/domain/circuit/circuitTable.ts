import type { Block, BlockFormat, BlockKind, Circuit } from '../types';
import { createBlock, newId } from './factory';
import { LEVELS } from './profile';
import type { CircuitFile } from './circuitFile';
import type { Cell } from '../table/xlsx';
import { columnIndex, num, splitHeader, TableError, yes } from '../table/headers';

/** One row per exercise. Workout and block settings repeat on each row; the first filled value wins. */
export const CIRCUIT_COLUMNS = [
  'Workout', 'Folder', 'Tags', 'Difficulty', 'Get ready (s)', 'Rest between blocks (s)', 'Same time for all (s)',
  'Block', 'Block type', 'Format', 'Rounds', 'Rest between exercises (s)', 'Rest between rounds (s)', 'EMOM minutes', 'AMRAP cap (s)',
  'Exercise', 'Time (s)', 'Reps', 'Weight (kg)', 'Per side', 'Notes',
] as const;
export const CIRCUIT_WIDTHS = [18, 14, 16, 13, 10, 12, 12, 14, 11, 12, 8, 12, 12, 9, 10, 30, 8, 7, 9, 8, 24];

const KIND_LABEL: Record<BlockKind, string> = { warmup: 'Warm-up', main: 'Main', cooldown: 'Cool-down' };
const FORMAT_LABEL: Record<BlockFormat['type'], string> = { circuit: 'Circuit', tabata: 'Tabata', emom: 'EMOM', amrap: 'AMRAP', superset: 'Superset', straightSets: 'Straight sets' };

export function circuitsToRows(file: CircuitFile): Cell[][] {
  const rows: Cell[][] = [[...CIRCUIT_COLUMNS]];
  for (const c of file.circuits) {
    const blocks = c.blocks.length ? c.blocks : [];
    for (const b of blocks) {
      const f = b.format ?? { type: 'circuit' as const };
      const blockCells: Cell[] = [
        b.name, KIND_LABEL[b.kind], FORMAT_LABEL[f.type], b.rounds, b.restBetweenExercisesSec, b.restBetweenRoundsSec,
        f.type === 'emom' ? f.minutes : '', f.type === 'amrap' ? f.capSec : '',
      ];
      const head: Cell[] = [c.name, c.folderName ?? '', c.tags.join(', '), c.difficulty ? c.difficulty[0].toUpperCase() + c.difficulty.slice(1) : '', c.getReadySec, c.restBetweenBlocksSec, c.defaultWorkSec ?? ''];
      const items = b.exercises.length ? b.exercises : [null];
      for (const x of items) {
        rows.push([
          ...head, ...blockCells,
          x ? file.exerciseNames[x.exerciseId] ?? x.exerciseId : '',
          x && x.mode === 'time' ? x.durationSec ?? '' : '',
          x && x.mode === 'reps' ? x.reps ?? '' : '',
          x?.weightKg ?? '',
          x ? (x.splitSides ? 'yes' : 'no') : '',
          x?.notes ?? '',
        ]);
      }
    }
  }
  return rows;
}

const kindOf = (s: string): BlockKind => (/warm/i.test(s) ? 'warmup' : /cool/i.test(s) ? 'cooldown' : 'main');
function formatOf(s: string, rounds: number, minutes?: number, cap?: number): BlockFormat {
  const k = s.toLowerCase().replace(/[^a-z]/g, '');
  if (k === 'emom') return { type: 'emom', minuteSec: 60, minutes: minutes ?? 10 };
  if (k === 'amrap') return { type: 'amrap', capSec: cap ?? 600 };
  if (k === 'tabata') return { type: 'tabata' };
  if (k === 'superset') return { type: 'superset' };
  if (k === 'straightsets' || k === 'sets') return { type: 'straightSets', sets: rounds };
  return { type: 'circuit' };
}

/**
 * Builds a workouts file from a sheet. Exercises are matched by name later (planCircuitImport),
 * so here each exercise only gets a name key. Problems are collected with their row numbers.
 */
export function rowsToCircuitFile(rows: string[][], now = new Date()): CircuitFile {
  const { header, body } = splitHeader(rows);
  const col = columnIndex(header, {
    workout: ['Workout', 'Workout name', 'Circuit'], folder: ['Folder'], tags: ['Tags'], difficulty: ['Difficulty', 'Level'],
    getReady: ['Get ready'], restBlocks: ['Rest between blocks'], sameTime: ['Same time for all', 'Default work time'],
    block: ['Block', 'Block name'], kind: ['Block type'], format: ['Format'], rounds: ['Rounds', 'Sets'],
    restEx: ['Rest between exercises', 'Rest'], restRounds: ['Rest between rounds'], emom: ['EMOM minutes'], amrap: ['AMRAP cap'],
    exercise: ['Exercise', 'Exercise name'], time: ['Time', 'Duration', 'Work'], reps: ['Reps'], kg: ['Weight', 'Kg'], perSide: ['Per side', 'Split sides'], notes: ['Notes'],
  });
  const problems: string[] = [];
  if (col.workout < 0) problems.push('Missing a "Workout" column.');
  if (col.exercise < 0) problems.push('Missing an "Exercise" column.');
  if (problems.length) throw new TableError(problems);

  const cell = (r: string[], k: string) => (col[k] >= 0 ? (r[col[k]] ?? '').trim() : '');
  const circuits = new Map<string, Circuit & { folderName?: string }>();
  const blockByKey = new Map<string, Block>();
  const exerciseNames: Record<string, string> = {};
  const ts = now.getTime();

  for (const { row, line } of body) {
    const wName = cell(row, 'workout');
    const exName = cell(row, 'exercise');
    if (!wName) { problems.push(`Row ${line}: the Workout name is empty.`); continue; }
    let c = circuits.get(wName.toLowerCase());
    if (!c) {
      c = { id: newId(), name: wName, tags: [], isFavorite: false, getReadySec: 10, restBetweenBlocksSec: 90, blocks: [], createdAt: ts, updatedAt: ts };
      circuits.set(wName.toLowerCase(), c);
    }
    if (!c.folderName && cell(row, 'folder')) c.folderName = cell(row, 'folder');
    if (!c.tags.length && cell(row, 'tags')) c.tags = cell(row, 'tags').split(/[,;]/).map((s) => s.trim()).filter(Boolean);
    c.difficulty ??= LEVELS.find((l) => cell(row, 'difficulty').toLowerCase().startsWith(l.slice(0, 3)));
    const gr = num(cell(row, 'getReady')); if (gr !== undefined && !c.blocks.length) c.getReadySec = gr;
    const rb = num(cell(row, 'restBlocks')); if (rb !== undefined && !c.blocks.length) c.restBetweenBlocksSec = rb;
    const st = num(cell(row, 'sameTime')); if (st !== undefined && c.defaultWorkSec === undefined) c.defaultWorkSec = st;

    const bName = cell(row, 'block') || 'Block 1';
    const bKey = `${wName.toLowerCase()}\u0000${bName.toLowerCase()}`;
    let b = blockByKey.get(bKey);
    if (!b) {
      const kind = kindOf(cell(row, 'kind'));
      const rounds = Math.max(1, Math.round(num(cell(row, 'rounds')) ?? (kind === 'main' ? 3 : 1)));
      b = {
        ...createBlock(kind, { name: bName }),
        rounds,
        restBetweenExercisesSec: num(cell(row, 'restEx')) ?? (kind === 'main' ? 15 : 0),
        restBetweenRoundsSec: num(cell(row, 'restRounds')) ?? (kind === 'main' ? 60 : 0),
        format: formatOf(cell(row, 'format'), rounds, num(cell(row, 'emom')), num(cell(row, 'amrap'))),
      };
      blockByKey.set(bKey, b);
      c.blocks.push(b);
    }
    if (!exName) continue; // a row with only block settings
    const time = num(cell(row, 'time'));
    const reps = num(cell(row, 'reps'));
    if (time === undefined && reps === undefined && c.defaultWorkSec === undefined) problems.push(`Row ${line}: "${exName}" needs a Time or Reps value.`);
    const key = `name:${exName.toLowerCase()}`;
    exerciseNames[key] = exName;
    const mode = reps !== undefined && time === undefined ? 'reps' : 'time';
    b.exercises.push({
      id: newId(),
      exerciseId: key,
      mode,
      durationSec: mode === 'time' ? time ?? c.defaultWorkSec ?? 40 : undefined,
      reps: mode === 'reps' ? Math.round(reps!) : undefined,
      weightKg: num(cell(row, 'kg')) || undefined,
      splitSides: yes(cell(row, 'perSide')),
      notes: cell(row, 'notes') || undefined,
    });
  }
  if (!circuits.size && !problems.length) problems.push('The sheet has no workout rows.');
  if (problems.length) throw new TableError(problems);
  return { app: 'my-fitness-app', kind: 'circuits', version: 1, exportedAt: now.toISOString(), circuits: [...circuits.values()], exerciseNames };
}

export const CIRCUIT_HELP: Cell[][] = [
  ['How to use this sheet'],
  ['One row per exercise. Rows with the same Workout name make one workout; rows with the same Block name make one block, in the order they appear.'],
  ['Workout and block settings (Get ready, Rounds, rests…) only need to be filled on the first row of that workout or block.'],
  ['Exercise must match a name (or alias) in the app library, e.g. "Push-up", "Kettlebell Swing", "Plank". Unknown names stop the import and are listed.'],
  ['Fill Time (s) for timed exercises or Reps for counted ones. Weight in kg is optional. Per side: yes or no.'],
  ['Block type: Warm-up, Main or Cool-down. Format: Circuit, Tabata, EMOM, AMRAP, Superset or Straight sets.'],
  ['Difficulty: Beginner, Intermediate or Advanced. Leave it empty to let the app estimate it from the exercises.'],
  ['Import never changes existing workouts: it adds copies (a name that already exists gets (2) added).'],
];
