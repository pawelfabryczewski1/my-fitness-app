import type { Shares } from '../../domain/balance/goals';
import { DIMENSIONS } from '../../domain/balance/taxonomy';
import { t } from '../../i18n/en';

const tb = t.balance;
const W = 340;
const H = 280;
const C = { x: W / 2, y: H / 2 };
const R = 92;
const point = (i: number, r: number) => { const a = (Math.PI / 3) * i - Math.PI / 2; return { x: C.x + r * Math.cos(a), y: C.y + r * Math.sin(a) }; };
const path = (r: (i: number) => number) => DIMENSIONS.map((_, i) => { const p = point(i, r(i)); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; }).join(' ');

/** Six areas around a circle: your share filled, your target as a dashed line. Numbers are in whole percent. */
export function Radar({ now, target }: { /** Missing = nothing to show yet, only the target. */ now?: Shares; target: Shares }) {
  const top = Math.max(20, Math.ceil(Math.max(...DIMENSIONS.flatMap((d) => [now?.[d] ?? 0, target[d]])) / 10) * 10);
  const r = (v: number) => (v / top) * R;
  const label = now ? tb.radar(DIMENSIONS.map((d) => tb.radarRow(tb.areas[d], now[d], target[d])).join('. ')) : tb.radar(DIMENSIONS.map((d) => `${tb.areas[d]}: ${target[d]}%`).join('. '));
  return (
    <figure>
      <svg role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} className="mx-auto block w-full max-w-md">
        {[0.5, 1].map((k) => <polygon key={k} points={path(() => R * k)} fill="none" stroke="var(--color-line)" />)}
        {DIMENSIONS.map((d, i) => { const p = point(i, R); return <line key={d} x1={C.x} y1={C.y} x2={p.x} y2={p.y} stroke="var(--color-line)" />; })}
        {now && <polygon points={path((i) => r(now[DIMENSIONS[i]]))} fill="var(--color-accent)" fillOpacity="0.3" stroke="var(--color-accent)" strokeWidth="2" strokeLinejoin="round" />}
        <polygon points={path((i) => r(target[DIMENSIONS[i]]))} fill="none" stroke="var(--color-text)" strokeWidth="2" strokeDasharray="5 4" strokeLinejoin="round" />
        {now && DIMENSIONS.map((d, i) => { const p = point(i, r(now[d])); return <circle key={d} cx={p.x} cy={p.y} r="4.5" fill="var(--color-accent)" stroke="var(--color-surface)" strokeWidth="2" />; })}
        {DIMENSIONS.map((d, i) => {
          const p = point(i, R + 14);
          const side = i === 0 || i === 3 ? 'middle' : i < 3 ? 'start' : 'end';
          const y = i === 0 ? p.y - 16 : i === 3 ? p.y + 8 : p.y - 4;
          return (
            <text key={d} x={p.x} y={y} textAnchor={side} fontSize="14" fill="var(--color-muted)">{tb.areas[d]}
              <tspan x={p.x} dy="17" fontSize="15" fontWeight="700" fill="var(--color-text)">{(now ?? target)[d]}%</tspan>
            </text>
          );
        })}
      </svg>
      <figcaption className="flex flex-wrap justify-center gap-x-5 text-sm text-muted">
        {now && <span className="flex items-center gap-2"><span aria-hidden className="h-3 w-5 rounded-sm border-2 border-accent bg-accent/30" />{tb.you}</span>}
        <span className="flex items-center gap-2"><span aria-hidden className="w-5 border-t-2 border-dashed border-text" />{tb.target}</span>
      </figcaption>
    </figure>
  );
}
