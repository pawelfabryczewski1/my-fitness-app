import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { exportCircuits, importCircuits, MissingExercisesError } from '../src/data/circuitTransfer';
import { blankExercise } from '../src/domain/exercise/custom';

beforeEach(async () => {
  await db.delete();
  await db.open();
  await ensureSeeded(db);
  await ensurePresetCircuits(db);
});

describe('workouts export / import', () => {
  it('round-trips: imported copies get new ids, unique names and their folder', async () => {
    const { file, count } = await exportCircuits();
    expect(count).toBe(78);
    const before = await db.circuits.count();
    const r = await importCircuits(JSON.parse(JSON.stringify(file)));
    expect(r.added).toBe(78);
    expect(r.names).toContain('ABS-01 (2)');
    const all = await db.circuits.toArray();
    expect(all).toHaveLength(before + 78);
    expect(new Set(all.map((c) => c.id)).size).toBe(all.length);
    expect(await db.folders.count()).toBe(8); // reused "Ready-made", "Journey workouts", "Mobility sets", "Strength sets", "Road to a Stronger Goal Kick", "Speed & Power", "Hip Mobility" and "Daily & Game Day"
  });

  it('exports only the chosen workouts and skips drafts', async () => {
    const abs = (await db.circuits.toArray()).find((c) => c.name === 'ABS-01')!;
    await db.circuits.update(abs.id, { isDraft: true });
    const { count } = await exportCircuits();
    expect(count).toBe(77);
    const mix = (await db.circuits.toArray()).find((c) => c.name === 'MIX-01')!;
    expect((await exportCircuits([mix.id])).count).toBe(1);
  });

  it('rejects the whole file and names the missing exercise and workout', async () => {
    const custom = { ...blankExercise(), name: 'My Special Crunch' };
    await db.exercises.add(custom);
    const c = (await db.circuits.toArray()).find((x) => x.name === 'ABS-02')!;
    c.blocks[0].exercises[0].exerciseId = custom.id;
    await db.circuits.put(c);
    const { file } = await exportCircuits();
    await db.exercises.delete(custom.id); // the other phone does not have it
    const before = await db.circuits.count();
    const err = await importCircuits(file).catch((e) => e);
    expect(err).toBeInstanceOf(MissingExercisesError);
    expect(err.missing).toEqual([{ name: 'My Special Crunch', circuits: ['ABS-02'] }]);
    expect(await db.circuits.count()).toBe(before);
  });

  it('matches a custom exercise by name when the id differs', async () => {
    const custom = { ...blankExercise(), name: 'My Special Crunch' };
    await db.exercises.add(custom);
    const c = (await db.circuits.toArray()).find((x) => x.name === 'ABS-02')!;
    c.blocks[0].exercises[0].exerciseId = custom.id;
    await db.circuits.put(c);
    const { file } = await exportCircuits([c.id]);
    await db.exercises.delete(custom.id);
    const again = { ...blankExercise(), name: 'my special crunch' };
    await db.exercises.add(again);
    await importCircuits(file);
    const imported = (await db.circuits.toArray()).find((x) => x.name === 'ABS-02 (2)')!;
    expect(imported.blocks[0].exercises[0].exerciseId).toBe(again.id);
  });

  it('rejects other files', async () => {
    await expect(importCircuits({ app: 'my-fitness-app', kind: 'library' })).rejects.toThrow('not a circuits file');
  });
});
