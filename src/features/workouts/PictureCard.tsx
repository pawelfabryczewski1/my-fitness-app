import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../data/db';
import { useExerciseVisuals, usePictureStyle } from '../../data/exerciseMedia';
import { BUILTIN_MEDIA_BASE, crossOriginFor } from '../../data/mediaBase';
import { BUILTIN_EXERCISE_MEDIA } from '../../data/seed/exerciseMedia';
import type { Collection } from '../../domain/discovery/collections';
import { PHOTO_COVERS, cropRatio, type Crop, type PhotoCover } from '../../domain/discovery/photoCovers';
import { shippedFingerprint, sourceKey, type VisualRef } from '../../domain/media/exerciseMedia';
import type { WorkoutsPageSettings } from '../../domain/types';
import { t } from '../../i18n/en';
import { useSourceUrl } from '../media/ExerciseVisual';

/** Warm backgrounds behind the illustrations. The words sit on the dark lower part, so they read the same in every theme. */
const TINTS = ['#c9762f,#f2c79a', '#b98d5e,#f1dcc0', '#9c8a76,#e8ddcd', '#c08457,#f0d2b4', '#a89272,#efe2c9', '#b5714b,#eec5a8'];
const tint = (key: string) => TINTS[[...key].reduce((n, ch) => n + ch.charCodeAt(0), 0) % TINTS.length];

export const nameOf = (c: Collection) => c.label ?? t.discover.names[c.key] ?? c.key;
export const textOf = (c: Collection) => t.discover.texts[c.key] ?? t.discover.folderText;
export const illustrationOf = (exerciseId: string | undefined) => { const f = exerciseId && BUILTIN_EXERCISE_MEDIA[exerciseId]?.illustration?.file; return f ? BUILTIN_MEDIA_BASE + f : undefined; };

/**
 * The backdrop of the realistic pictures, continued over the whole card. It is a shade darker than all of them, and
 * the picture is laid on it with "darken": its own backdrop, a little different in each picture, disappears.
 */
export const STUDIO = '#d0cfd5';
/** Dark behind the words, light where the person is. White text keeps a contrast of at least 4.5 on it. */
export const SHADE = 'linear-gradient(to top, rgb(11 13 16/.92), rgb(11 13 16/.64) calc(100% - 1.75rem), transparent)';

export interface Person { picture: VisualRef; crop: Crop }

/**
 * The realistic cover of a card: the one you chose, or in the Realistic picture style the standard one.
 * `null` while it is being looked up, undefined when the card shows its drawing or your photo.
 */
function usePerson(c: Collection, s: WorkoutsPageSettings | undefined, failed: string | undefined): Person | null | undefined {
  const own = s?.covers?.[c.key];
  const realistic = usePictureStyle() === 'realistic';
  const chosen = own?.crop && own.exerciseId ? { exerciseId: own.exerciseId, crop: own.crop } : undefined;
  return usePhoto(chosen ?? (!own && realistic ? PHOTO_COVERS[c.key] : undefined), failed);
}

/** The picture for a photo cover. `null` while it is being looked up, undefined when there is none that fits. */
export function usePhoto(cover: (Pick<PhotoCover, 'exerciseId' | 'crop'> & { hash?: string }) | undefined, failed: string | undefined): Person | null | undefined {
  const { exerciseId, crop, hash } = cover ?? {};
  const visuals = useExerciseVisuals(exerciseId, 'realistic');
  if (!exerciseId || !crop) return undefined;
  if (!visuals) return null;
  const picture = visuals.illustration;
  if (picture?.style !== 'realistic' || sourceKey(picture.src) === failed) return undefined;
  // A standard crop only fits the picture it was made for.
  if (hash && (picture.src.kind !== 'builtin' || shippedFingerprint(picture.src.url) !== hash)) return undefined;
  return { picture, crop };
}

/** One person out of a realistic picture, whole and as large as the box allows. The edges run into the backdrop. */
export function CroppedPerson({ person: { picture, crop }, onError }: { person: Person; onError?: () => void }) {
  const url = useSourceUrl(picture.src);
  const [ratioOf, setRatio] = useState<number>();
  useEffect(() => { if (url === null) onError?.(); }, [url, onError]);
  if (!url) return null;
  const ratio = cropRatio(crop, ratioOf ?? (picture.width && picture.height ? picture.width / picture.height : 3 / 2));
  const fade = 'transparent, black 2.5%, black 97.5%, transparent';
  const frame: CSSProperties = {
    width: `min(100cqw, calc(100cqh * ${ratio}))`, aspectRatio: String(ratio),
    maskImage: `linear-gradient(to right, ${fade}), linear-gradient(${fade})`, maskComposite: 'intersect',
  };
  return (
    <span className="absolute inset-0 flex items-end justify-center mix-blend-darken" style={{ containerType: 'size' }}>
      <span className="relative block shrink-0 overflow-hidden" style={frame}>
        <img crossOrigin={crossOriginFor(url)} src={url} alt="" loading="lazy" decoding="async" onError={onError}
          onLoad={(e) => { const i = e.currentTarget; if (i.naturalWidth && i.naturalHeight) setRatio(i.naturalWidth / i.naturalHeight); }}
          className="absolute max-w-none" style={{ width: `${100 / crop.w}%`, height: `${100 / crop.h}%`, left: `${(-100 * crop.x) / crop.w}%`, top: `${(-100 * crop.y) / crop.h}%` }} />
      </span>
    </span>
  );
}

/** Your photo, or one of the two positions of an exercise illustration. Offline without a picture the background stays. */
function DrawnCover({ c, s, fallback }: { c: Collection; s?: WorkoutsPageSettings; fallback?: string }) {
  const own = s?.covers?.[c.key];
  const asset = useLiveQuery(() => (own?.assetId ? db.media.get(own.assetId) : undefined), [own?.assetId]);
  const [photo, setPhoto] = useState<string>();
  const [failed, setFailed] = useState<string>();
  useEffect(() => {
    if (!asset?.blob) { setPhoto(undefined); return; }
    const url = URL.createObjectURL(asset.blob);
    setPhoto(url);
    return () => URL.revokeObjectURL(url);
  }, [asset]);
  const drawing = own?.assetId ? undefined : illustrationOf(own?.exerciseId ?? c.cover ?? fallback);
  const right = own?.exerciseId || !c.cover ? true : c.side === 'right';
  return (
    <span aria-hidden className="absolute inset-0 overflow-hidden" style={{ background: `linear-gradient(120deg, ${tint(c.key)})` }}>
      {photo && <img src={photo} alt="" className="absolute inset-0 size-full object-cover" />}
      {drawing && failed !== drawing && (
        <span className="absolute right-0 -top-[10%] h-full aspect-[8/9] max-w-full overflow-hidden mix-blend-multiply [mask-image:linear-gradient(to_right,transparent,black_18%,black_88%,transparent)]">
          <img crossOrigin={crossOriginFor(drawing)} src={drawing} alt="" loading="lazy" decoding="async" onError={() => setFailed(drawing)} className="absolute top-0 h-full w-[200%] max-w-none brightness-110" style={{ left: right ? '-100%' : 0 }} />
        </span>
      )}
      <span className="absolute inset-0 bg-linear-to-t from-black/85 via-black/40 via-40% to-transparent to-75%" />
    </span>
  );
}

/** The picture alone, for a list or a preview. */
export function CollectionPicture({ c, s, fallback }: { c: Collection; s?: WorkoutsPageSettings; fallback?: string }) {
  const [failed, setFailed] = useState<string>();
  const person = usePerson(c, s, failed);
  if (person === undefined) return <DrawnCover c={c} s={s} fallback={fallback} />;
  return (
    <span aria-hidden className="absolute inset-0 overflow-hidden" style={{ background: STUDIO }}>
      {person && <span className="absolute inset-[4%]"><CroppedPerson person={person} onError={() => setFailed(sourceKey(person.picture.src))} /></span>}
    </span>
  );
}

export const SHADOW = '[text-shadow:0_1px_3px_rgb(0_0_0/.6)]';

/** A card with a realistic picture: the person above the words, or beside them on the large card. */
export function PersonCard({ person, name, detail, big, onError }: { person: Person | null; name: string; detail: ReactNode; big?: boolean; onError?: () => void }) {
  const picture = person && <CroppedPerson person={person} onError={onError} />;
  // Beside the person there is less room: the size follows the card, so that a long word still fits on one line.
  const words = <><span className={`line-clamp-2 leading-tight font-bold break-words ${SHADOW} ${big ? 'text-[clamp(1.125rem,7.2cqw,1.875rem)]' : 'text-lg'}`}>{name}</span><span className={`mt-0.5 block text-[15px] font-medium ${SHADOW}`}>{detail}</span></>;
  if (big) {
    return (
      <span className="absolute inset-0 flex" style={{ containerType: 'inline-size', background: `linear-gradient(to right, rgb(11 13 16/.92), rgb(11 13 16/.8) 26%, rgb(11 13 16/.58) 45%, transparent 57%), ${STUDIO}` }}>
        <span className="flex w-[46%] flex-col justify-end p-4 pr-1">{words}</span>
        <span aria-hidden className="relative my-3 mr-2 ml-[9%] flex-1">{picture}</span>
      </span>
    );
  }
  return (
    <span className="absolute inset-0 flex flex-col" style={{ background: STUDIO }}>
      <span aria-hidden className="relative mx-2 mt-2 min-h-0 flex-1">{picture}</span>
      <span className="relative -mt-3 px-4 pt-7 pb-3" style={{ background: SHADE }}>{words}</span>
    </span>
  );
}

/** One collection as a picture that opens it. */
export function PictureCard({ c, s, detail, fallback, big, className = '' }: { c: Collection; s?: WorkoutsPageSettings; detail: ReactNode; fallback?: string; big?: boolean; className?: string }) {
  const [failed, setFailed] = useState<string>();
  const person = usePerson(c, s, failed);
  return (
    <Link to={`/workouts/c/${encodeURIComponent(c.key)}`} className={`relative isolate flex flex-col justify-end overflow-hidden rounded-3xl p-4 text-white transition-transform hover:brightness-110 active:scale-[.98] motion-reduce:transition-none ${className}`}>
      {person !== undefined ? <PersonCard person={person} name={nameOf(c)} detail={detail} big={big} onError={() => person && setFailed(sourceKey(person.picture.src))} /> : <>
        <DrawnCover c={c} s={s} fallback={fallback} />
        <span className={`relative line-clamp-2 leading-tight font-bold break-words ${SHADOW} ${big ? 'text-3xl' : 'text-lg'}`}>{nameOf(c)}</span>
        <span className={`relative mt-0.5 text-[15px] font-medium ${SHADOW}`}>{detail}</span>
      </>}
    </Link>
  );
}

/** The top of a collection's page: its picture, name and one line about it. */
export function CollectionHeader({ c, s, fallback, children }: { c: Collection; s?: WorkoutsPageSettings; fallback?: string; children: ReactNode }) {
  const [failed, setFailed] = useState<string>();
  const person = usePerson(c, s, failed);
  const words = <><h1 className={`relative text-3xl leading-tight font-bold break-words ${SHADOW}`}>{nameOf(c)}</h1><p className={`relative mt-1 ${SHADOW}`}>{textOf(c)}</p></>;
  if (person === undefined) {
    return (
      <header className="relative isolate flex min-h-60 flex-col justify-end overflow-hidden px-4 pt-20 pb-4 text-white md:mt-4 md:rounded-3xl">
        <DrawnCover c={c} s={s} fallback={fallback} />
        {children}
        {words}
      </header>
    );
  }
  return (
    <header className="relative isolate overflow-hidden pt-[max(.5rem,env(safe-area-inset-top))] text-white md:mt-4 md:rounded-3xl" style={{ background: STUDIO }}>
      {children}
      {/* Right of the back button on a phone. */}
      <div aria-hidden className="relative mr-4 ml-[34%] h-52 md:ml-[40%] md:h-64">{person && <CroppedPerson person={person} onError={() => setFailed(sourceKey(person.picture.src))} />}</div>
      <div className="relative -mt-3 px-4 pt-7 pb-4" style={{ background: SHADE }}>{words}</div>
    </header>
  );
}
