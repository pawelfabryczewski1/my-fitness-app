import { describe, expect, it } from 'vitest';
import { appendExercises, appendItems, createBlock, createCircuit, duplicateItems, moveItems, pickItems, removeItems } from '../src/domain/circuit/factory';
import type { Circuit } from '../src/domain/types';

const ex = (id: string, mode: 'time' | 'reps' = 'time') => ({ id, defaultMode: mode, defaultDurationSec: 30, defaultReps: 12, isUnilateral: false });
const names = (c: Circuit, i = 0) => c.blocks[i].exercises.map((x) => x.exerciseId);

describe('multi-select: add many to a workout', () => {
  it('appends in the order picked to the last main block', () => {
    const c = appendExercises(createCircuit(), [ex('b'), ex('a'), ex('c')]);
    expect(names(c)).toEqual(['b', 'a', 'c']);
  });
  it('uses the chosen block, and the workout default time', () => {
    const base = { ...createCircuit(), defaultWorkSec: 45 };
    const two = { ...base, blocks: [...base.blocks, createBlock('main', { name: 'Block 2' })] };
    const c = appendExercises(two, [ex('a', 'reps')], two.blocks[0].id);
    expect(names(c, 0)).toEqual(['a']);
    expect(c.blocks[0].exercises[0]).toMatchObject({ mode: 'time', durationSec: 45 });
    expect(names(c, 1)).toEqual([]);
  });
  it('creates a main block when the workout only has warm-up', () => {
    const c = appendExercises({ ...createCircuit(), blocks: [createBlock('warmup')] }, [ex('a')]);
    expect(c.blocks.map((b) => b.kind)).toEqual(['warmup', 'main']);
    expect(names(c, 1)).toEqual(['a']);
  });
});

describe('multi-select inside a workout', () => {
  const base = appendExercises(createCircuit(), [ex('a'), ex('b'), ex('c'), ex('d')]);
  const id = (n: number) => base.blocks[0].exercises[n].id;
  it('removes the selected', () => {
    expect(names(removeItems(base, [id(1), id(3)]))).toEqual(['a', 'c']);
  });
  it('duplicates the selected after the last selected one', () => {
    const c = duplicateItems(base, [id(0), id(1)]);
    expect(names(c)).toEqual(['a', 'b', 'a', 'b', 'c', 'd']);
    expect(new Set(c.blocks[0].exercises.map((x) => x.id)).size).toBe(6);
  });
  it('moves the selected to another block, keeping order', () => {
    const two = { ...base, blocks: [...base.blocks, createBlock('main', { name: 'Block 2' })] };
    const c = moveItems(two, [id(2), id(0)], two.blocks[1].id);
    expect(names(c, 0)).toEqual(['b', 'd']);
    expect(names(c, 1)).toEqual(['a', 'c']);
  });
  it('copies to another workout with fresh ids and the same settings', () => {
    const items = pickItems(base, [id(1)]).map((x) => ({ ...x, reps: 20, mode: 'reps' as const }));
    const other = appendItems(createCircuit(), items);
    expect(other.blocks[0].exercises[0]).toMatchObject({ exerciseId: 'b', reps: 20 });
    expect(other.blocks[0].exercises[0].id).not.toBe(id(1));
  });
});
