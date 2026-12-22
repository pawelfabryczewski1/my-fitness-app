import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { barTicks } from '../../domain/history/barTicks';
import { t } from '../../i18n/en';

const HEIGHT = 170;
const PAD = { top: 10, right: 4, bottom: 24, left: 48 };
/** Room one label under the bars needs. */
const LABEL_WIDTH = 62;

export interface Bar { key: string; /** Under the bar. */ short: string; /** Above the chart and in the numbers. */ long: string; value: number; /** Still running: drawn lighter. */ running?: boolean }

interface Props {
  title: string;
  help: string;
  bars: Bar[];
  /** Step sizes an axis may use, smallest first. */
  steps: number[];
  axis: (value: number) => string;
  format: (value: number) => string;
}

/** Bars over time. Touch, hover or arrow keys pick one; its number is written above the chart. */
export function BarChart({ title, help, bars, steps, axis, format }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<string>();
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const last = bars.length - 1;
  const found = bars.findIndex((b) => b.key === picked);
  const current = found < 0 ? last : found;
  const on = bars[current];
  const ticks = barTicks(Math.max(...bars.map((b) => b.value)), steps);
  const slot = (width - PAD.left - PAD.right) / bars.length;
  const thick = Math.min(28, slot * 0.75, Math.max(1, slot - 2));
  const y = (v: number) => HEIGHT - PAD.bottom - (v / ticks[ticks.length - 1]) * (HEIGHT - PAD.top - PAD.bottom);
  const mid = (i: number) => PAD.left + slot * (i + 0.5);
  // Every nth label, counted back from the newest bar, so they never touch.
  const every = Math.max(1, Math.ceil(LABEL_WIDTH / slot));

  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left - PAD.left;
    setPicked(bars[Math.max(0, Math.min(last, Math.floor(px / slot)))].key);
  };
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (!step) return;
    e.preventDefault();
    setPicked(bars[Math.max(0, Math.min(last, current + step))].key);
  };
  const label = (b: Bar) => `${b.long}${b.running ? `, ${t.stats.soFar}` : ''}`;

  return (
    <section className="min-w-0 rounded-2xl bg-surface p-4">
      <h3 className="text-[17px] font-semibold">{title}</h3>
      <p className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3" aria-live="polite">
        <span className="text-xl font-bold tabular-nums">{format(on.value)}</span>
        <span className="text-sm text-muted">{label(on)}</span>
      </p>
      <div ref={box} className="mt-2" style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg width={width} height={HEIGHT} role="img" tabIndex={0} aria-label={t.stats.chartLabel(title, bars.length)}
            className="block touch-pan-y rounded-lg outline-offset-2" onPointerDown={pick} onPointerMove={pick} onKeyDown={onKey}>
            {ticks.map((v) => (
              <g key={v}>
                <line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} stroke="var(--color-line)" />
                <text x={PAD.left - 6} y={y(v) + 4} textAnchor="end" fontSize="12" fill="var(--color-muted)" className="tabular-nums">{axis(v)}</text>
              </g>
            ))}
            <rect x={mid(current) - slot / 2} y={PAD.top} width={slot} height={HEIGHT - PAD.top - PAD.bottom} fill="var(--color-surface-2)" />
            {bars.map((b, i) => {
              const h = y(0) - y(b.value);
              const r = Math.min(4, thick / 2, h);
              const x = mid(i) - thick / 2;
              return (
                <g key={b.key}>
                  {h > 0 && <path d={`M${x},${y(0)}v${r - h}q0,${-r} ${r},${-r}h${thick - 2 * r}q${r},0 ${r},${r}v${h - r}z`} fill="var(--color-accent)" fillOpacity={b.running ? 0.45 : 1} />}
                  {(last - i) % every === 0 && mid(i) > PAD.left && (
                    <text x={Math.min(mid(i), width - 22)} y={HEIGHT - 6} textAnchor="middle" fontSize="12" fill="var(--color-muted)">{b.short}</text>
                  )}
                </g>
              );
            })}
          </svg>
        )}
      </div>
      <p className="mt-1 text-sm text-muted">{help}</p>
      <details className="group">
        <summary className="flex min-h-11 cursor-pointer items-center text-[15px] font-semibold text-accent">{t.stats.numbers}<span aria-hidden className="ml-2 transition-transform group-open:rotate-90">›</span></summary>
        <ul className="max-h-64 overflow-y-auto">
          {[...bars].reverse().map((b) => (
            <li key={b.key} className="flex justify-between gap-3 border-t border-line py-2 text-[15px]"><span className="text-muted">{label(b)}</span><span className="font-semibold tabular-nums">{format(b.value)}</span></li>
          ))}
        </ul>
      </details>
    </section>
  );
}

/** Named amounts, each written next to its bar. */
export function ShareBars({ title, help, rows, format }: { title: string; help: string; rows: { key: string; label: string; value: number }[]; format: (value: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section className="min-w-0 rounded-2xl bg-surface p-4">
      <h3 className="text-[17px] font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted">{help}</p>
      <ul className="mt-3 space-y-3">
        {rows.map((r) => (
          <li key={r.key}>
            <div className="flex justify-between gap-3 text-[15px]"><span className="min-w-0">{r.label}</span><span className="shrink-0 font-semibold tabular-nums">{format(r.value)}</span></div>
            <div aria-hidden className="mt-1 h-2.5 rounded-r bg-accent" style={{ width: `${(r.value / max) * 100}%`, minWidth: r.value ? 3 : 0 }} />
          </li>
        ))}
      </ul>
    </section>
  );
}
