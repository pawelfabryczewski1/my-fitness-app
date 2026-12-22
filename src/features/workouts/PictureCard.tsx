import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../data/db';
import { BUILTIN_MEDIA_BASE } from '../../data/exerciseMedia';
import { BUILTIN_EXERCISE_MEDIA } from '../../data/seed/exerciseMedia';
import type { Collection } from '../../domain/discovery/collections';
import type { WorkoutsPageSettings } from '../../domain/types';
import { t } from '../../i18n/en';

/** Warm backgrounds behind the illustrations. The words sit on the dark lower part, so they read the same in every theme. */
const TINTS = ['#c9762f,#f2c79a', '#b98d5e,#f1dcc0', '#9c8a76,#e8ddcd', '#c08457,#f0d2b4', '#a89272,#efe2c9', '#b5714b,#eec5a8'];
const tint = (key: string) => TINTS[[...key].reduce((n, ch) => n + ch.charCodeAt(0), 0) % TINTS.length];

export const nameOf = (c: Collection) => c.label ?? t.discover.names[c.key] ?? c.key;
export const textOf = (c: Collection) => t.discover.texts[c.key] ?? t.discover.folderText;
export const illustrationOf = (exerciseId: string | undefined) => { const f = exerciseId && BUILTIN_EXERCISE_MEDIA[exerciseId]?.illustration?.file; return f ? BUILTIN_MEDIA_BASE + f : undefined; };

/** Your photo, or one of the two positions of an exercise illustration. Offline without a picture the background stays. */
export function CollectionPicture({ c, s, fallback }: { c: Collection; s?: WorkoutsPageSettings; fallback?: string }) {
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
          <img src={drawing} alt="" loading="lazy" decoding="async" onError={() => setFailed(drawing)} className="absolute top-0 h-full w-[200%] max-w-none brightness-110" style={{ left: right ? '-100%' : 0 }} />
        </span>
      )}
      <span className="absolute inset-0 bg-linear-to-t from-black/85 via-black/40 via-40% to-transparent to-75%" />
    </span>
  );
}

/** One collection as a picture that opens it. */
export function PictureCard({ c, s, detail, fallback, big, className = '' }: { c: Collection; s?: WorkoutsPageSettings; detail: ReactNode; fallback?: string; big?: boolean; className?: string }) {
  return (
    <Link to={`/workouts/c/${encodeURIComponent(c.key)}`} className={`relative isolate flex flex-col justify-end overflow-hidden rounded-3xl p-4 text-white transition-transform hover:brightness-110 active:scale-[.98] motion-reduce:transition-none ${className}`}>
      <CollectionPicture c={c} s={s} fallback={fallback} />
      <span className={`relative line-clamp-2 leading-tight font-bold break-words [text-shadow:0_1px_3px_rgb(0_0_0/.6)] ${big ? 'text-3xl' : 'text-lg'}`}>{nameOf(c)}</span>
      <span className="relative mt-0.5 text-[15px] font-medium [text-shadow:0_1px_3px_rgb(0_0_0/.6)]">{detail}</span>
    </Link>
  );
}
