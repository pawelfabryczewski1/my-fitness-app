import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Shares } from '../../domain/balance/goals';
import { DIMENSIONS, type Dimension } from '../../domain/balance/taxonomy';
import { formatDuration } from '../../domain/summary/summary';
import { t } from '../../i18n/en';

const tb = t.balance;
const MIN = 60_000;
export const H2 = 'text-lg font-bold';
export const box = 'rounded-2xl bg-surface p-4';
export const time = (ms: number) => (ms ? formatDuration(Math.max(1, Math.round(ms / MIN)) * 60) : '0 min');
export const areaLink = (d: Dimension, period?: string | null) => `/balance?area=${d}${period ? `&period=${period}` : ''}`;

export function BackBar({ to, title, onBack }: { to: string; title: string; onBack?: () => void }) {
  return (
    <div className="flex min-h-12 items-center gap-1">
      <Link to={to} onClick={onBack} className="-ml-2 flex min-h-12 shrink-0 items-center px-2 text-lg text-accent">‹ {tb.back}</Link>
      <h1 className="min-w-0 flex-1 text-right text-lg font-bold leading-tight">{title}</h1>
    </div>
  );
}

export function Segments<T extends string>({ label, options, value, onPick, names }: { label: string; options: readonly T[]; value: T; onPick: (v: T) => void; names: Record<T, string> }) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-xl bg-bg p-1">
      {options.map((o) => <button key={o} type="button" aria-pressed={value === o} onClick={() => onPick(o)} className={`min-h-11 min-w-0 flex-1 rounded-lg px-2 text-[15px] font-semibold leading-tight ${value === o ? 'bg-accent text-on-accent' : 'text-muted'}`}>{names[o]}</button>)}
    </div>
  );
}

/** Six bars in whole percent. With a target, a line on every bar marks it. */
export function MixBars({ now, target, hideEmpty, link }: { now: Shares; target?: Shares; hideEmpty?: boolean; link?: (d: Dimension) => string }) {
  const rows = DIMENSIONS.filter((d) => !hideEmpty || now[d] > 0);
  const top = Math.max(10, ...rows.flatMap((d) => [now[d], target?.[d] ?? 0]));
  return (
    <ul className={target ? 'space-y-1' : ''}>
      {rows.map((d) => {
        const body: ReactNode = (
          <>
            <span aria-hidden className="flex items-baseline justify-between gap-3 text-[15px]"><span className="font-semibold">{tb.areas[d]}</span><span className="tabular-nums"><span className="font-semibold">{now[d]}%</span>{target && <span className="text-muted"> / {target[d]}%</span>}</span></span>
            <span aria-hidden className="relative mt-1 block h-2.5">
              <span className="absolute inset-y-0 left-0 rounded-r bg-accent" style={{ width: `${(now[d] / top) * 100}%`, minWidth: now[d] ? 3 : 0 }} />
              {target && <span className="absolute -inset-y-1 w-0.5 bg-text" style={{ left: `calc(${(target[d] / top) * 100}% - ${target[d] === top ? 2 : 1}px)` }} />}
            </span>
            <span className="sr-only">{target ? tb.bar(tb.areas[d], now[d], target[d]) : `${tb.areas[d]}: ${now[d]}%`}</span>
          </>
        );
        return <li key={d}>{link ? <Link to={link(d)} className="block min-h-11 py-1.5">{body}</Link> : <span className="block py-1.5">{body}</span>}</li>;
      })}
    </ul>
  );
}
