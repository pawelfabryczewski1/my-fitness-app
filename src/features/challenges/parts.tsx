import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { pace, type Joined, type QuestProgress } from '../../domain/quests/progress';
import type { Measure, QuestDef } from '../../domain/quests/types';
import type { History } from '../../domain/quests/count';
import { t } from '../../i18n/en';
import { JourneyIcon } from '../journeys/JourneyIcon';
import { journeyTint } from '../journeys/tint';
import { amount, offer, rate, reachedLevels, rest, short, subtitle } from './format';
import { tour } from '../../ui/tour';

const tq = t.quests;
export const field = 'h-12 w-full min-w-0 rounded-xl border border-line bg-bg px-3 text-[17px]';
export const label = 'mb-1 block text-sm font-semibold text-muted';
export const main = 'min-h-14 w-full rounded-2xl bg-accent px-4 text-lg font-bold text-on-accent';
export const side = 'min-h-12 rounded-2xl bg-surface-2 px-4 font-semibold';

export const SectionTitle = ({ children, id }: { children: ReactNode; id?: string }) => <h2 id={id} className="text-sm font-bold uppercase tracking-wide text-muted">{children}</h2>;

export function Bar({ pct, tint, name, text, thin }: { pct: number; tint: string; name: string; text: string; thin?: boolean }) {
  return (
    <div className={`overflow-hidden rounded-full bg-line ${thin ? 'h-2' : 'h-3'}`} role="progressbar" aria-label={name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(pct * 100)} aria-valuetext={text}>
      <div className="h-full rounded-full" style={{ width: `${pct * 100}%`, background: tint }} />
    </div>
  );
}

/** "of 1,000 for level 3", or just "of 1,000". */
export const ofTarget = (def: QuestDef, p: QuestProgress) => (def.levels.length > 1 ? tq.forLevel(def.measure.kind === 'reps' ? short(def.measure, p.target) : amount(def.measure, p.target), p.level + 1) : tq.ofTarget(amount(def.measure, p.target)));

/** The number, the bar and what is left; the same on the list and the page itself. */
export function Numbers({ j, h, big }: { j: Joined; h: History; big?: boolean }) {
  const { def, p } = j;
  const m = def.measure;
  const at = p.status === 'active' ? pace(p, m, h) : undefined;
  const right = p.status === 'done' || p.status === 'expired' ? '' : at ? rate(m, at.need) : p.daysLeft === undefined ? tq.noDeadline : tq.daysLeft(p.daysLeft);
  return (
    <>
      <p className="flex flex-wrap items-baseline gap-x-2"><span className={`font-black tabular-nums ${big ? 'text-4xl' : 'text-[26px] leading-tight'}`}>{short(m, p.value)}</span><span className="text-muted">{ofTarget(def, p)}</span></p>
      <div className="mt-2"><Bar pct={p.pct} tint={journeyTint(def)} name={`${tq.progress}: ${def.name}`} text={tq.of(short(m, p.value), amount(m, p.target))} /></div>
      <p className="mt-2 flex flex-wrap justify-between gap-x-3 text-sm text-muted"><span>{p.status === 'done' ? <span className="font-semibold text-done"><span aria-hidden>✓ </span>{tq.status.done}</span> : tq.toGo(rest(m, p.left))}</span><span>{right}</span></p>
      {m.kind === 'streak' && p.status !== 'done' && <p className="text-sm text-muted">{tq.streakNow(p.current ?? 0)}</p>}
    </>
  );
}

export function QuestCard({ j, h }: { j: Joined; h: History }) {
  const { def, p, q } = j;
  return (
    <Link {...tour(`quests.${def.kind}-mine`)} to={`/challenges/${q.id}`} className="block rounded-2xl border border-line bg-surface p-4">
      <span className="flex items-center gap-3">
        <JourneyIcon icon={def.icon} tint={journeyTint(def)} className="size-11" />
        <span className="min-w-0 flex-1">
          <span className={`block text-sm font-semibold ${p.status === 'expired' || p.status === 'paused' ? 'text-ready' : 'text-muted'}`}>{subtitle(j)}</span>
          <span className="block text-lg leading-tight font-bold break-words">{def.name}</span>
        </span>
      </span>
      <div className="mt-3"><Numbers j={j} h={h} /></div>
    </Link>
  );
}

export function OfferCard({ def }: { def: QuestDef }) {
  return (
    <Link {...tour(`quests.${def.kind}-offer`)} to={`/challenges/${def.id}`} className="flex h-full items-center gap-3 rounded-2xl border border-line bg-surface p-4">
      <JourneyIcon icon={def.icon} tint={journeyTint(def)} className="size-11" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-muted">{offer(def)}</span>
        <span className="block text-lg leading-tight font-bold break-words">{def.name}</span>
        {def.levels.length > 1 && <span className="mt-0.5 block text-sm text-muted">{def.levels.map((n) => short(def.measure, n)).join(', ')}{def.measure.kind === 'streak' ? ` ${tq.unit.streak}` : ''}</span>}
      </span>
      <span aria-hidden className="text-xl text-muted">›</span>
    </Link>
  );
}

export function Levels({ def, p }: { def: QuestDef; p: QuestProgress }) {
  const tint = journeyTint(def);
  const done = reachedLevels(p);
  return (
    <ol {...tour('quest.levels')} className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(3.4rem,1fr))] gap-2" aria-label={tq.levels}>
      {p.levels.map((l, i) => (
        <li key={i} className="flex min-w-0 flex-col items-center text-center">
          <span aria-hidden className={`flex size-10 items-center justify-center rounded-full font-black ${l.reached ? 'text-white' : i === done ? 'border-3' : 'bg-surface-2 text-muted'}`} style={l.reached ? { background: tint } : i === done ? { borderColor: tint } : undefined}>{l.reached ? '✓' : i + 1}</span>
          <span className="sr-only">{tq.level(i + 1)}: </span>
          <span className="mt-1 text-[15px] leading-tight font-bold">{short(def.measure, l.target)}</span>
          <span className="text-sm text-muted">{l.on ? <><span className="sr-only">{tq.reached} </span>{shortDay(l.on)}</> : i === done ? tq.next : tq.later}</span>
        </li>
      ))}
    </ol>
  );
}
const shortDay = (d: string) => { const [, m, x] = d.split('-').map(Number); return `${x} ${new Date(Date.UTC(2000, m - 1, 1)).toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' })}`; };

/** What it asks per day, with a word of caution when that is far above what you did lately. */
export function PaceNote({ p, m, h }: { p: Pick<QuestProgress, 'left' | 'daysLeft'>; m: Measure; h: History }) {
  const x = pace(p, m, h);
  if (!x) return null;
  if (!x.heavy) return <p className="text-[15px] text-muted">{tq.pace(rate(m, x.need))}</p>;
  return (
    <p className="rounded-2xl bg-ready/10 p-3 text-[15px]">
      <span aria-hidden className="font-bold text-ready">! </span>{x.recent > 0 ? tq.heavy(rate(m, x.need), rate(m, x.recent)) : tq.heavyNew(rate(m, x.need))}
    </p>
  );
}

/** A whole number you type; empty stays empty, so nothing is ever filled in for you. */
export function NumberInput({ value, onChange, id, max = 1_000_000, ...rest }: { value: number | undefined; onChange: (n: number | undefined) => void; id?: string; max?: number; placeholder?: string; 'aria-label'?: string; className?: string }) {
  const [text, setText] = useState(value === undefined ? '' : String(value));
  const shown = text !== '' && Number(text) === value ? text : value === undefined ? '' : String(value);
  return (
    <input id={id} type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="off" value={shown} {...rest} className={`${field} ${rest.className ?? ''}`}
      onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 7); setText(v); onChange(v === '' ? undefined : Math.min(max, Number(v))); }} />
  );
}
