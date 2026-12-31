import { useLiveQuery } from 'dexie-react-hooks';
import { ulid } from 'ulid';
import { db } from './db';
import { BUILTIN_MEDIA_BASE } from './mediaBase';
import { BUILTIN_EXERCISE_MEDIA } from './seed/exerciseMedia';
import { REALISTIC_EXERCISE_MEDIA } from './seed/realisticMedia';
import { DEFAULT_PICTURE_STYLE, mergeVisuals, shippedFingerprint, withRealistic, type ExerciseMediaLink, type ExerciseVisuals, type FileKind, type PictureStyle, type RealisticState, type VisualKind } from '../domain/media/exerciseMedia';
import type { MediaAsset } from '../domain/types';

/**
 * Realistic pictures that show something else than the steps, by the fingerprint of the file. The drawing is shown instead;
 * a new picture has another fingerprint and appears by itself. Bench Hip Rotation: sits, the steps stand (D175).
 */
const WITHHELD = ['c5d2b3d09f67'];
const realisticFor = (id: string) => {
  const entry = REALISTIC_EXERCISE_MEDIA[id];
  return entry?.illustration && WITHHELD.some((x) => entry.illustration!.file.includes(x)) ? { ...entry, illustration: undefined } : entry;
};

export function visualsFor(exerciseId: string, link: ExerciseMediaLink | undefined, style: PictureStyle = 'illustrated'): ExerciseVisuals {
  const illustrated = mergeVisuals(BUILTIN_EXERCISE_MEDIA[exerciseId], link, BUILTIN_MEDIA_BASE);
  return style === 'realistic' ? withRealistic(illustrated, realisticFor(exerciseId), link, BUILTIN_MEDIA_BASE) : illustrated;
}

/** The style picked in the settings, or the default one. */
export const chosenStyle = async () => (await db.settings.get('settings'))?.pictureStyle ?? DEFAULT_PICTURE_STYLE;

let lastStyle: PictureStyle = DEFAULT_PICTURE_STYLE;
/** The picture style chosen in the settings. Starts from the last known one, so lists don't flicker while scrolling. */
export const usePictureStyle = (): PictureStyle => useLiveQuery(async () => (lastStyle = await chosenStyle()), [], lastStyle);

/** Visuals of one exercise (shipped + this device) in the picture style of the settings, or the given one. Undefined while loading. */
export function useExerciseVisuals(exerciseId: string | undefined, style?: PictureStyle): ExerciseVisuals | undefined {
  return useLiveQuery(async () => (exerciseId ? visualsFor(exerciseId, await db.exerciseMedia.get(exerciseId), style ?? await chosenStyle()) : {}), [exerciseId, style]);
}

/** Visuals of every exercise, for the media library overview. */
export function useAllVisuals(style: PictureStyle): Map<string, ExerciseVisuals> | undefined {
  return useLiveQuery(async () => {
    const links = new Map((await db.exerciseMedia.toArray()).map((l) => [l.id, l]));
    const ids = new Set([...Object.keys(BUILTIN_EXERCISE_MEDIA), ...Object.keys(REALISTIC_EXERCISE_MEDIA), ...links.keys()]);
    return new Map([...ids].map((id) => [id, visualsFor(id, links.get(id), style)]));
  }, [style]);
}

export interface NewMedia {
  blob: Blob;
  mime: string;
  width?: number;
  height?: number;
  durationMs?: number;
  /** Original file name, kept in the licence notes. */
  fileName?: string;
  /** Fingerprint of the original file, to recognise it when it is picked again. */
  sourceHash?: string;
  /** Small version of a realistic picture, for lists. */
  thumb?: Blob;
}

async function upsertLink(exerciseId: string, patch: (l: ExerciseMediaLink) => ExerciseMediaLink) {
  const now = Date.now();
  const prev = (await db.exerciseMedia.get(exerciseId)) ?? { id: exerciseId, createdAt: now, updatedAt: now };
  await db.exerciseMedia.put({ ...patch({ ...prev }), updatedAt: now });
}

/** Where each style keeps its files on the device record. */
const FIELDS = {
  illustrated: { video: 'videoAssetId', illustration: 'illustrationAssetId', hidden: 'hiddenBuiltin' },
  realistic: { video: 'realisticVideoAssetId', illustration: 'realisticIllustrationAssetId', hidden: 'hiddenRealistic' },
} as const;

/** The shipped file of this style and kind, if there is one. */
export const shippedFile = (exerciseId: string, kind: FileKind, style: PictureStyle): string | undefined =>
  (style === 'realistic' ? REALISTIC_EXERCISE_MEDIA : BUILTIN_EXERCISE_MEDIA)[exerciseId]?.[kind]?.file;

/** Compares a picked file with the realistic file this phone shows now. */
export async function realisticState(exerciseId: string, kind: FileKind, hash: string): Promise<RealisticState> {
  const link = await db.exerciseMedia.get(exerciseId);
  const assetId = link?.[FIELDS.realistic[kind]];
  if (assetId) return (await db.media.get(assetId))?.sourceHash === hash ? 'unchanged' : 'replaces';
  const file = link?.hiddenRealistic?.includes(kind) ? undefined : shippedFile(exerciseId, kind, 'realistic');
  return !file ? 'new' : shippedFingerprint(file) === hash ? 'unchanged' : 'replaces';
}

export const exerciseMediaRepo = {
  /** Adds or replaces the picture / video of an exercise in one style. The old upload of that style is deleted to free space. */
  async assign(exerciseId: string, kind: FileKind, media: NewMedia, style: PictureStyle = 'illustrated'): Promise<void> {
    const now = Date.now();
    const f = FIELDS[style];
    const withThumb = style === 'realistic' && kind === 'illustration';
    const asset: MediaAsset = {
      id: ulid(), createdAt: now, updatedAt: now, mime: media.mime, blob: media.blob,
      width: media.width, height: media.height, durationMs: media.durationMs,
      license: { type: 'own-upload', notes: media.fileName },
      ...(media.sourceHash && { sourceHash: media.sourceHash }),
    };
    const thumb: MediaAsset | undefined = withThumb && media.thumb
      ? { id: ulid(), createdAt: now, updatedAt: now, mime: media.thumb.type, blob: media.thumb, license: asset.license } : undefined;
    await db.transaction('rw', [db.media, db.exerciseMedia], async () => {
      const prev = await db.exerciseMedia.get(exerciseId);
      const old = [prev?.[f[kind]], withThumb ? prev?.realisticThumbAssetId : undefined].filter((x) => x !== undefined);
      await db.media.bulkPut(thumb ? [asset, thumb] : [asset]);
      await db.media.bulkDelete(old);
      await upsertLink(exerciseId, (l) => {
        const n = { ...l, [f[kind]]: asset.id, [f.hidden]: l[f.hidden]?.filter((k) => k !== kind) };
        if (withThumb) { if (thumb) n.realisticThumbAssetId = thumb.id; else delete n.realisticThumbAssetId; }
        return n;
      });
    });
  },
  /** Removes an upload; with no upload, hides the shipped file on this device. */
  async remove(exerciseId: string, kind: FileKind, style: PictureStyle = 'illustrated'): Promise<void> {
    const f = FIELDS[style];
    await db.transaction('rw', [db.media, db.exerciseMedia], async () => {
      const prev = await db.exerciseMedia.get(exerciseId);
      const old = prev?.[f[kind]];
      if (old) {
        const thumb = style === 'realistic' && kind === 'illustration' ? prev?.realisticThumbAssetId : undefined;
        await db.media.bulkDelete(thumb ? [old, thumb] : [old]);
        await upsertLink(exerciseId, (l) => { const n = { ...l }; delete n[f[kind]]; if (thumb) delete n.realisticThumbAssetId; return n; });
      } else if (shippedFile(exerciseId, kind, style)) {
        await upsertLink(exerciseId, (l) => ({ ...l, [f.hidden]: [...new Set([...(l[f.hidden] ?? []), kind])] }));
      }
    });
  },
  /** Shows a shipped file again after it was removed on this device. */
  async restoreBuiltin(exerciseId: string, kind: FileKind, style: PictureStyle = 'illustrated'): Promise<void> {
    const { hidden } = FIELDS[style];
    await upsertLink(exerciseId, (l) => ({ ...l, [hidden]: l[hidden]?.filter((k) => k !== kind) }));
  },
  async setPreferred(exerciseId: string, preferred: VisualKind | undefined): Promise<void> {
    await upsertLink(exerciseId, (l) => { const n = { ...l, preferred }; if (!preferred) delete n.preferred; return n; });
  },
};
