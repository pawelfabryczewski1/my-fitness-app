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

export function createCircuit(name = 'New workout', now = Date.now()): Circuit {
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

/** The block new exercises land in by default: the last main block (created if the workout has none). */
export function defaultTargetBlock(c: Circuit): { circuit: Circuit; blockId: string } {
  const main = [...c.blocks].reverse().find((b) => b.kind === 'main');
  if (main) return { circuit: c, blockId: main.id };
  const block = createBlock('main', { name: 'Block 1' });
  const blocks = orderBlocks([...c.blocks, block]);
  return { circuit: { ...c, blocks }, blockId: block.id };
}

/** Appends library exercises to a block (default: last main block), in the order given. */
export function appendExercises(c: Circuit, list: ExerciseDefaults[], blockId?: string): Circuit {
  const target = blockId && c.blocks.some((b) => b.id === blockId) ? { circuit: c, blockId } : defaultTargetBlock(c);
  const extra = list.map((ex) => createCircuitExercise(ex, addOverrides(c)));
  return { ...target.circuit, blocks: target.circuit.blocks.map((b) => (b.id === target.blockId ? { ...b, exercises: [...b.exercises, ...extra] } : b)) };
}

/** Appends copies (fresh ids, same time/reps/kg/notes) of workout items to a block (default: last main block). */
export function appendItems(c: Circuit, items: CircuitExercise[], blockId?: string): Circuit {
  const target = blockId && c.blocks.some((b) => b.id === blockId) ? { circuit: c, blockId } : defaultTargetBlock(c);
  const copies = items.map((x) => ({ ...x, id: newId() }));
  return { ...target.circuit, blocks: target.circuit.blocks.map((b) => (b.id === target.blockId ? { ...b, exercises: [...b.exercises, ...copies] } : b)) };
}

/** Workout items with these ids, in workout order. */
export function pickItems(c: Circuit, ids: string[]): CircuitExercise[] {
  return c.blocks.flatMap((b) => b.exercises.filter((x) => ids.includes(x.id)));
}

export function removeItems(c: Circuit, ids: string[]): Circuit {
  return { ...c, blocks: c.blocks.map((b) => ({ ...b, exercises: b.exercises.filter((x) => !ids.includes(x.id)) })) };
}

/** Moves the items (keeping their order) to the end of another block. */
export function moveItems(c: Circuit, ids: string[], toBlockId: string): Circuit {
  const items = pickItems(c, ids);
  const without = removeItems(c, ids);
  return { ...without, blocks: without.blocks.map((b) => (b.id === toBlockId ? { ...b, exercises: [...b.exercises, ...items] } : b)) };
}

/** Puts a copy of each item right after the last selected item in its block. */
export function duplicateItems(c: Circuit, ids: string[]): Circuit {
  return {
    ...c,
    blocks: c.blocks.map((b) => {
      const sel = b.exercises.filter((x) => ids.includes(x.id));
      if (!sel.length) return b;
      const last = b.exercises.findIndex((x) => x.id === sel[sel.length - 1].id);
      const copies = sel.map((x) => ({ ...x, id: newId() }));
      return { ...b, exercises: [...b.exercises.slice(0, last + 1), ...copies, ...b.exercises.slice(last + 1)] };
    }),
  };
}
