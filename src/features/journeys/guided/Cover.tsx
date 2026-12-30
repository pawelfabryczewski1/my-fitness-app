import { useEffect, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../../data/db';
import { BUILTIN_EXERCISE_MEDIA } from '../../../data/seed/exerciseMedia';
import { BUILTIN_MEDIA_BASE, crossOriginFor } from '../../../data/mediaBase';
import { JOURNEY_PHOTOS } from '../../../domain/discovery/photoCovers';
import type { JourneyDefinition } from '../../../domain/journey/engine/types';
import { sourceKey } from '../../../domain/media/exerciseMedia';
import { CroppedPerson, SHADE, SHADOW, STUDIO, usePhoto } from '../../workouts/PictureCard';
import { JourneyIcon } from '../JourneyIcon';
import { journeyTint } from '../tint';

type Covered = Pick<JourneyDefinition, 'cover'>;

/** The photo that goes with a ready-made journey, in both picture styles. An upload always wins. */
function useJourneyPhoto({ cover }: Covered) {
  const [failed, setFailed] = useState<string>();
  const person = usePhoto(cover?.assetId || !cover?.exerciseId ? undefined : JOURNEY_PHOTOS[cover.exerciseId], failed);
  return { person, onError: () => person && setFailed(sourceKey(person.picture.src)) };
}

/** The journey's picture alone: its photo, an upload or an exercise illustration. */
export function Cover({ def, className = '' }: { def: Covered; className?: string }) {
  const { person, onError } = useJourneyPhoto(def);
  if (person === undefined) return <Picture def={def} className={className} />;
  return <span aria-hidden className={`relative isolate block overflow-hidden ${className}`} style={{ background: STUDIO }}><span className="absolute inset-[4%]">{person && <CroppedPerson person={person} onError={onError} />}</span></span>;
}

/** The top of a journey card or page: the person above the name, or without a photo the picture with the name under it. */
export function CoverTitle({ def, meta, page }: { def: JourneyDefinition; meta: ReactNode; page?: boolean }) {
  const { person, onError } = useJourneyPhoto(def);
  const Name = page ? 'h1' : 'span';
  const Box = page ? 'div' : 'span'; // a card is a link, which holds spans only
  const tint = journeyTint(def);
  if (person === undefined) {
    return (
      <>
        <Picture def={def} className={page ? 'h-40 sm:h-56 short:hidden pc:h-72' : 'h-32'} />
        <Box className="block px-4 pt-4">
          <Name className={`block font-bold leading-tight break-words ${page ? 'text-2xl' : 'text-xl'}`}><JourneyIcon icon={def.icon} tint={tint} className={`mr-2 ${page ? 'size-7 align-[-0.3em]' : 'size-6 align-[-0.25em]'}`} />{def.name}</Name>
          <span className="mt-1 block text-[15px] text-muted">{meta}</span>
        </Box>
      </>
    );
  }
  return (
    <Box className={`relative isolate block overflow-hidden text-white ${page ? 'pc:flex pc:h-full pc:flex-col' : ''}`} style={{ background: STUDIO }}>
      <span aria-hidden className={`relative mx-4 mt-3 block ${page ? 'h-48 sm:h-64 short:hidden pc:h-auto pc:min-h-72 pc:flex-1' : 'h-40'}`}>{person && <CroppedPerson person={person} onError={onError} />}</span>
      <Box className="relative -mt-3 flex items-center gap-3 px-4 pt-7 pb-3 short:mt-0" style={{ background: SHADE }}>
        <JourneyIcon icon={def.icon} tint={tint} className={page ? 'size-12' : 'size-11'} />
        <Box className="min-w-0 flex-1">
          <Name className={`block font-bold leading-tight break-words ${SHADOW} ${page ? 'text-2xl' : 'text-xl'}`}>{def.name}</Name>
          <span className={`mt-0.5 block text-[15px] font-medium ${SHADOW}`}>{meta}</span>
        </Box>
      </Box>
    </Box>
  );
}

/** An upload or an exercise illustration. Decoration only; without one, or offline, nothing is shown. */
function Picture({ def, className = '' }: { def: Covered; className?: string }) {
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
  const src = assetId ? upload : file ? BUILTIN_MEDIA_BASE + file : undefined;
  if (!src || failed === src) return null;
  return <img crossOrigin={crossOriginFor(src)} src={src} alt="" loading="lazy" onError={() => setFailed(src)} className={`w-full bg-white object-contain ${className}`} />;
}
