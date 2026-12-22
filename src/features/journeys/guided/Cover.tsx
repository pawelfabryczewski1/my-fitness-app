import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../../data/db';
import { BUILTIN_EXERCISE_MEDIA } from '../../../data/seed/exerciseMedia';
import type { JourneyDefinition } from '../../../domain/journey/engine/types';

/** The journey's picture: an upload or an exercise illustration. Decoration only; without one, or offline, nothing is shown. */
export function Cover({ def, className = '' }: { def: Pick<JourneyDefinition, 'cover'>; className?: string }) {
  const { assetId, exerciseId } = def.cover ?? {};
  const asset = useLiveQuery(() => (assetId ? db.media.get(assetId) : undefined), [assetId]);
  const [upload, setUpload] = useState<string>();
  const [failed, setFailed] = useState<string>();
  useEffect(() => {
    if (!asset?.blob) { setUpload(undefined); return; }
    const url = URL.createObjectURL(asset.blob);
    setUpload(url);
    return () => URL.revokeObjectURL(url);
  }, [asset]);
  const file = exerciseId && BUILTIN_EXERCISE_MEDIA[exerciseId]?.illustration?.file;
  const src = assetId ? upload : file ? `${import.meta.env.BASE_URL}exercise-media/${file}` : undefined;
  if (!src || failed === src) return null;
  return <img src={src} alt="" loading="lazy" onError={() => setFailed(src)} className={`w-full bg-white object-contain ${className}`} />;
}
