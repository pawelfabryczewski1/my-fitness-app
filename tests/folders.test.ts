import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { circuitsRepo, foldersRepo } from '../src/data/repositories';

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

  it('never makes two folders with the same name', async () => {
    const before = await db.folders.count();
    const a = (await foldersRepo.add('Holiday'))!;
    expect((await foldersRepo.add('  holiday '))!.id).toBe(a.id);
    expect(await db.folders.count()).toBe(before + 1);
    const b = (await foldersRepo.add('Travel'))!;
    expect(await foldersRepo.rename(b.id, 'HOLIDAY')).toBe(false);
    expect((await db.folders.get(b.id))!.name).toBe('Travel');
    expect(await foldersRepo.rename(a.id, 'HOLIDAY')).toBe(true);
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

describe('a workout edited while the app closes', () => {
  it('is brought back at the next start, unless something newer was saved or it was deleted', async () => {
    const kept = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) });
    const c = (await db.circuits.toArray())[0];
    await circuitsRepo.saveOnLeave({ ...c, name: 'Saved in time' });
    expect(kept.size).toBe(0);
    const cutOff = (patch: object) => kept.set('unsaved-workout', JSON.stringify({ ...c, name: 'Cut off', ...patch }));
    cutOff({ updatedAt: Date.now() + 1000 });
    await circuitsRepo.recoverUnsaved();
    expect((await db.circuits.get(c.id))!.name).toBe('Cut off');
    cutOff({ name: 'Too old', updatedAt: 1 });
    await circuitsRepo.recoverUnsaved();
    expect((await db.circuits.get(c.id))!.name).toBe('Cut off');
    await circuitsRepo.remove(c.id);
    cutOff({ name: 'Back from the dead', updatedAt: Date.now() + 9999 });
    await circuitsRepo.recoverUnsaved();
    expect((await db.circuits.get(c.id))!.name).toBe('Cut off');
    expect(kept.size).toBe(0);
    vi.unstubAllGlobals();
  });
});
