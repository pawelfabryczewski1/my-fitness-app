import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { categoriesRepo } from '../src/data/repositories';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { addOverrides, applyDefaultWork, createCircuitExercise } from '../src/domain/circuit/factory';
import { circuitFromTemplate, TEMPLATES } from '../src/domain/templates/templates';
import { MUSCLES } from '../src/domain/types';
import { categoryValue } from '../src/domain/categories';

describe('editable lists', () => {
  beforeEach(async () => { await db.delete(); await db.open(); await ensureSeeded(db); });

  it('seeds HIIT and every muscle as a list item', async () => {
    expect(await db.categories.where('key').equals('hiit').first()).toMatchObject({ group: 'type', label: 'HIIT' });
    expect(await db.categories.where('group').equals('muscle').count()).toBe(MUSCLES.length);
    expect(EXERCISE_SEEDS.find((e) => e.id === 'ex_burpee')!.categoryKeys).toContain('hiit');
    expect(EXERCISE_SEEDS.find((e) => e.id === 'ex_barbell-bench-press')!.categoryKeys).not.toContain('hiit');
  });

  it('adds, renames and removes only custom items', async () => {
    const c = (await categoriesRepo.add('muscle', 'Rotator cuff'))!;
    expect(categoryValue(c)).toBe('rotatorCuff');
    await categoriesRepo.rename(c.id, 'Rotator cuff muscles');
    expect((await db.categories.get(c.id))!.label).toBe('Rotator cuff muscles');
    await categoriesRepo.remove(c.id);
    expect((await db.categories.get(c.id))!.deletedAt).toBeTypeOf('number');
    await categoriesRepo.remove('cat_hiit');
    expect((await db.categories.get('cat_hiit'))!.deletedAt).toBeUndefined();
  });

  it('upgrades an old install (seed v1) without losing renamed items', async () => {
    await db.categories.update('cat_chest', { label: 'Pecs' });
    await db.categories.delete('cat_hiit');
    await db.settings.update('settings', { seedVersion: 1 });
    await ensureSeeded(db);
    expect((await db.categories.get('cat_chest'))!.label).toBe('Pecs');
    expect(await db.categories.where('key').equals('hiit').count()).toBe(1);
  });
});

describe('same time for all exercises', () => {
  it('sets every timed exercise and leaves reps alone; new ones are timed', () => {
    const c = circuitFromTemplate(TEMPLATES.find((x) => x.key === 'supersets') ?? TEMPLATES[0], (id) => EXERCISE_SEEDS.find((e) => e.id === id));
    const all = (x: typeof c) => x.blocks.flatMap((b) => b.exercises);
    const before = all(c);
    const after = applyDefaultWork(c, 45);
    expect(after.defaultWorkSec).toBe(45);
    all(after).forEach((x, i) => {
      if (x.mode === 'time') expect(x.durationSec).toBe(45);
      else expect(x).toEqual(before[i]);
    });
    const added = createCircuitExercise(EXERCISE_SEEDS.find((e) => e.id === 'ex_barbell-bench-press')!, addOverrides(after));
    expect(added).toMatchObject({ mode: 'time', durationSec: 45, reps: undefined });
    expect(applyDefaultWork(after, undefined).defaultWorkSec).toBeUndefined();
    expect(addOverrides({})).toEqual({});
  });
});
