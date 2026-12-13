import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { exercisesRepo } from '../src/data/repositories';
import { exportLibrary, importLibrary } from '../src/data/libraryTransfer';
import { blankExercise, duplicateExercise, lines, rigAnimationId, uploadKind, uploadedAssetId, validateExercise, withRig, withUpload } from '../src/domain/exercise/custom';
import { blobToDataUrl, dataUrlToBlob, planImport, type LibraryFile } from '../src/domain/exercise/libraryFile';

describe('custom exercise helpers', () => {
  it('validates required fields', () => {
    const ex = blankExercise();
    expect(validateExercise(ex)).toEqual(['name', 'categories']);
    expect(validateExercise({ ...ex, name: 'X', categoryKeys: ['core'], defaultMode: 'reps', defaultReps: 0 })).toEqual(['reps']);
    expect(validateExercise({ ...ex, name: 'X', categoryKeys: ['core'] })).toEqual([]);
  });
  it('duplicates into an editable custom copy', () => {
    const src = { ...blankExercise(), id: 'ex_push-up', name: 'Push-up', isCustom: false, isFavorite: true, media: [{ kind: 'rig' as const, animationId: 'push-up' }] };
    const copy = duplicateExercise(src);
    expect(copy.id).not.toBe(src.id);
    expect(copy.isCustom).toBe(true);
    expect(copy.isFavorite).toBe(false);
    expect(copy.basedOnId).toBe('ex_push-up');
    expect(rigAnimationId(copy)).toBe('push-up');
  });
  it('puts uploads first and keeps the rig as fallback', () => {
    const ex = withRig(blankExercise(), 'burpee');
    const up = withUpload(ex, { id: 'm1', mime: 'video/mp4', blob: new Blob(), license: { type: 'own-upload' }, createdAt: 0, updatedAt: 0 });
    expect(up.media[0]).toEqual({ kind: 'video', assetId: 'm1' });
    expect(rigAnimationId(up)).toBe('burpee');
    expect(uploadedAssetId(up)).toBe('m1');
    expect(uploadKind('image/gif')).toBe('gif');
    expect(uploadKind('image/jpeg')).toBe('image');
    expect(uploadKind('application/pdf')).toBeNull();
  });
  it('splits lines', () => expect(lines(' a \n\n b')).toEqual(['a', 'b']));
  it('round-trips blobs through data URLs', async () => {
    const b = new Blob([new Uint8Array([0, 1, 2, 250, 255])], { type: 'image/png' });
    const back = dataUrlToBlob(await blobToDataUrl(b));
    expect(back.type).toBe('image/png');
    expect([...new Uint8Array(await back.arrayBuffer())]).toEqual([0, 1, 2, 250, 255]);
  });
  it('import never overwrites built-ins and only takes newer copies', () => {
    const mine = { ...blankExercise(1000), name: 'Mine', updatedAt: 1000 };
    const builtIn = { ...blankExercise(), id: 'ex_a', isCustom: false };
    const file: LibraryFile = { app: 'my-fitness-app', kind: 'library', version: 1, exportedAt: '', media: [], favoriteIds: ['ex_a', 'ex_gone'],
      customExercises: [{ ...mine, updatedAt: 500 }, { ...builtIn, isCustom: true, name: 'hijack' }, { ...blankExercise(), name: 'New' }] };
    const plan = planImport(file, new Map([[mine.id, mine], [builtIn.id, builtIn]]));
    expect(plan.add.map((e) => e.name)).toEqual(['New']);
    expect(plan.update).toEqual([]);
    expect(plan.skipped).toBe(2);
    expect(plan.favoriteIds).toEqual(['ex_a']);
  });
});

describe('custom exercises in the database', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
    await ensureSeeded(db);
  });

  it('create, duplicate, attach media, delete', async () => {
    const copy = (await exercisesRepo.duplicate('ex_push-up'))!;
    expect((await db.exercises.get('ex_push-up'))!.isCustom).toBe(false);
    const withVideo = await exercisesRepo.attachMedia(copy, new Blob(['x'], { type: 'video/mp4' }), { type: 'own-upload' });
    await exercisesRepo.saveCustom({ ...withVideo, name: '  My push-up ' });
    const saved = (await db.exercises.get(copy.id))!;
    expect(saved.name).toBe('My push-up');
    expect(await db.media.count()).toBe(1);
    await expect(exercisesRepo.saveCustom({ ...(await db.exercises.get('ex_push-up'))! })).rejects.toThrow();
    await exercisesRepo.remove(copy.id);
    expect((await db.exercises.get(copy.id))!.deletedAt).toBeTypeOf('number');
    expect(await db.media.count()).toBe(0);
    await exercisesRepo.remove('ex_push-up');
    expect((await db.exercises.get('ex_push-up'))!.deletedAt).toBeUndefined();
  });

  it('re-seeding keeps custom exercises', async () => {
    const copy = (await exercisesRepo.duplicate('ex_burpee'))!;
    await db.settings.update('settings', { seedVersion: 0 });
    await ensureSeeded(db);
    expect(await db.exercises.get(copy.id)).toBeDefined();
  });

  it('export then import into an empty phone', async () => {
    const copy = (await exercisesRepo.duplicate('ex_burpee'))!;
    const img = await exercisesRepo.attachMedia(copy, new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }), { type: 'CC0' });
    await exercisesRepo.saveCustom(img);
    await exercisesRepo.toggleFavorite('ex_plank');
    const { file, count } = await exportLibrary();
    expect(count).toBe(1);
    const json = JSON.parse(JSON.stringify(file));

    await db.delete();
    await db.open();
    await ensureSeeded(db);
    const r = await importLibrary(json);
    expect(r).toEqual({ added: 1, updated: 0, favorites: 1 });
    const back = (await db.exercises.get(copy.id))!;
    const asset = (await db.media.get(uploadedAssetId(back)!))!;
    expect(asset.license.type).toBe('CC0');
    expect((await db.exercises.get('ex_plank'))!.isFavorite).toBe(true);
    await expect(importLibrary({ hello: 1 })).rejects.toThrow();
  });
});
