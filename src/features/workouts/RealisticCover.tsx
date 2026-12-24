import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useAllVisuals } from '../../data/exerciseMedia';
import { useExerciseMap } from '../../data/hooks';
import { crossOriginFor } from '../../data/mediaBase';
import { cropRatio, cropSide, findPositions, MIN_SIDE, moveCrop, shapeCrop, SHAPES, sizeCrop, type Crop } from '../../domain/discovery/photoCovers';
import { realisticOnly, type VisualRef } from '../../domain/media/exerciseMedia';
import { EMPTY_FILTERS, searchExercises } from '../../domain/search/search';
import type { Exercise } from '../../domain/types';
import { t } from '../../i18n/en';
import { SearchField } from '../../ui/SearchField';
import { Sheet } from '../../ui/Sheet';
import { useSourceUrl } from '../media/ExerciseVisual';
import { PersonCard, type Person } from './PictureCard';

const td = t.discover;
interface Choice { exerciseId: string; crop: Crop }

/** Pick an exercise that has a realistic picture, then the person in it. New imports are in the list by themselves. */
export function RealisticCoverSheet({ name, detail, current, onChoose, onClose }: { name: string; detail: string; current?: Partial<Choice>; onChoose: (c: Choice) => void; onClose: () => void }) {
  const exMap = useExerciseMap();
  const visuals = useAllVisuals('realistic');
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState(current?.crop ? current.exerciseId : undefined);
  const pictures = useMemo(() => {
    const m = new Map<string, VisualRef>();
    for (const [id, v] of visuals ?? []) { const r = realisticOnly(v).illustration; if (r) m.set(id, r); }
    return m;
  }, [visuals]);
  const found = useMemo(() => searchExercises([...(exMap?.values() ?? [])].filter((x) => pictures.has(x.id)), q, EMPTY_FILTERS, new Set()), [exMap, pictures, q]);

  const picture = picked ? pictures.get(picked) : undefined;
  if (picked && picture) {
    return (
      <PositionSheet key={picked} exercise={exMap?.get(picked)} picture={picture} start={picked === current?.exerciseId ? current.crop : undefined} name={name} detail={detail}
        onSave={(crop) => onChoose({ exerciseId: picked, crop })} onClose={() => setPicked(undefined)} />
    );
  }
  return (
    <Sheet title={td.realisticTitle} onClose={onClose}>
      <SearchField value={q} onChange={setQ} placeholder={td.realisticSearch} className="mb-3" />
      {/* Keeps its height while the results change. */}
      <div className="min-h-[50dvh]">
        {visuals && exMap && found.length === 0 && <p className="py-6 text-center text-muted">{td.realisticNone}</p>}
        <ul className="grid grid-cols-2 gap-2 pb-4 sm:grid-cols-3">
          {found.map((x) => (
            <li key={x.id}>
              <button onClick={() => setPicked(x.id)} aria-pressed={!!current?.crop && current.exerciseId === x.id} className={`w-full overflow-hidden rounded-xl border-2 text-left ${current?.crop && current.exerciseId === x.id ? 'border-accent' : 'border-line'}`}>
                <Thumb picture={pictures.get(x.id)!} />
                <span className="line-clamp-2 min-h-12 px-2 py-1 text-sm leading-snug font-medium">{x.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Sheet>
  );
}

function Thumb({ picture }: { picture: VisualRef }) {
  const url = useSourceUrl(picture.thumb ?? picture.src);
  return <span className="block aspect-video w-full bg-[#dbdae0]">{url && <img crossOrigin={crossOriginFor(url)} src={url} alt="" loading="lazy" decoding="async" className="size-full object-contain" />}</span>;
}

/** The person to start with: the last position, which is usually the one that shows the exercise. */
function firstCrop(img: HTMLImageElement): Crop {
  const whole = { x: 0, y: 0, w: 1, h: 1 };
  const w = 240;
  const h = Math.round((w * img.naturalHeight) / img.naturalWidth);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || !h) return whole;
  ctx.drawImage(img, 0, 0, w, h);
  return findPositions(ctx.getImageData(0, 0, w, h).data, w, h).at(-1) ?? whole;
}

function PositionSheet({ exercise, picture, start, name, detail, onSave, onClose }: { exercise?: Exercise; picture: VisualRef; start?: Crop; name: string; detail: string; onSave: (c: Crop) => void; onClose: () => void }) {
  const url = useSourceUrl(picture.src);
  const [crop, setCrop] = useState(start);
  const [ratio, setRatio] = useState(3 / 2);
  const image = useRef<HTMLImageElement>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const change = (f: (c: Crop) => Crop) => setCrop((c) => c && f(c));
  useEffect(() => { if (url === null) onClose(); }, [url, onClose]);

  const move = (e: PointerEvent) => {
    const all = fingers.current;
    const before = all.get(e.pointerId);
    const box = image.current?.getBoundingClientRect();
    if (!before || !box?.width) return;
    const now = { x: e.clientX, y: e.clientY };
    const other = [...all].find(([id]) => id !== e.pointerId)?.[1];
    all.set(e.pointerId, now);
    const share = other ? 2 : 1; // with two fingers the middle moves half as far as one of them
    const spread = other ? Math.hypot(before.x - other.x, before.y - other.y) / Math.max(1, Math.hypot(now.x - other.x, now.y - other.y)) : 1;
    change((c) => moveCrop(sizeCrop(c, cropSide(c) * spread), (before.x - now.x) / box.width / share, (before.y - now.y) / box.height / share));
  };
  const lift = (e: PointerEvent) => { fingers.current.delete(e.pointerId); };
  const key = (e: KeyboardEvent) => {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!by) return;
    e.preventDefault();
    change((c) => moveCrop(c, -by[0] * c.w * 0.04, -by[1] * c.h * 0.04)); // the picture follows the arrow, like a drag
  };
  const shape = crop ? cropRatio(crop, ratio) : 1;
  return (
    <Sheet title={td.cropTitle(exercise?.name ?? '')} onClose={onClose}
      footer={<button disabled={!crop} onClick={() => crop && onSave(crop)} className="mb-3 min-h-14 w-full rounded-2xl bg-accent font-bold text-on-accent disabled:opacity-50">{td.useCover}</button>}>
      <p className="-mt-1 mb-2 text-muted">{td.cropHint}</p>
      <div role="group" tabIndex={0} aria-label={td.cropArea} onKeyDown={key}
        onPointerDown={(e) => { if (fingers.current.size < 2) { e.currentTarget.setPointerCapture(e.pointerId); fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); } }}
        onPointerMove={move} onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift}
        className="relative flex h-44 cursor-grab sm:h-64 touch-none items-center justify-center overflow-hidden rounded-2xl bg-[#dbdae0] select-none active:cursor-grabbing" style={{ containerType: 'size' }}>
        {url && (
          <div className="relative shrink-0" style={{ width: `min(88cqw, calc(88cqh * ${shape}))`, aspectRatio: String(shape) }}>
            <img ref={image} crossOrigin={crossOriginFor(url)} src={url} alt="" draggable={false}
              onLoad={(e) => { const i = e.currentTarget; setRatio(i.naturalWidth / i.naturalHeight); setCrop((c) => c ?? firstCrop(i)); }}
              className="absolute max-w-none" style={crop ? { width: `${100 / crop.w}%`, height: `${100 / crop.h}%`, left: `${(-100 * crop.x) / crop.w}%`, top: `${(-100 * crop.y) / crop.h}%` } : { opacity: 0 }} />
            <span aria-hidden className="absolute inset-0 rounded-lg outline-2 outline-white [box-shadow:0_0_0_100vmax_rgb(0_0_0/.6)]" />
          </div>
        )}
      </div>
      {crop && (
        <div className="grid grid-cols-[1fr_9rem] items-center gap-4 py-3">
          <div>
          <Slider label={td.zoom} min={0} max={Math.log(1 / MIN_SIDE)} value={Math.log(1 / cropSide(crop))} onChange={(v) => change((c) => sizeCrop(c, Math.exp(-v)))} />
          <Slider label={td.shape} min={Math.log(SHAPES.min)} max={Math.log(SHAPES.max)} value={Math.log(shape)} onChange={(v) => change((c) => shapeCrop(c, Math.exp(v), ratio))} />
          </div>
          <Preview person={{ picture, crop }} name={name} detail={detail} className="h-40" />
        </div>
      )}
      <h3 className="pb-1 text-sm font-semibold tracking-wide text-muted uppercase">{td.preview}</h3>
      <Preview person={crop ? { picture, crop } : null} name={name} detail={detail} big className="mb-4 h-48" />
    </Sheet>
  );
}

function Preview({ className, ...card }: { person: Person | null; name: string; detail: string; big?: boolean; className: string }) {
  return <div aria-hidden className={`relative overflow-hidden rounded-3xl text-white ${className}`}><PersonCard {...card} /></div>;
}

function Slider({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <input type="range" min={min} max={max} step={(max - min) / 100} value={value} onChange={(e) => onChange(Number(e.target.value))} className="block h-11 w-full accent-[var(--color-accent)]" />
    </label>
  );
}
