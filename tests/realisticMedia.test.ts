import 'fake-indexeddb/auto';
import { existsSync, readdirSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { MEDIA_ADDRESS } from '../src/data/mediaAddress';
import { db } from '../src/data/db';
import { createBackup, restoreBackup } from '../src/data/backup';
import { chosenStyle, exerciseMediaRepo, realisticState, visualsFor } from '../src/data/exerciseMedia';
import { settingsRepo } from '../src/data/repositories';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { BUILTIN_EXERCISE_MEDIA } from '../src/data/seed/exerciseMedia';
import { REALISTIC_EXERCISE_MEDIA } from '../src/data/seed/realisticMedia';
import { ensureSeeded } from '../src/data/seed/seedDb';
import {
  chooseVisual, DEFAULT_PICTURE_STYLE, fingerprint, matchExactId, mergeVisuals, planImport, realisticOnly, shippedFingerprint, shippedOnly, withoutFailed, withRealistic, type ExerciseMediaLink,
} from '../src/domain/media/exerciseMedia';
import { streamUrl } from '../src/tv/airplay';

const FLUSH = 'ex_90-90-hamstring-flush';
const drawn = mergeVisuals({ video: { file: 'a.mp4', w: 1280, h: 720, ms: 5000 }, illustration: { file: 'a.webp', w: 1920, h: 1080 } }, undefined, '/m/');
const picture = { illustration: { file: 'r/a.webp', thumb: 'r/a-thumb.webp', w: 1122, h: 1402 } };
const video = { video: { file: 'r/a.mp4', w: 864, h: 1080, ms: 5000 } };
const url = (u: string) => ({ kind: 'builtin', url: u });

describe('choosing between realistic and illustrated', () => {
  const onlyPicture = withRealistic(drawn, picture, undefined, '/m/');
  const both = withRealistic(drawn, { ...picture, ...video }, undefined, '/m/');

  it('decides per kind, and keeps the illustrated file as fallback', () => {
    expect(onlyPicture.illustration).toMatchObject({ src: url('/m/r/a.webp'), style: 'realistic', fallback: { src: url('/m/a.webp') } });
    expect(onlyPicture.video).toEqual(drawn.video);
    expect(withRealistic(drawn, undefined, undefined, '/m/')).toEqual(drawn);
  });
  it('Automatic shows a realistic picture before an illustrated video; Video still shows the video', () => {
    expect(chooseVisual(onlyPicture, 'auto')).toBe('illustration');
    expect(chooseVisual(onlyPicture, undefined, ['video', 'illustration', 'animation'])).toBe('illustration');
    expect(chooseVisual({ ...onlyPicture, preferred: 'video' }, 'auto')).toBe('illustration');
    expect(chooseVisual(onlyPicture, 'video')).toBe('video');
    expect(chooseVisual(both, 'auto')).toBe('video');
    expect(chooseVisual(withRealistic(drawn, video, undefined, '/m/'), 'auto', ['illustration', 'video', 'animation'])).toBe('video');
  });
  it('keeps the animation where it was chosen, and the illustrated set as it was', () => {
    expect(chooseVisual(onlyPicture, 'animation')).toBe('animation');
    expect(chooseVisual(onlyPicture, 'auto', ['animation', 'video', 'illustration'])).toBe('animation');
    expect(chooseVisual(drawn, 'auto')).toBe('video');
    expect(chooseVisual(drawn, 'illustration')).toBe('illustration');
    expect(chooseVisual({}, 'video')).toBe('animation');
  });
  it('a file that fails to load gives way to the illustrated one, then to the next kind', () => {
    const once = withoutFailed(onlyPicture, new Set(['/m/r/a.webp']));
    expect(once.illustration?.src).toEqual(url('/m/a.webp'));
    const twice = withoutFailed(onlyPicture, new Set(['/m/r/a.webp', '/m/a.webp']));
    expect(twice.illustration).toBeUndefined();
    expect(chooseVisual(twice, 'illustration')).toBe('video');
    expect(chooseVisual(withoutFailed(twice, new Set(['/m/a.mp4'])), 'illustration')).toBe('animation');
  });
  it('a TV gets shipped files only: the illustrated one instead of an upload', () => {
    const link: ExerciseMediaLink = { id: 'x', realisticVideoAssetId: 'v', createdAt: 0, updatedAt: 0 };
    const v = withRealistic(drawn, picture, link, '/m/');
    expect(v.video?.src).toEqual({ kind: 'asset', assetId: 'v' });
    expect(shippedOnly(v).video?.src).toEqual(url('/m/a.mp4'));
    expect(shippedOnly(v).illustration?.src).toEqual(url('/m/r/a.webp'));
    expect(streamUrl(v, 'https://x.test/')).toBe('https://x.test/m/a.mp4?tv');
  });
});

describe('matching realistic files', () => {
  const exs = [{ id: FLUSH, name: '90-90 Hamstring Flush', aliases: ['Hamstring flush'] }, { id: '01MAHX3FDC', name: 'My own', aliases: [] }, { id: 'ex_gone', name: 'Gone', aliases: [], deletedAt: 1 }];
  it('takes the exact id only, with or without ex_', () => {
    for (const f of ['90-90-hamstring-flush.png', 'ex_90-90-hamstring-flush.mp4', 'batch 1/90-90-Hamstring-Flush.JPG']) expect(matchExactId(f, exs)).toEqual({ status: 'matched', exerciseId: FLUSH, by: 'id' });
    expect(matchExactId('01MAHX3FDC.png', exs)).toMatchObject({ exerciseId: '01MAHX3FDC' });
    for (const f of ['90-90 Hamstring Flush.png', '90_90_hamstring_flush.png', 'hamstring-flush.png', '90-90-hamstring-flush (1).png', '90-90-hamstring-flush-demo.mp4', 'gone.png', '.png']) expect(matchExactId(f, exs), f).toEqual({ status: 'unmatched' });
  });
  it('flags duplicates and unknown files; the illustrated import still matches by name', () => {
    const files = [{ fileName: '90-90-hamstring-flush.png', size: 1 }, { fileName: 'ex_90-90-hamstring-flush.webp', size: 2 }, { fileName: '90-90-hamstring-flush.mov', size: 3 }, { fileName: 'Hamstring_Flush.png', size: 4 }, { fileName: 'notes.txt', size: 5 }];
    const plan = planImport(files, exs, 'realistic');
    expect(plan.map((p) => [p.kind, p.match.status, p.duplicateOf])).toEqual([
      ['illustration', 'matched', undefined], ['illustration', 'matched', '90-90-hamstring-flush.png'], ['video', 'matched', undefined], ['illustration', 'unmatched', undefined], [null, 'unmatched', undefined],
    ]);
    expect(planImport(files, exs)[3].match).toMatchObject({ status: 'matched', by: 'alias' });
  });
});

describe('shipped realistic media', () => {
  it('belongs to built-in exercises, every file exists and no old file is left behind', () => {
    const ids = new Set(EXERCISE_SEEDS.map((e) => e.id));
    const folder = new URL('../public/exercise-media/', import.meta.url);
    const listed: string[] = [];
    for (const [id, m] of Object.entries(REALISTIC_EXERCISE_MEDIA)) {
      expect(ids.has(id), id).toBe(true);
      for (const f of [m.illustration?.file, m.illustration?.thumb, m.video?.file]) {
        if (!f) continue;
        listed.push(f);
        if (!MEDIA_ADDRESS) expect(existsSync(new URL(f, folder)), f).toBe(true);
        expect(shippedFingerprint(f), f).toBeDefined();
      }
    }
    // Files in the media store are checked when the app is published (npm run media:check).
    if (!MEDIA_ADDRESS) {
      const there = readdirSync(new URL('realistic/', folder), { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).length;
      expect(there).toBe(listed.length);
    }
    expect(REALISTIC_EXERCISE_MEDIA[FLUSH].illustration).toBeDefined();
  });
});

describe('realistic media on this device', () => {
  const blob = (n: number, type = 'image/webp') => new Blob([new Uint8Array([n])], { type });
  beforeEach(async () => { await db.delete(); await db.open(); await ensureSeeded(db); });

  it('never touches the illustrated files, and removing it brings the shipped one back', async () => {
    const before = visualsFor(FLUSH, undefined);
    await exerciseMediaRepo.assign(FLUSH, 'illustration', { blob: blob(1), mime: 'image/webp' });
    const own = (await db.exerciseMedia.get(FLUSH))!.illustrationAssetId!;
    await exerciseMediaRepo.assign(FLUSH, 'illustration', { blob: blob(2), mime: 'image/webp', thumb: blob(3), sourceHash: 'h1' }, 'realistic');
    await exerciseMediaRepo.assign(FLUSH, 'illustration', { blob: blob(4), mime: 'image/webp', thumb: blob(5), sourceHash: 'h2' }, 'realistic');
    const link = (await db.exerciseMedia.get(FLUSH))!;
    expect(link.illustrationAssetId).toBe(own);
    expect(await db.media.count()).toBe(3); // own drawing, one realistic picture, its small version
    expect(visualsFor(FLUSH, link, 'realistic').illustration?.fallback?.src).toEqual({ kind: 'asset', assetId: own });
    await exerciseMediaRepo.remove(FLUSH, 'illustration', 'realistic');
    expect(await db.media.toCollection().primaryKeys()).toEqual([own]);
    expect(visualsFor(FLUSH, await db.exerciseMedia.get(FLUSH), 'realistic').illustration?.src.kind).toBe('builtin');
    await exerciseMediaRepo.remove(FLUSH, 'illustration');
    expect(visualsFor(FLUSH, await db.exerciseMedia.get(FLUSH))).toEqual(before);
  });

  it('hides and restores a shipped realistic picture without hiding the illustrated one', async () => {
    await exerciseMediaRepo.remove(FLUSH, 'illustration', 'realistic');
    const hidden = visualsFor(FLUSH, await db.exerciseMedia.get(FLUSH), 'realistic');
    expect(realisticOnly(hidden).illustration).toBeUndefined();
    expect(hidden.illustration?.src).toMatchObject({ url: expect.stringContaining(BUILTIN_EXERCISE_MEDIA[FLUSH].illustration!.file) });
    await exerciseMediaRepo.restoreBuiltin(FLUSH, 'illustration', 'realistic');
    expect(realisticOnly(visualsFor(FLUSH, await db.exerciseMedia.get(FLUSH), 'realistic')).illustration).toBeDefined();
  });

  it('recognises a new file, the same file again, and one that would replace another', async () => {
    const hash = shippedFingerprint(REALISTIC_EXERCISE_MEDIA[FLUSH].illustration!.file)!;
    expect(await realisticState(FLUSH, 'illustration', hash)).toBe('unchanged');
    expect(await realisticState(FLUSH, 'illustration', 'other')).toBe('replaces');
    const plain = EXERCISE_SEEDS.find((e) => !REALISTIC_EXERCISE_MEDIA[e.id]?.video)!.id;
    expect(await realisticState(plain, 'video', 'h')).toBe('new');
    await exerciseMediaRepo.assign(plain, 'video', { blob: blob(1, 'video/mp4'), mime: 'video/mp4', sourceHash: 'h' }, 'realistic');
    expect(await realisticState(plain, 'video', 'h')).toBe('unchanged');
    expect(await realisticState(plain, 'video', 'h2')).toBe('replaces');
    expect(await fingerprint(new TextEncoder().encode('abc'))).toBe('ba7816bf8f01');
  });

  it('is the style until one is picked, and a picked one is kept', async () => {
    expect(DEFAULT_PICTURE_STYLE).toBe('realistic');
    expect((await db.settings.get('settings'))?.pictureStyle).toBeUndefined();
    expect(await chosenStyle()).toBe('realistic');
    await settingsRepo.update({ pictureStyle: 'illustrated' });
    expect(await chosenStyle()).toBe('illustrated');
  });

  it('is kept in backups, together with the picture style', async () => {
    expect((await db.settings.get('settings'))?.pictureStyle).toBeUndefined();
    await settingsRepo.update({ pictureStyle: 'realistic' });
    await exerciseMediaRepo.assign(FLUSH, 'illustration', { blob: blob(1), mime: 'image/webp', thumb: blob(2), sourceHash: 'h' }, 'realistic');
    const file = JSON.parse(JSON.stringify(await createBackup()));
    await db.delete(); await db.open(); await ensureSeeded(db);
    await restoreBackup(file);
    expect((await db.settings.get('settings'))?.pictureStyle).toBe('realistic');
    expect(await realisticState(FLUSH, 'illustration', 'h')).toBe('unchanged');
    expect(await db.media.get((await db.exerciseMedia.get(FLUSH))!.realisticThumbAssetId!)).toBeDefined();
  });
});
