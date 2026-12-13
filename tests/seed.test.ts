import { describe, expect, it } from 'vitest';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { categoryValue } from '../src/domain/categories';
import { CATEGORY_SEEDS, EQUIPMENT_SEEDS } from '../src/data/seed/taxonomy';
import { MUSCLES } from '../src/domain/types';

const categoryKeys = new Set(CATEGORY_SEEDS.map((c) => c.key));
const equipmentKeys = new Set(EQUIPMENT_SEEDS.map((e) => e.key));
const muscles = new Set<string>(MUSCLES);

describe('seed exercise library', () => {
  it('has at least 150 exercises', () => {
    expect(EXERCISE_SEEDS.length).toBeGreaterThanOrEqual(150);
  });

  it('has unique ids and names', () => {
    expect(new Set(EXERCISE_SEEDS.map((e) => e.id)).size).toBe(EXERCISE_SEEDS.length);
    expect(new Set(EXERCISE_SEEDS.map((e) => e.name.toLowerCase())).size).toBe(EXERCISE_SEEDS.length);
  });

  it.each(EXERCISE_SEEDS.map((e) => [e.name, e] as const))('%s is complete and uses known keys', (_name, ex) => {
    expect(ex.categoryKeys.length).toBeGreaterThan(0);
    for (const k of ex.categoryKeys) expect(categoryKeys, `category ${k}`).toContain(k);
    expect(ex.equipmentKeys.length).toBeGreaterThan(0);
    for (const k of ex.equipmentKeys) expect(equipmentKeys, `equipment ${k}`).toContain(k);
    expect(ex.primaryMuscles.length).toBeGreaterThan(0);
    for (const m of [...ex.primaryMuscles, ...ex.secondaryMuscles]) expect(muscles, `muscle ${m}`).toContain(m);
    expect(ex.instructions.length).toBeGreaterThanOrEqual(3);
    expect(ex.instructions.length).toBeLessThanOrEqual(5);
    expect(ex.formCues.length).toBeGreaterThan(0);
    expect(ex.commonMistakes.length).toBeGreaterThan(0);
    if (ex.defaultMode === 'time') expect(ex.defaultDurationSec).toBeGreaterThan(0);
    else expect(ex.defaultReps).toBeGreaterThan(0);
  });

  it('covers every body region, type and equipment item', () => {
    const usedCats = new Set(EXERCISE_SEEDS.flatMap((e) => e.categoryKeys));
    for (const c of CATEGORY_SEEDS.filter((x) => x.group !== 'muscle')) expect(usedCats, c.key).toContain(c.key);
    const usedMuscles = new Set(EXERCISE_SEEDS.flatMap((e) => [...e.primaryMuscles, ...e.secondaryMuscles]));
    for (const c of CATEGORY_SEEDS.filter((x) => x.group === 'muscle')) expect(usedMuscles, c.key).toContain(categoryValue(c));
    const usedEq = new Set(EXERCISE_SEEDS.flatMap((e) => e.equipmentKeys));
    for (const e of EQUIPMENT_SEEDS) expect(usedEq, e.key).toContain(e.key);
  });
});
