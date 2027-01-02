// How demanding a session is: the small meter on a card, the 0–10 choice, and the words that go with them.
import { bandOf, type EffortEstimate } from '../../domain/planner/effort';
import type { PlanItem } from '../../domain/planner/plan';
import { t } from '../../i18n/en';
import { choice } from './fields';
import { bandMark } from './look';

const te = t.planner.v2.effort;
export const bandName = (n: number) => te.bands[bandOf(n)];

/** Ten small steps. Only a picture: the number stands beside it. */
export function Steps({ n, className = '' }: { n: number; className?: string }) {
  return (
    <span aria-hidden className={`inline-flex h-2 w-12 shrink-0 gap-px ${className}`}>
      {Array.from({ length: 10 }, (_, k) => <span key={k} className="h-full flex-1 rounded-[1px]" style={k < n ? { background: bandMark(bandOf(n)) } : { background: 'currentColor', opacity: 0.22 }} />)}
    </span>
  );
}

export interface ShownEffort { value?: number; reported: boolean; provisional?: boolean; /** Done, but nobody said how it was. */ ask?: boolean }
/** What a card shows: what you reported once it is done, until then what is expected. */
export function shownEffort(i: PlanItem): ShownEffort | undefined {
  if (i.source === 'busy' || (!i.expected && !i.session && !i.adhoc) || i.status === 'skipped') return undefined;
  if (i.au !== undefined) return undefined;
  if (i.status === 'completed') return i.reported !== undefined ? { value: i.reported, reported: true } : { reported: true, ask: true };
  return { value: i.expected?.value, reported: false, provisional: i.expected?.provisional };
}
export function effortWords(e: ShownEffort): string {
  if (e.value === undefined) return e.ask ? te.sayRate : te.sayNone;
  return te.say(e.value, bandName(e.value).toLowerCase(), e.reported ? te.reported : e.provisional ? te.provisionalWord : te.estimated);
}
const lead = (e: ShownEffort, long: boolean) => (e.reported ? '' : e.provisional ? `${long ? te.provisional : te.provShort} ` : `${te.est} `);

/** "Est. 7/10 · Hard", with the meter. */
export function EffortMark({ e, long = false, top = false }: { e: ShownEffort; long?: boolean; /** The highest of several. */ top?: boolean }) {
  return (
    <span className="inline-flex max-w-full flex-wrap items-center gap-x-1.5 tabular-nums">
      {e.value === undefined ? <><span aria-hidden>–</span><span>{e.ask ? te.rate : te.set}</span></> : <><Steps n={e.value} /><span className="whitespace-nowrap">{top && `${te.top} `}{lead(e, long)}{te.of10(e.value)}</span><span className="whitespace-nowrap">{long && <span aria-hidden>· </span>}{bandName(e.value)}</span></>}
      <span className="sr-only">{e.value !== undefined && e.provisional ? te.provisionalNote : ''}</span>
    </span>
  );
}

/** 0 to 10. Nothing is chosen until you choose; a second tap takes it back. */
export function EffortPicker({ value, onChange, label, max = 10 }: { value?: number; onChange: (n: number | undefined) => void; label: string; max?: number }) {
  return (
    <div>
      <div role="group" aria-label={label} className="grid grid-cols-6 gap-1.5 min-[640px]:grid-cols-11">
        {Array.from({ length: max + 1 }, (_, n) => <button key={n} type="button" aria-pressed={value === n} aria-label={`${n}, ${te.anchors[n] ?? bandName(n)}`} onClick={() => onChange(value === n ? undefined : n)} className={`${choice(value === n)} text-lg tabular-nums`}>{n}</button>)}
      </div>
      <p role="status" className="mt-1.5 flex min-h-6 items-center gap-2 text-[15px]">{value === undefined ? <span className="text-muted">0 = {te.anchors[0].toLowerCase()} · 10 = {te.anchors[10].toLowerCase()}</span> : <><Steps n={value} /><span className="font-semibold">{value}/10 · {bandName(value)}</span></>}</p>
    </div>
  );
}

/** Where a number comes from, in plain words. */
export function sourceText(e: EffortEstimate | undefined, external: boolean): string {
  switch (e?.source) {
    case 'set': return te.source.set;
    case 'series': return te.source.series;
    case 'history': return te.source.history(e.count ?? 0);
    case 'curated': return te.source.curated;
    case 'stations': return `${te.source.stations(Math.round((e.coverage ?? 0) * 100))}${e.provisional ? ` ${te.provisionalNote}` : ''}`;
    default: return external ? te.source.external : te.source.none;
  }
}
