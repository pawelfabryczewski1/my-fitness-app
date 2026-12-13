import type { AssetLicense, Exercise } from '../types';

/** File format for "Export my library" (custom exercises + favourites). Version it so later builds can migrate. */
export interface LibraryFile {
  app: 'my-fitness-app';
  kind: 'library';
  version: 1;
  exportedAt: string;
  customExercises: Exercise[];
  favoriteIds: string[];
  media: { id: string; mime: string; dataUrl: string; license: AssetLicense }[];
}

export function isLibraryFile(x: unknown): x is LibraryFile {
  const f = x as LibraryFile;
  return !!f && f.app === 'my-fitness-app' && f.kind === 'library' && f.version === 1 && Array.isArray(f.customExercises) && Array.isArray(f.favoriteIds) && Array.isArray(f.media);
}

export interface ImportPlan {
  add: Exercise[];
  update: Exercise[];
  favoriteIds: string[];
  skipped: number;
}

/**
 * Merge rule: a custom exercise from the file replaces yours only if it is
 * newer (updatedAt). Favourites are added, never removed.
 */
export function planImport(file: LibraryFile, existing: Map<string, Exercise>): ImportPlan {
  const plan: ImportPlan = { add: [], update: [], favoriteIds: file.favoriteIds.filter((id) => existing.has(id) || file.customExercises.some((e) => e.id === id)), skipped: 0 };
  for (const ex of file.customExercises) {
    if (!ex?.id || typeof ex.name !== 'string' || !Array.isArray(ex.media)) { plan.skipped++; continue; }
    const cur = existing.get(ex.id);
    const clean: Exercise = { ...ex, isCustom: true };
    if (!cur) plan.add.push(clean);
    else if (!cur.isCustom) plan.skipped++;
    else if ((ex.updatedAt ?? 0) > (cur.updatedAt ?? 0)) plan.update.push(clean);
    else plan.skipped++;
  }
  return plan;
}

export async function blobToDataUrl(blob: Blob): Promise<string> {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let bin = '';
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return `data:${blob.type || 'application/octet-stream'};base64,${btoa(bin)}`;
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [head, b64] = dataUrl.split(',', 2);
  const mime = /data:([^;]+)/.exec(head)?.[1] ?? 'application/octet-stream';
  const bin = atob(b64 ?? '');
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return new Blob([out], { type: mime });
}
