import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { foldersRepo } from '../src/data/repositories';

beforeEach(async () => {
  await db.delete();
  await db.open();
  await ensureSeeded(db);
  await ensurePresetCircuits(db);
});

describe('folders', () => {
  it('rename keeps the workouts inside', async () => {
    const f = (await db.folders.toArray()).find((x) => x.name === 'Ready-made')!;
    await foldersRepo.rename(f.id, '  Core days ');
    expect((await db.folders.get(f.id))!.name).toBe('Core days');
    expect((await db.circuits.where('folderId').equals(f.id).count())).toBe(8);
  });

  it('delete moves workouts to No folder and deletes none', async () => {
    const f = (await db.folders.toArray()).find((x) => x.name === 'Ready-made')!;
    await foldersRepo.remove(f.id);
    expect((await db.folders.get(f.id))!.deletedAt).toBeDefined();
    const cs = await db.circuits.toArray();
    expect(cs).toHaveLength(78);
    expect(cs.filter((c) => c.folderId === undefined)).toHaveLength(8);
    expect(cs.every((c) => !c.deletedAt)).toBe(true);
  });
});
