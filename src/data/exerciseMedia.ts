import { useLiveQuery } from 'dexie-react-hooks';
import { ulid } from 'ulid';
import { db } from './db';
import { BUILTIN_EXERCISE_MEDIA } from './seed/exerciseMedia';
import { mergeVisuals, type ExerciseMediaLink, type ExerciseVisuals, type VisualKind } from '../domain/media/exerciseMedia';
import type { MediaAsset } from '../domain/types';

/** Shipped files are served from public/exercise-media/ under the app's base path. */
export const BUILTIN_MEDIA_BASE = `${import.meta.env?.BASE_URL ?? '/'}exercise-media/`;

export function visualsFor(exerciseId: string, link: ExerciseMediaLink | undefined): ExerciseVisuals {
  return mergeVisuals(BUILTIN_EXERCISE_MEDIA[exerciseId], link, BUILTIN_MEDIA_BASE);
}

/** Visuals of one exercise (shipped + this device). Undefined while loading. */
export function useExerciseVisuals(exerciseId: string | undefined): ExerciseVisuals | undefined {
  return useLiveQuery(async () => (exerciseId ? visualsFor(exerciseId, await db.exerciseMedia.get(exerciseId)) : {}), [exerciseId]);
}

/** Visuals of every exercise, for the media library overview. */
export function useAllVisuals(): Map<string, ExerciseVisuals> | undefined {
  return useLiveQuery(async () => {
    const links = new Map((await db.exerciseMedia.toArray()).map((l) => [l.id, l]));
    const ids = new Set([...Object.keys(BUILTIN_EXERCISE_MEDIA), ...links.keys()]);
    return new Map([...ids].map((id) => [id, visualsFor(id, links.get(id))]));
  }, []);
}

export interface NewMedia {
  blob: Blob;
  mime: string;
  width?: number;
  height?: number;
  durationMs?: number;
  /** Original file name, kept in the licence notes. */
  fileName?: string;
}

async function upsertLink(exerciseId: string, patch: (l: ExerciseMediaLink) => ExerciseMediaLink) {
  const now = Date.now();
  const prev = (await db.exerciseMedia.get(exerciseId)) ?? { id: exerciseId, createdAt: now, updatedAt: now };
  await db.exerciseMedia.put({ ...patch({ ...prev }), updatedAt: now });
}

export const exerciseMediaRepo = {
  /** Adds or replaces the illustration / video of an exercise. The old upload is deleted to free space. */
  async assign(exerciseId: string, kind: 'video' | 'illustration', media: NewMedia): Promise<void> {
    const now = Date.now();
    const asset: MediaAsset = {
      id: ulid(), createdAt: now, updatedAt: now, mime: media.mime, blob: media.blob,
      width: media.width, height: media.height, durationMs: media.durationMs,
      license: { type: 'own-upload', notes: media.fileName },
    };
    await db.transaction('rw', [db.media, db.exerciseMedia], async () => {
      const prev = await db.exerciseMedia.get(exerciseId);
      const old = kind === 'video' ? prev?.videoAssetId : prev?.illustrationAssetId;
      await db.media.put(asset);
      if (old) await db.media.delete(old);
      await upsertLink(exerciseId, (l) => ({
        ...l,
        ...(kind === 'video' ? { videoAssetId: asset.id } : { illustrationAssetId: asset.id }),
        hiddenBuiltin: l.hiddenBuiltin?.filter((k) => k !== kind),
      }));
    });
  },
  /** Removes an upload; with no upload, hides the shipped file on this device. */
  async remove(exerciseId: string, kind: 'video' | 'illustration'): Promise<void> {
    await db.transaction('rw', [db.media, db.exerciseMedia], async () => {
      const prev = await db.exerciseMedia.get(exerciseId);
      const old = kind === 'video' ? prev?.videoAssetId : prev?.illustrationAssetId;
      if (old) {
        await db.media.delete(old);
        await upsertLink(exerciseId, (l) => { const n = { ...l }; delete n[kind === 'video' ? 'videoAssetId' : 'illustrationAssetId']; return n; });
      } else if (BUILTIN_EXERCISE_MEDIA[exerciseId]?.[kind]) {
        await upsertLink(exerciseId, (l) => ({ ...l, hiddenBuiltin: [...new Set([...(l.hiddenBuiltin ?? []), kind])] }));
      }
    });
  },
  /** Shows a shipped file again after it was removed on this device. */
  async restoreBuiltin(exerciseId: string, kind: 'video' | 'illustration'): Promise<void> {
    await upsertLink(exerciseId, (l) => ({ ...l, hiddenBuiltin: l.hiddenBuiltin?.filter((k) => k !== kind) }));
  },
  async setPreferred(exerciseId: string, preferred: VisualKind | undefined): Promise<void> {
    await upsertLink(exerciseId, (l) => { const n = { ...l, preferred }; if (!preferred) delete n.preferred; return n; });
  },
};
