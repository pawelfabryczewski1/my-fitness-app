import { ulid } from 'ulid';
import type { AssetLicense, Exercise, MediaAsset, MediaSource } from '../types';

export function blankExercise(now = Date.now()): Exercise {
  return {
    id: `cx_${ulid()}`,
    name: '',
    aliases: [],
    categoryKeys: [],
    primaryMuscles: [],
    secondaryMuscles: [],
    equipmentKeys: ['bodyweight'],
    difficulty: 'beginner',
    defaultMode: 'time',
    defaultDurationSec: 40,
    defaultReps: 10,
    isUnilateral: false,
    instructions: [],
    formCues: [],
    commonMistakes: [],
    media: [],
    isCustom: true,
    isFavorite: false,
    createdAt: now,
    updatedAt: now,
  };
}

/** Copy any exercise (built-in or custom) into a new custom one you can edit. */
export function duplicateExercise(src: Exercise, now = Date.now()): Exercise {
  return {
    ...structuredClone(src),
    id: `cx_${ulid()}`,
    name: `${src.name} (my version)`,
    isCustom: true,
    isFavorite: false,
    lastUsedAt: undefined,
    deletedAt: undefined,
    musclesEdited: undefined,
    basedOnId: src.id,
    createdAt: now,
    updatedAt: now,
  };
}

export function validateExercise(ex: Exercise): string[] {
  const errors: string[] = [];
  if (!ex.name.trim()) errors.push('name');
  if (ex.categoryKeys.length === 0) errors.push('categories');
  if (ex.defaultMode === 'time' && !(ex.defaultDurationSec && ex.defaultDurationSec > 0)) errors.push('duration');
  if (ex.defaultMode === 'reps' && !(ex.defaultReps && ex.defaultReps > 0)) errors.push('reps');
  return errors;
}

/** Clean free text lists: one item per line, blanks removed. */
export const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);

export function uploadKind(mime: string): 'video' | 'gif' | 'image' | null {
  if (mime.startsWith('video/')) return 'video';
  if (mime === 'image/gif' || mime === 'image/webp') return 'gif';
  if (mime.startsWith('image/')) return 'image';
  return null;
}

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export function newMediaAsset(blob: Blob, license: AssetLicense, now = Date.now()): MediaAsset {
  return { id: `media_${ulid()}`, mime: blob.type, blob, license, createdAt: now, updatedAt: now };
}

/** Put the uploaded media first; keep the rig as the fallback. */
export function withUpload(ex: Exercise, asset: MediaAsset): Exercise {
  const kind = uploadKind(asset.mime);
  if (!kind) return ex;
  const rest = ex.media.filter((m) => m.kind === 'rig' || m.kind === 'lottie');
  return { ...ex, media: [{ kind, assetId: asset.id } as MediaSource, ...rest] };
}

export function withoutUploads(ex: Exercise): Exercise {
  return { ...ex, media: ex.media.filter((m) => m.kind === 'rig' || m.kind === 'lottie') };
}

export function uploadedAssetId(ex: Pick<Exercise, 'media'>): string | undefined {
  const m = ex.media.find((x) => x.kind === 'video' || x.kind === 'gif' || x.kind === 'image');
  return m && 'assetId' in m ? m.assetId : undefined;
}

export function rigAnimationId(ex: Pick<Exercise, 'media'>): string | undefined {
  const m = ex.media.find((x) => x.kind === 'rig');
  return m && m.kind === 'rig' ? m.animationId : undefined;
}

export function withRig(ex: Exercise, animationId: string | undefined): Exercise {
  const others = ex.media.filter((m) => m.kind !== 'rig');
  return { ...ex, media: animationId ? [...others, { kind: 'rig', animationId }] : others };
}
