import { Fragment, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { BodyView } from '../../domain/muscles/taxonomy';
import { t } from '../../i18n/en';
import { BACK_SHAPES, FRONT_SHAPES, type BodyShape } from './bodyShapes';
import { NONE, type Fill } from './fills';

const tm = t.muscles;
type Side = 'left' | 'right';
interface Box { x: number; y: number; w: number; h: number }
const FULL: Record<BodyView, Box> = { front: { x: 32, y: 84, w: 660, h: 1270 }, back: { x: 755, y: 84, w: 660, h: 1270 } };
const MAX_ZOOM = 3;

/** The deepest belly muscle can't be seen under the others, so it has its own cut-out beside the hip. */
const DEEP = {
  trunk: 'M548 880C540 930 560 962 555 1002C551 1034 538 1064 536 1100L684 1100C682 1064 669 1034 665 1002C660 962 680 930 672 880Z',
  muscle: ['M605 934C584 938 568 946 561 958C564 984 561 1010 553 1034C549 1050 548 1062 549 1074C566 1082 586 1086 605 1086Z', 'M615 934C636 938 652 946 659 958C656 984 659 1010 667 1034C671 1050 672 1062 671 1074C654 1082 634 1086 615 1086Z'],
  fibres: 'M571 966H602M569 990H602M566 1014H602M561 1038H602M559 1062H602M618 966H649M618 990H651M618 1014H654M618 1038H659M618 1062H661',
  leader: 'M596 872L520 760L472 640',
};

interface Props {
  view: BodyView;
  fillOf: (muscle: string) => Fill | undefined;
  /** Left out: a picture only. */
  onPick?: (muscle: string, side?: Side) => void;
  selected?: { muscle: string; side: 'both' | Side };
  labelOf?: (muscle: string, side?: Side) => string;
  label: string;
  className?: string;
}

const REST = 'color-mix(in oklab, var(--color-muted) 12%, var(--color-surface))';

/** One region per muscle and side, made of its own outlines. */
function regionsOf(shapes: BodyShape[]) {
  const m = new Map<string, { muscle: string; side: Side; d: string[] }>();
  for (const s of shapes) {
    if (!s.muscle || !s.side) continue;
    const key = `${s.muscle}-${s.side}`;
    const r = m.get(key) ?? { muscle: s.muscle, side: s.side, d: [] };
    r.d.push(s.d);
    m.set(key, r);
  }
  return [...m.values()];
}
const REGIONS = { front: regionsOf(FRONT_SHAPES), back: regionsOf(BACK_SHAPES) };
const SHAPES = { front: FRONT_SHAPES, back: BACK_SHAPES };

/** The body from the front or back; every muscle is a shape you can pick. Pinch or use the buttons to zoom. */
export function BodyFigure({ view, fillOf, onPick, selected, labelOf, label, className = '' }: Props) {
  const stripes = useId();
  const svg = useRef<SVGSVGElement>(null);
  const full = FULL[view];
  const [zoomed, setZoomed] = useState<{ view: BodyView; box: Box }>();
  const box = zoomed?.view === view ? zoomed.box : full;
  const isZoomed = box.w < full.w - 1;
  const outline = useMemo(() => SHAPES[view].map((s) => s.d).join(''), [view]);

  /** Keeps the picture inside its frame and between 1 and 3 times its size. */
  const show = (b: Box) => {
    const w = Math.min(full.w, Math.max(full.w / MAX_ZOOM, b.w));
    const h = (w / full.w) * full.h;
    setZoomed({ view, box: { w, h, x: Math.min(full.x + full.w - w, Math.max(full.x, b.x)), y: Math.min(full.y + full.h - h, Math.max(full.y, b.y)) } });
  };
  /** `at` keeps its place on the screen. */
  const zoomTo = (from: Box, factor: number, at: { x: number; y: number }) => {
    const w = Math.min(full.w, Math.max(full.w / MAX_ZOOM, from.w / factor));
    const k = w / from.w;
    show({ w, h: 0, x: at.x - (at.x - from.x) * k, y: at.y - (at.y - from.y) * k });
  };
  const button = (factor: number) => {
    const region = selected && REGIONS[view].filter((r) => r.muscle === selected.muscle);
    const el = isZoomed || !region?.length ? undefined : svg.current?.querySelector<SVGGElement>(`[data-muscle="${selected!.muscle}"]`)?.getBBox();
    zoomTo(box, factor, el ? { x: el.x + el.width / 2, y: el.y + el.height / 2 } : { x: box.x + box.w / 2, y: box.y + box.h / 2 });
  };

  // Two fingers zoom; one finger moves the picture once it is zoomed in, and scrolls the page otherwise.
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef<{ box: Box; mid: { x: number; y: number }; gap: number }>(undefined);
  const moved = useRef(false);
  const measure = () => {
    const p = [...fingers.current.values()];
    const mid = { x: p.reduce((n, q) => n + q.x, 0) / p.length, y: p.reduce((n, q) => n + q.y, 0) / p.length };
    return { mid, gap: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 };
  };
  const down = (e: PointerEvent) => {
    if (!fingers.current.size) moved.current = false;
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    start.current = { box, ...measure() };
  };
  const move = (e: PointerEvent) => {
    if (!fingers.current.has(e.pointerId) || !start.current || !svg.current) return;
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const { box: from, mid: a, gap } = start.current;
    const now = measure();
    if (fingers.current.size < 2 && !isZoomed) return;
    if (!moved.current && Math.hypot(now.mid.x - a.x, now.mid.y - a.y) < 6 && Math.abs(now.gap - gap) < 6) return;
    if (!moved.current) { moved.current = true; svg.current.setPointerCapture(e.pointerId); }
    const r = svg.current.getBoundingClientRect();
    const unit = from.h / r.height;
    const at = { x: from.x + from.w / 2 + (a.x - r.x - r.width / 2) * unit, y: from.y + (a.y - r.y) * unit };
    const w = Math.min(full.w, Math.max(full.w / MAX_ZOOM, gap ? from.w * (gap / now.gap) : from.w));
    const k = w / from.w;
    show({ w, h: 0, x: at.x - (at.x - from.x) * k - (now.mid.x - a.x) * unit * k, y: at.y - (at.y - from.y) * k - (now.mid.y - a.y) * unit * k });
  };
  const up = (e: PointerEvent) => {
    fingers.current.delete(e.pointerId);
    start.current = fingers.current.size ? { box, ...measure() } : undefined;
  };

  /** The cut-out is in a plain picture only when it has something to show. */
  const deep = view === 'front' && (!!onPick || !!fillOf('transverse'));
  const isOn = (r: { muscle: string; side?: Side }) => selected?.muscle === r.muscle && (selected.side === 'both' || !r.side || selected.side === r.side);
  // The end of a drag is not a tap.
  const pick = (muscle: string, side?: Side) => { if (!moved.current) onPick?.(muscle, side); };
  const region = (muscle: string, side: Side | undefined, d: string[]) => {
    const f = fillOf(muscle);
    const on = isOn({ muscle, side });
    return (
      <g key={`${muscle}-${side}`} data-muscle={muscle} data-side={side}
        {...(onPick && {
          role: 'button', tabIndex: 0, 'aria-pressed': on, 'aria-label': labelOf?.(muscle, side) ?? muscle, onClick: () => pick(muscle, side),
          onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(muscle, side); } },
        })}
        className={onPick ? 'group cursor-pointer outline-none' : undefined}>
        {d.map((p) => (
          <Fragment key={p}>
            <path d={p} fill={f?.fill ?? NONE} stroke="none" strokeWidth="7" strokeLinejoin="round" paintOrder="stroke"
              className="transition-[fill] duration-200 group-focus-visible:stroke-[var(--color-text)]" />
            {f?.striped && <path d={p} fill={`url(#${stripes})`} pointerEvents="none" />}
          </Fragment>
        ))}
      </g>
    );
  };

  return (
    <div className={`relative ${className}`}>
      <svg ref={svg} viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} className="mx-auto block h-full max-w-full select-none"
        style={onPick && { touchAction: isZoomed ? 'none' : 'pan-y' }} role={onPick ? 'group' : 'img'} aria-label={label}
        {...(onPick && { onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up })}>
        <defs>
          <pattern id={stripes} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="14" fill="var(--color-surface)" fillOpacity=".55" /></pattern>
        </defs>
        {/* One outline of all shapes together makes the body behind the muscles. */}
        <path d={outline} fill={REST} stroke={REST} strokeWidth="20" strokeLinejoin="round" />
        {SHAPES[view].filter((s) => !s.muscle).map((s) => <path key={s.d} d={s.d} fill="color-mix(in oklab, var(--color-muted) 18%, var(--color-surface))" />)}
        {deep && (
          <g>
            <path d={DEEP.leader} fill="none" stroke="var(--color-muted)" strokeWidth="3" strokeDasharray="4 8" strokeLinecap="round" />
            <path d={DEEP.trunk} fill={REST} />
          </g>
        )}
        {/* A little room around thin muscles, so a fingertip finds them; below the muscles, so none loses its own area. */}
        {onPick && REGIONS[view].map((r) => <path key={`${r.muscle}-${r.side}`} d={r.d.join('')} fill="none" stroke="transparent" strokeWidth="24" pointerEvents="stroke" onClick={() => pick(r.muscle, r.side)} />)}
        {REGIONS[view].map((r) => region(r.muscle, r.side, r.d))}
        {deep && (
          <g>
            {region('transverse', undefined, DEEP.muscle)}
            <path d={DEEP.fibres} stroke="var(--color-surface)" strokeOpacity=".6" strokeWidth="3" pointerEvents="none" />
            {onPick && <text x="610" y="1138" textAnchor="middle" fontSize="28" fill="var(--color-muted)">{tm.deepLayer}</text>}
          </g>
        )}
        {/* The chosen region once more on top, with a thick outline that no neighbour covers. */}
        {selected && [...REGIONS[view], ...(view === 'front' ? [{ muscle: 'transverse', side: undefined, d: DEEP.muscle }] : [])].filter(isOn).map((r) => (
          <g key={`${r.muscle}-${r.side}`} pointerEvents="none" strokeLinejoin="round" fill={fillOf(r.muscle)?.fill ?? NONE}>
            <path d={r.d.join('')} stroke="var(--color-bg)" strokeWidth="24" /><path d={r.d.join('')} stroke="var(--color-text)" strokeWidth="14" paintOrder="stroke" />
          </g>
        ))}
        {onPick && (
          <g fontSize="30" fontWeight="700" fill="var(--color-muted)" aria-hidden textAnchor="middle">
            <text x={full.x + 130} y="130">{view === 'front' ? tm.rightShort : tm.leftShort}</text>
            <text x={full.x + full.w - 130} y="130">{view === 'front' ? tm.leftShort : tm.rightShort}</text>
          </g>
        )}
      </svg>
      {onPick && (
        <div className="absolute top-0 right-0 flex flex-col gap-1">
          <button type="button" onClick={() => button(1.6)} disabled={box.w <= full.w / MAX_ZOOM + 1} aria-label={tm.zoomIn} className="flex size-11 items-center justify-center rounded-xl bg-surface-2 text-xl font-bold disabled:opacity-40">+</button>
          <button type="button" onClick={() => button(1 / 1.6)} disabled={!isZoomed} aria-label={tm.zoomOut} className="flex size-11 items-center justify-center rounded-xl bg-surface-2 text-xl font-bold disabled:opacity-40">−</button>
        </div>
      )}
    </div>
  );
}
