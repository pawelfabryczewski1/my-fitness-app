import { db } from './db';
import { uploadedAssetId } from '../domain/exercise/custom';
import { blobToDataUrl, dataUrlToBlob, isLibraryFile, planImport, type LibraryFile } from '../domain/exercise/libraryFile';

export async function exportLibrary(): Promise<{ file: LibraryFile; count: number }> {
  const all = await db.exercises.toArray();
  const custom = all.filter((e) => e.isCustom && !e.deletedAt);
  const media: LibraryFile['media'] = [];
  for (const ex of custom) {
    const id = uploadedAssetId(ex);
    const asset = id ? await db.media.get(id) : undefined;
    if (asset) media.push({ id: asset.id, mime: asset.mime, dataUrl: await blobToDataUrl(asset.blob), license: asset.license });
  }
  const file: LibraryFile = {
    app: 'my-fitness-app',
    kind: 'library',
    version: 1,
    exportedAt: new Date().toISOString(),
    customExercises: custom,
    favoriteIds: all.filter((e) => e.isFavorite && !e.deletedAt).map((e) => e.id),
    media,
  };
  return { file, count: custom.length };
}

export async function importLibrary(data: unknown): Promise<{ added: number; updated: number; favorites: number }> {
  if (!isLibraryFile(data)) throw new Error('not a library file');
  const existing = new Map((await db.exercises.toArray()).map((e) => [e.id, e]));
  const plan = planImport(data, existing);
  const wanted = new Set([...plan.add, ...plan.update].map((e) => uploadedAssetId(e)).filter(Boolean));
  const now = Date.now();
  await db.transaction('rw', [db.exercises, db.media], async () => {
    for (const m of data.media) {
      if (!wanted.has(m.id)) continue;
      const blob = dataUrlToBlob(m.dataUrl);
      await db.media.put({ id: m.id, mime: m.mime, blob, license: m.license, createdAt: now, updatedAt: now });
    }
    await db.exercises.bulkPut([...plan.add, ...plan.update]);
    for (const id of plan.favoriteIds) await db.exercises.update(id, { isFavorite: true });
  });
  return { added: plan.add.length, updated: plan.update.length, favorites: plan.favoriteIds.length };
}
