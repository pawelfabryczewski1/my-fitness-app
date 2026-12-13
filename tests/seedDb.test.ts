import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { FitnessDB } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';

describe('ensureSeeded', () => {
  it('seeds once and keeps user changes on re-run', async () => {
    const db = new FitnessDB('test-seed');
    await ensureSeeded(db);
    expect(await db.exercises.count()).toBe(EXERCISE_SEEDS.length);
    const kb = await db.equipment.where('key').equals('kettlebell').first();
    await db.equipment.update(kb!.id, { available: false });
    await db.exercises.update(EXERCISE_SEEDS[0].id, { isFavorite: true });

    // force a re-seed as if SEED_VERSION had been bumped
    await db.settings.update('settings', { seedVersion: 0 });
    await ensureSeeded(db);

    expect((await db.equipment.where('key').equals('kettlebell').first())!.available).toBe(false);
    expect((await db.exercises.get(EXERCISE_SEEDS[0].id))!.isFavorite).toBe(true);
    expect(await db.exercises.count()).toBe(EXERCISE_SEEDS.length);
    db.close();
  });
});
