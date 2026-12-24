import 'fake-indexeddb/auto';
import { existsSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { MEDIA_ADDRESS } from '../src/data/mediaAddress';
import { crossOriginFor } from '../src/data/mediaBase';
import { db } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { BUILTIN_EXERCISE_MEDIA } from '../src/data/seed/exerciseMedia';
import { createBackup, restoreBackup } from '../src/data/backup';
import { exerciseMediaRepo, visualsFor } from '../src/data/exerciseMedia';
import {
  availableKinds, buildExerciseIndex, fitWithin, matchExercise, mergeVisuals, normalizePriority, parseMediaFileName, pickVisual, planImport, slugify, summarize,
} from '../src/domain/media/exerciseMedia';

const EXS = [
  { id: 'ex_barbell-cossack-squat', name: 'Barbell Cossack Squat', aliases: [] },
  { id: 'ex_90-90-hip-switch', name: '90/90 Hip Switch', aliases: ['Hip switches'] },
  { id: 'ex_kb-swing', name: 'Kettlebell Swing', aliases: ['Swing'] },
  { id: 'ex_db-swing', name: 'Dumbbell Swing', aliases: ['Swing'] },
  { id: 'ex_gone', name: 'Gone', aliases: [], deletedAt: 1 },
];

describe('picking the visual', () => {
  it('shows the chosen kind when the exercise has it', () => {
    expect(pickVisual('illustration', ['video', 'illustration', 'animation'])).toBe('illustration');
    expect(pickVisual('animation', ['video', 'illustration', 'animation'])).toBe('animation');
  });
  it('falls back along the priority when the chosen kind is missing', () => {
    expect(pickVisual('video', ['illustration', 'animation'])).toBe('illustration');
    expect(pickVisual('illustration', ['animation'])).toBe('animation');
  });
  it('auto follows the priority, the exercise default, and a custom order', () => {
    expect(pickVisual('auto', ['video', 'illustration', 'animation'])).toBe('video');
    expect(pickVisual(undefined, ['illustration', 'animation'])).toBe('illustration');
    expect(pickVisual('auto', ['video', 'illustration', 'animation'], undefined, 'illustration')).toBe('illustration');
    expect(pickVisual('auto', ['video', 'illustration', 'animation'], ['animation', 'video'])).toBe('animation');
    // an explicit choice beats the exercise default
    expect(pickVisual('video', ['video', 'illustration', 'animation'], undefined, 'illustration')).toBe('video');
  });
  it('never leaves the area empty', () => {
    expect(availableKinds(undefined)).toEqual(['animation']);
    expect(availableKinds({ video: { src: { kind: 'builtin', url: 'x' } } }, new Set(['video']))).toEqual(['animation']);
    expect(pickVisual('video', availableKinds({}))).toBe('animation');
  });
  it('completes a partial or odd priority list', () => {
    expect(normalizePriority(['animation'])).toEqual(['animation', 'video', 'illustration']);
    expect(normalizePriority(['video', 'video'])).toEqual(['video', 'illustration', 'animation']);
    expect(normalizePriority(undefined)).toEqual(['video', 'illustration', 'animation']);
  });
});

describe('merging shipped media with uploads', () => {
  const builtin = { video: { file: 'a/a-demo.mp4', w: 1280, h: 720, ms: 5000 }, illustration: { file: 'a/a-illustration.webp', w: 1920, h: 1080 } };
  it('uses shipped files under the base path', () => {
    const v = mergeVisuals(builtin, undefined, '/app/exercise-media/');
    expect(v.video?.src).toEqual({ kind: 'builtin', url: '/app/exercise-media/a/a-demo.mp4' });
    expect(v.illustration?.width).toBe(1920);
  });
  it('an upload replaces the shipped file; a removed shipped file is hidden', () => {
    const v = mergeVisuals(builtin, { id: 'x', videoAssetId: 'm1', hiddenBuiltin: ['illustration'], preferred: 'video', createdAt: 0, updatedAt: 0 }, '/');
    expect(v.video?.src).toEqual({ kind: 'asset', assetId: 'm1' });
    expect(v.illustration).toBeUndefined();
    expect(v.preferred).toBe('video');
  });
});

describe('file names and matching', () => {
  it('reads the naming convention', () => {
    expect(parseMediaFileName('Barbell_Cossack_Squat_Illustration.png')).toEqual({ base: 'Barbell_Cossack_Squat', kind: 'illustration' });
    expect(parseMediaFileName('folder/Barbell_Cossack_Squat_Demo.mp4')).toEqual({ base: 'Barbell_Cossack_Squat', kind: 'video' });
    expect(parseMediaFileName('Cat-Cow.JPG')).toEqual({ base: 'Cat-Cow', kind: 'illustration' });
    expect(parseMediaFileName('notes_Info.md').kind).toBeNull();
  });
  it('slugs like the seed ids', () => {
    expect(slugify('90/90 Hip Switch')).toBe('90-90-hip-switch');
    expect(slugify("Farmer's Walk")).toBe('farmers-walk');
  });
  it('matches by id, then name, then alias, and never guesses between several', () => {
    const idx = buildExerciseIndex(EXS);
    expect(matchExercise('90-90_Hip_Switch', idx)).toEqual({ status: 'matched', exerciseId: 'ex_90-90-hip-switch', by: 'id' });
    expect(matchExercise('Kettlebell_Swing', idx)).toMatchObject({ status: 'matched', exerciseId: 'ex_kb-swing' });
    expect(matchExercise('Hip switches', idx)).toEqual({ status: 'matched', exerciseId: 'ex_90-90-hip-switch', by: 'alias' });
    expect(matchExercise('Swing', idx)).toEqual({ status: 'ambiguous', candidates: ['ex_kb-swing', 'ex_db-swing'] });
    expect(matchExercise('Gone', idx)).toEqual({ status: 'unmatched' });
    expect(matchExercise('Moon Walk', idx)).toEqual({ status: 'unmatched' });
  });
  it('plans a bulk import with duplicates flagged', () => {
    const plan = planImport([
      { fileName: 'Barbell_Cossack_Squat_Illustration.png', size: 10 },
      { fileName: 'Barbell_Cossack_Squat_Demo.mp4', size: 20 },
      { fileName: 'barbell-cossack-squat.jpg', size: 30 }, // same exercise + kind again
      { fileName: 'Barbell_Cossack_Squat_Demo.mp4', size: 20 }, // same file twice
      { fileName: 'Swing_Demo.mp4', size: 5 },
      { fileName: 'readme.txt', size: 1 },
    ], EXS);
    expect(plan.map((p) => p.match.status)).toEqual(['matched', 'matched', 'matched', 'matched', 'ambiguous', 'unmatched']);
    expect(plan.map((p) => p.duplicateOf)).toEqual([undefined, undefined, 'Barbell_Cossack_Squat_Illustration.png', 'Barbell_Cossack_Squat_Demo.mp4', undefined, undefined]);
    expect(plan[5].kind).toBeNull();
  });
  it('summarises an import', () => {
    expect(summarize([
      { outcome: 'imported', autoMatched: true }, { outcome: 'imported', autoMatched: false }, { outcome: 'unmatched', autoMatched: false },
      { outcome: 'duplicate', autoMatched: false }, { outcome: 'failed', autoMatched: true },
    ])).toEqual({ imported: 2, matched: 2, unmatched: 1, duplicates: 1, failed: 1 });
  });
  it('fits pictures without distortion or upscaling', () => {
    expect(fitWithin(3840, 2160, 1920)).toEqual({ w: 1920, h: 1080 });
    expect(fitWithin(1080, 1920, 1920)).toEqual({ w: 1080, h: 1920 });
    expect(fitWithin(800, 600, 1920)).toEqual({ w: 800, h: 600 });
  });
});

describe('shipped media', () => {
  it('every entry is a built-in exercise and every file exists', () => {
    const ids = new Set(EXERCISE_SEEDS.map((e) => e.id));
    const entries = Object.entries(BUILTIN_EXERCISE_MEDIA);
    expect(entries.length).toBeGreaterThan(0);
    for (const [id, m] of entries) {
      expect(ids.has(id), id).toBe(true);
      for (const f of [m.video?.file, m.illustration?.file].filter(Boolean) as string[]) {
        if (!MEDIA_ADDRESS) expect(existsSync(new URL(`../public/exercise-media/${f}`, import.meta.url)), f).toBe(true);
      }
      if (m.video) {
        expect(m.video.ms, `${id} looks cut off`).toBeGreaterThanOrEqual(3_000);
        expect(m.video.ms).toBeLessThanOrEqual(10_000);
      }
    }
  });
});

describe('media on this device', () => {
  const shipped = Object.keys(BUILTIN_EXERCISE_MEDIA)[0];
  // An exercise with no shipped files, so removing the upload leaves nothing behind.
  // Every library exercise now ships media, so the test adds its own exercise.
  const plain = EXERCISE_SEEDS.find((e) => !BUILTIN_EXERCISE_MEDIA[e.id])?.id ?? 'ex_test_without_media';
  beforeEach(async () => {
    await db.delete(); await db.open(); await ensureSeeded(db);
    if (!(await db.exercises.get(plain))) {
      const src = (await db.exercises.get(EXERCISE_SEEDS[0].id))!;
      await db.exercises.put({ ...src, id: plain, name: 'Test exercise without media' });
    }
  });

  it('assigns, replaces and removes uploads without touching the exercise record', async () => {
    const before = await db.exercises.get(plain);
    const exercisesBefore = await db.exercises.count();
    await exerciseMediaRepo.assign(plain, 'video', { blob: new Blob([new Uint8Array([1])], { type: 'video/mp4' }), mime: 'video/mp4', durationMs: 5000 });
    const first = (await db.exerciseMedia.get(plain))!.videoAssetId!;
    await exerciseMediaRepo.assign(plain, 'video', { blob: new Blob([new Uint8Array([2])], { type: 'video/mp4' }), mime: 'video/mp4' });
    const second = (await db.exerciseMedia.get(plain))!.videoAssetId!;
    expect(second).not.toBe(first);
    expect(await db.media.get(first)).toBeUndefined(); // old file freed
    expect(visualsFor(plain, await db.exerciseMedia.get(plain)).video?.src).toEqual({ kind: 'asset', assetId: second });
    await exerciseMediaRepo.remove(plain, 'video');
    expect(await db.media.get(second)).toBeUndefined();
    expect(visualsFor(plain, await db.exerciseMedia.get(plain)).video).toBeUndefined();
    expect(await db.exercises.get(plain)).toEqual(before);
    expect(await db.exercises.count()).toBe(exercisesBefore);
  });

  it('removing a shipped file hides it on this device and can be undone', async () => {
    expect(visualsFor(shipped, undefined).illustration).toBeDefined();
    await exerciseMediaRepo.remove(shipped, 'illustration');
    expect(visualsFor(shipped, await db.exerciseMedia.get(shipped)).illustration).toBeUndefined();
    await exerciseMediaRepo.restoreBuiltin(shipped, 'illustration');
    expect(visualsFor(shipped, await db.exerciseMedia.get(shipped)).illustration).toBeDefined();
  });

  it('is kept in backups, and old backups without it still restore', async () => {
    await exerciseMediaRepo.assign(plain, 'illustration', { blob: new Blob([new Uint8Array([7])], { type: 'image/webp' }), mime: 'image/webp', width: 1920, height: 1080 });
    await exerciseMediaRepo.setPreferred(plain, 'illustration');
    const file = JSON.parse(JSON.stringify(await createBackup()));
    await db.delete(); await db.open(); await ensureSeeded(db);
    await restoreBackup(file);
    const link = (await db.exerciseMedia.get(plain))!;
    expect(link.preferred).toBe('illustration');
    expect(await db.media.get(link.illustrationAssetId!)).toBeDefined();
    delete file.exerciseMedia;
    await restoreBackup(file);
    expect(await db.exerciseMedia.count()).toBe(0);
  });
});

describe('media store', () => {
  it('asks for a file in the store in a way that lets the phone keep it, and leaves other files alone', () => {
    const store = 'https://media.example/';
    expect(crossOriginFor('https://media.example/a/a-demo.mp4', store)).toBe('anonymous');
    expect(crossOriginFor('blob:https://app.example/1', store)).toBeUndefined();
    expect(crossOriginFor('/app/exercise-media/a.webp', store)).toBeUndefined();
    expect(crossOriginFor('/app/exercise-media/a.webp', '')).toBeUndefined();
  });
  it('has a complete address, or none', () => {
    expect(MEDIA_ADDRESS).toMatch(/^(https:\/\/.+\/)?$/);
  });
});
