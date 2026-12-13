import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { createBackup, isBackupFile, restoreBackup } from '../src/data/backup';
import { circuitsRepo, exercisesRepo, sessionsRepo } from '../src/data/repositories';
import { createCircuit } from '../src/domain/circuit/factory';

describe('full backup', () => {
  beforeEach(async () => { await db.delete(); await db.open(); await ensureSeeded(db); });

  it('round-trips everything and replaces current data', async () => {
    const c = { ...createCircuit(), name: 'Leg day' };
    await circuitsRepo.save(c);
    await sessionsRepo.save({ id: 's1', circuitId: c.id, circuitSnapshot: c, startedAt: 1, endedAt: 2, activeDurationMs: 60000, endedEarly: false,
      sets: [{ circuitExerciseId: 'x', exerciseId: 'ex_burpee', blockIndex: 0, round: 1, status: 'completed', reps: 10, weightKg: 0 }], createdAt: 1, updatedAt: 1 });
    const copy = (await exercisesRepo.duplicate('ex_plank'))!;
    await exercisesRepo.saveCustom(await exercisesRepo.attachMedia(copy, new Blob([new Uint8Array([9, 8, 7])], { type: 'image/png' }), { type: 'own-upload' }));
    await exercisesRepo.toggleFavorite('ex_burpee');

    const file = JSON.parse(JSON.stringify(await createBackup()));
    expect(isBackupFile(file)).toBe(true);

    await db.delete(); await db.open(); await ensureSeeded(db);
    await circuitsRepo.save({ ...createCircuit(), name: 'Will be replaced' });

    expect(await restoreBackup(file)).toEqual({ circuits: 1, sessions: 1 });
    expect((await db.circuits.toArray()).map((x) => x.name)).toEqual(['Leg day']);
    expect((await db.exercises.get('ex_burpee'))!.isFavorite).toBe(true);
    expect(await db.exercises.get(copy.id)).toBeDefined();
    const m = (await db.media.toArray())[0];
    expect([...new Uint8Array(await m.blob.arrayBuffer())]).toEqual([9, 8, 7]);
    expect(await db.categories.count()).toBeGreaterThan(0);
    await expect(restoreBackup({ app: 'other' })).rejects.toThrow();
  });
});
