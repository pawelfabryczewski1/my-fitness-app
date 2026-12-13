import { describe, expect, it } from 'vitest';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { createBlock, createCircuit, createCircuitExercise, duplicateCircuit, moveItem, orderBlocks, renumberBlocks } from '../src/domain/circuit/factory';
import { TEMPLATES, circuitFromTemplate } from '../src/domain/templates/templates';
import { estimateBlock, formatDuration, summarizeCircuit } from '../src/domain/summary/summary';
import type { Exercise } from '../src/domain/types';

const all = new Map<string, Exercise>(EXERCISE_SEEDS.map((s) => [s.id, { ...s, isFavorite: false, createdAt: 0, updatedAt: 0 }]));
const lookup = (id: string) => all.get(id);

describe('templates', () => {
  it.each(TEMPLATES.map((t) => [t.name, t] as const))('%s references only existing exercises', (_n, def) => {
    for (const b of def.blocks) for (const it of b.items) expect(all.has(it.id), it.id).toBe(true);
    const c = circuitFromTemplate(def, lookup);
    expect(c.blocks.every((b) => b.exercises.length > 0)).toBe(true);
  });

  it('names warm-up and cool-down blocks', () => {
    const c = circuitFromTemplate(TEMPLATES.find((t) => t.key === 'hiit-40-20')!, lookup);
    expect(c.blocks.map((b) => b.name)).toEqual(['Warm-up', 'Block 1', 'Cool-down']);
  });

  it('Tabata is exactly 4 minutes of work and rest plus get-ready', () => {
    const c = circuitFromTemplate(TEMPLATES.find((t) => t.key === 'tabata')!, lookup);
    // 8 intervals of 20/10 alternating 2 moves = 4 rounds × (20 + 10 + 20) + 3 × 10 = 230 s (no rest after the last).
    expect(estimateBlock(c.blocks[0]).totalSec).toBe(4 * 50 + 3 * 10);
    expect(summarizeCircuit(c, lookup).totalSec).toBe(230 + 10);
  });

  it('AMRAP and EMOM use their time cap', () => {
    const amrap = circuitFromTemplate(TEMPLATES.find((t) => t.key === 'amrap')!, lookup);
    expect(estimateBlock(amrap.blocks[0]).totalSec).toBe(900);
    const emom = circuitFromTemplate(TEMPLATES.find((t) => t.key === 'emom')!, lookup);
    expect(estimateBlock(emom.blocks[0]).totalSec).toBe(720);
  });
});

describe('estimates', () => {
  it('counts unilateral exercises twice and adds rests', () => {
    const b = createBlock('main', { rounds: 2, restBetweenExercisesSec: 10, restBetweenRoundsSec: 60 });
    b.exercises = [
      createCircuitExercise(lookup('ex_push-up')!, { mode: 'time', durationSec: 30 }),
      createCircuitExercise(lookup('ex_bulgarian-split-squat')!, { mode: 'time', durationSec: 30 }),
    ];
    expect(b.exercises[1].splitSides).toBe(true);
    // per round: 30 + (30 + 5 switch + 30) + 10 = 105; 2 rounds + 60 = 270
    expect(estimateBlock(b).totalSec).toBe(270);
  });

  it('summarises muscles and equipment', () => {
    const c = circuitFromTemplate(TEMPLATES.find((t) => t.key === 'classic-circuit')!, lookup);
    const s = summarizeCircuit(c, lookup);
    expect(s.equipmentKeys).toEqual(expect.arrayContaining(['kettlebell', 'dumbbell', 'bench']));
    expect(s.equipmentKeys).not.toContain('bodyweight');
    expect(Math.max(...Object.values(s.muscles))).toBe(1);
    expect(s.exerciseCount).toBe(13);
  });

  it('formats durations', () => {
    expect(formatDuration(45)).toBe('45 s');
    expect(formatDuration(90)).toBe('1:30 min');
    expect(formatDuration(1500)).toBe('25 min');
    expect(formatDuration(3900)).toBe('1 h 5 min');
  });
});

describe('factory helpers', () => {
  it('duplicates with new ids', () => {
    const c = circuitFromTemplate(TEMPLATES[1], lookup);
    const d = duplicateCircuit(c);
    expect(d.id).not.toBe(c.id);
    expect(d.blocks[1].id).not.toBe(c.blocks[1].id);
    expect(d.blocks[1].exercises[0].id).not.toBe(c.blocks[1].exercises[0].id);
    expect(d.name).toBe('HIIT 40/20 (copy)');
  });

  it('keeps warm-up first, cool-down last and renumbers blocks', () => {
    const c = createCircuit();
    const blocks = orderBlocks([createBlock('cooldown'), createBlock('main', { name: 'Block 7' }), createBlock('warmup'), createBlock('main', { name: 'Legs' })]);
    expect(blocks.map((b) => b.kind)).toEqual(['warmup', 'main', 'main', 'cooldown']);
    expect(renumberBlocks(blocks).map((b) => b.name)).toEqual(['Warm-up', 'Block 1', 'Legs', 'Cool-down']);
    expect(c.blocks).toHaveLength(1);
  });

  it('moves items', () => {
    expect(moveItem([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
    expect(moveItem([1, 2, 3], 0, 5)).toEqual([1, 2, 3]);
  });
});
