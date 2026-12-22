import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { axisTicks, formatBest, formatValue, type ExerciseHistory } from '../../domain/history/records';
import { t } from '../../i18n/en';

const HEIGHT = 190;
const PAD = { top: 12, right: 14, bottom: 26, left: 54 };
/** Above this many workouts the dots would touch, so only the picked one is drawn. */
const MAX_DOTS = 24;
const dayFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const fullFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

/** Best set per workout over time. Touch, hover or arrow keys pick a workout; its result is written above the line. */
export function ProgressChart({ h, name, format }: { h: Pick<ExerciseHistory, 'kind' | 'points'>; name: string; /** For results that aren't kg, reps or time. */ format?: (v: number) => string }) {
  const { kind, points } = h;
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number>();
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const last = points.length - 1;
  const current = Math.min(picked ?? last, last);
  // Time is stored in ms, but round axis values are whole seconds.
  const unit = kind === 'time' ? 1000 : 1;
  const ticks = axisTicks(points.map((p) => p.value / unit)).map((v) => v * unit);
  const [t0, t1] = [points[0].at, points[last].at];
  const x = (at: number) => PAD.left + ((at - t0) / (t1 - t0 || 1)) * (width - PAD.left - PAD.right);
  const y = (v: number) => HEIGHT - PAD.bottom - ((v - ticks[0]) / (ticks[ticks.length - 1] - ticks[0])) * (HEIGHT - PAD.top - PAD.bottom);

  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    setPicked(points.reduce((best, p, i) => (Math.abs(x(p.at) - px) < Math.abs(x(points[best].at) - px) ? i : best), 0));
  };
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (!step) return;
    e.preventDefault();
    setPicked(Math.max(0, Math.min(last, current + step)));
  };
  const on = points[current];

  return (
    <div>
      <p className="flex items-baseline justify-between gap-3" aria-live="polite">
        <span className="font-bold tabular-nums">{format ? format(on.value) : formatBest(kind, on)}</span>
        <span className="text-sm text-muted">{fullFmt.format(on.at)}</span>
      </p>
      <div ref={box} className="mt-2" style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg width={width} height={HEIGHT} role="img" tabIndex={0} aria-label={t.records.chartLabel(name, points.length)}
            className="block touch-pan-y rounded-lg outline-offset-2" onPointerDown={pick} onPointerMove={pick} onKeyDown={onKey}>
            {ticks.map((v) => (
              <g key={v}>
                <line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} stroke="var(--color-line)" />
                <text x={PAD.left - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill="var(--color-muted)" className="tabular-nums">{format ? v : formatValue(kind, v).replace(/ (reps?|min)$/, '')}</text>
              </g>
            ))}
            <text x={PAD.left} y={HEIGHT - 6} fontSize="12" fill="var(--color-muted)">{dayFmt.format(t0)}</text>
            <text x={width - PAD.right} y={HEIGHT - 6} textAnchor="end" fontSize="12" fill="var(--color-muted)">{dayFmt.format(t1)}</text>
            <line x1={x(on.at)} x2={x(on.at)} y1={PAD.top} y2={HEIGHT - PAD.bottom} stroke="var(--color-muted)" />
            <polyline points={points.map((p) => `${x(p.at)},${y(p.value)}`).join(' ')} fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            {points.map((p, i) => (i === current || points.length <= MAX_DOTS) && (
              <circle key={p.sessionId} cx={x(p.at)} cy={y(p.value)} r={i === current ? 6 : 4} fill="var(--color-accent)" stroke="var(--color-surface)" strokeWidth="2" />
            ))}
          </svg>
        )}
      </div>
    </div>
  );
}
