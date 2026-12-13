import { ulid } from 'ulid';
import type { Block, BlockKind, Circuit, CircuitExercise, Exercise } from '../types';

export type ExerciseDefaults = Pick<Exercise, 'id' | 'defaultMode' | 'defaultDurationSec' | 'defaultReps' | 'isUnilateral'>;

export const newId = () => ulid();

export const BLOCK_NAMES: Record<BlockKind, string> = { warmup: 'Warm-up', main: 'Block', cooldown: 'Cool-down' };

export function createCircuitExercise(ex: ExerciseDefaults, overrides: Partial<CircuitExercise> = {}): CircuitExercise {
  const mode = overrides.mode ?? ex.defaultMode;
  return {
    id: newId(),
    exerciseId: ex.id,
    mode,
    durationSec: mode === 'time' ? (overrides.durationSec ?? ex.defaultDurationSec ?? 40) : undefined,
    reps: mode === 'reps' ? (overrides.reps ?? ex.defaultReps ?? 10) : undefined,
    weightKg: overrides.weightKg,
    splitSides: overrides.splitSides ?? ex.isUnilateral,
    notes: overrides.notes,
  };
}

export function createBlock(kind: BlockKind, overrides: Partial<Block> = {}): Block {
  const base: Block =
    kind === 'main'
      ? { id: newId(), name: 'Block 1', kind, rounds: 3, restBetweenExercisesSec: 15, restBetweenRoundsSec: 60, format: { type: 'circuit' }, exercises: [] }
      : { id: newId(), name: BLOCK_NAMES[kind], kind, rounds: 1, restBetweenExercisesSec: 0, restBetweenRoundsSec: 0, format: { type: 'circuit' }, exercises: [] };
  const defined = Object.fromEntries(Object.entries(overrides).filter(([, v]) => v !== undefined)) as Partial<Block>;
  return { ...base, ...defined };
}

export function createCircuit(name = 'New circuit', now = Date.now()): Circuit {
  return {
    id: newId(),
    name,
    tags: [],
    isFavorite: false,
    getReadySec: 10,
    restBetweenBlocksSec: 90,
    blocks: [createBlock('main')],
    createdAt: now,
    updatedAt: now,
  };
}

/** Deep copy with fresh ids, e.g. for "Duplicate". */
export function duplicateCircuit(c: Circuit, now = Date.now()): Circuit {
  return {
    ...structuredClone(c),
    id: newId(),
    name: `${c.name} (copy)`,
    isFavorite: false,
    createdAt: now,
    updatedAt: now,
    deletedAt: undefined,
    blocks: c.blocks.map((b) => ({ ...structuredClone(b), id: newId(), exercises: b.exercises.map((x) => ({ ...x, id: newId() })) })),
  };
}

/** Renumbers main blocks "Block 1", "Block 2"... unless the user renamed them. */
export function renumberBlocks(blocks: Block[]): Block[] {
  let n = 0;
  return blocks.map((b) => {
    if (b.kind !== 'main') return b;
    n += 1;
    return /^Block \d+$/.test(b.name) ? { ...b, name: `Block ${n}` } : b;
  });
}

/** Keeps warm-up first and cool-down last. */
export function orderBlocks(blocks: Block[]): Block[] {
  const rank = (b: Block) => (b.kind === 'warmup' ? 0 : b.kind === 'cooldown' ? 2 : 1);
  return [...blocks].sort((a, b) => rank(a) - rank(b));
}

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

/** Set one work time for every timed exercise in the circuit (undefined turns it off and leaves times as they are). */
export function applyDefaultWork(c: Circuit, sec: number | undefined): Circuit {
  if (sec === undefined) return { ...c, defaultWorkSec: undefined };
  return {
    ...c,
    defaultWorkSec: sec,
    blocks: c.blocks.map((b) => ({ ...b, exercises: b.exercises.map((x) => (x.mode === 'time' ? { ...x, durationSec: sec } : x)) })),
  };
}

/** Overrides for an exercise added to this circuit. */
export const addOverrides = (c: Pick<Circuit, 'defaultWorkSec'>): Partial<CircuitExercise> =>
  c.defaultWorkSec ? { mode: 'time', durationSec: c.defaultWorkSec } : {};
