import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { db } from '../data/db';
import type { Exercise, MediaSource } from '../domain/types';
import { EXERCISE_RIG, guessRig, type ExerciseRig } from './rig/exerciseClips';
import { RigFigure } from './rig/RigFigure';

interface Props {
  exercise: Pick<Exercise, 'name' | 'categoryKeys' | 'media'> & Partial<Pick<Exercise, 'equipmentKeys'>>;
  paused?: boolean;
  speed?: number;
  /** Seconds per movement loop, e.g. to match rep tempo. */
  periodSec?: number;
  size?: 'thumb' | 'large';
  /** Still picture: key pose with a motion arrow (or a paused video). */
  still?: boolean;
  className?: string;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function rigFor(exercise: Props['exercise']): ExerciseRig {
  const src = exercise.media.find((m): m is Extract<MediaSource, { kind: 'rig' }> => m.kind === 'rig');
  if (src && EXERCISE_RIG[src.animationId]) return EXERCISE_RIG[src.animationId];
  return guessRig(exercise.categoryKeys, exercise.equipmentKeys);
}

/**
 * Picks the best source for an exercise, in the order of `exercise.media`:
 * your own video / GIF / photo first if attached, otherwise the built-in rig.
 */
export function ExerciseAnimation({ exercise, paused = false, speed = 1, periodSec, size = 'large', still = false, className = '' }: Props) {
  const upload = exercise.media.find((m) => m.kind === 'video' || m.kind === 'gif' || m.kind === 'image');
  const reduced = prefersReducedMotion();
  if (upload && 'assetId' in upload) {
    return <UploadedMedia assetId={upload.assetId} kind={upload.kind} paused={paused || still} label={exercise.name} className={className} fallback={exercise} size={size} />;
  }
  return (
    <RigFigure
      rig={rigFor(exercise)}
      label={exercise.name}
      playing={size === 'large' && !paused && !still && !reduced}
      speed={speed}
      periodSec={periodSec}
      showMotionHint={size === 'large' && (reduced || still)}
      thick={size === 'thumb'}
      className={className}
    />
  );
}

function UploadedMedia({ assetId, kind, paused, label, className, fallback, size }: { assetId: string; kind: MediaSource['kind']; paused: boolean; label: string; className: string; fallback: Props['exercise']; size: 'thumb' | 'large' }) {
  const asset = useLiveQuery(async () => (await db.media.get(assetId)) ?? null, [assetId]);
  const [url, setUrl] = useState<string>();
  const [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null);
  useEffect(() => {
    if (!asset?.blob) return;
    const u = URL.createObjectURL(asset.blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [asset]);
  useEffect(() => {
    if (!videoEl) return;
    if (paused || size === 'thumb') videoEl.pause();
    else void videoEl.play().catch(() => undefined);
  }, [videoEl, paused, size]);
  if (asset === null || (asset && asset.deletedAt)) {
    return <RigFigure rig={rigFor({ ...fallback, media: [] })} label={label} playing={false} className={className} />;
  }
  if (!url) return <div className={className} />;
  const fit = `${className} object-contain rounded-xl`;
  if (kind === 'video') return <video ref={setVideoEl} src={url} className={fit} muted loop playsInline disableRemotePlayback autoPlay={!paused && size === 'large'} aria-label={`${label} video`} />;
  return <img src={url} alt={`${label} demonstration`} className={fit} />;
}
