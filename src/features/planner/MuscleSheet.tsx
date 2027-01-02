import { useMemo, useState } from 'react';
import { plusDays } from '../../domain/calendar/time';
import { AREA_KEYS, exposure, type Area } from '../../domain/planner/exposure';
import { t } from '../../i18n/en';
import { gapLen } from '../../i18n/plannerV2.en';
import { fmtDay } from '../calendar/calendarUI';
import { choice } from './fields';
import type { Plan } from './plannerUI';
import { Frame } from './ReviewSheet';
import { weekRange } from './WeekSummary';
import { daysOf } from './WeekBoard';

const tm = t.planner.v2.muscles;
const clockLen = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;
/** When each part of the body works: seconds of exercise by area and day, each number open to what it is made of. */
export function MuscleSheet({ plan, week: first, onClose }: { plan: Plan; week: string; onClose: () => void }) {
  const [week, setWeek] = useState(first);
  const [view, setView] = useState<'table' | 'list'>('table');
  const [logged, setLogged] = useState(false);
  const [cell, setCell] = useState<{ area: Area; date: string }>();
  const days = daysOf(week);
  const x = useMemo(() => {
    const items = plan.counted(week, plusDays(week, 6));
    const sessions = new Map(plan.data.sessions.map((s) => [s.id, s]));
    const done = (i: (typeof items)[number]) => i.session ?? sessions.get(i.entry?.completedSessionId ?? '');
    return exposure(logged ? items.filter((i) => i.status === 'completed') : items.filter((i) => !i.session), (i) => (logged ? done(i)?.circuitSnapshot : undefined) ?? (i.entry ? plan.data.circuits.get(i.entry.workoutId) : undefined), plan.ctx.exMap);
  }, [plan, week, logged]);
  const head = (d: string) => fmtDay(d, { weekday: 'long', day: 'numeric', month: 'long' });
  const picked = cell && x.cells[cell.area][cell.date];
  const shade = (s: number) => `color-mix(in srgb, var(--color-accent) ${Math.round(12 + 48 * (s / Math.max(1, x.most)))}%, var(--color-surface))`;
  const move = (n: number) => { setWeek(plusDays(week, n)); setCell(undefined); };
  return (
    <Frame title={tm.title} onClose={onClose}>
      <div className="flex items-center"><button type="button" onClick={() => move(-7)} aria-label={t.calendar.prev} className="size-11 text-2xl text-muted">‹</button><p role="status" className="flex-1 text-center font-semibold">{weekRange(week)}</p><button type="button" onClick={() => move(7)} aria-label={t.calendar.next} className="size-11 text-2xl text-muted">›</button></div>
      <div className="grid grid-cols-2 gap-2">
        <div role="group" aria-label={tm.title} className="grid grid-cols-2 gap-1">{([false, true] as const).map((v) => <button key={String(v)} type="button" aria-pressed={logged === v} onClick={() => { setLogged(v); setCell(undefined); }} className={choice(logged === v)}>{tm.series[v ? 'logged' : 'planned']}</button>)}</div>
        <div role="group" aria-label={`${tm.table}, ${tm.list}`} className="grid grid-cols-2 gap-1">{(['table', 'list'] as const).map((v) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={choice(view === v)}>{tm[v]}</button>)}</div>
      </div>
      <p className="text-[15px] text-muted" role="status">{tm.coverage(x.mapped, x.app, x.external)}</p>
      {!x.most ? <p className="rounded-2xl bg-surface p-4">{tm.none}</p> : view === 'table' ? (
        <div role="region" aria-label={tm.title} tabIndex={0} data-scroll-x className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[20.25rem] table-fixed border-separate border-spacing-0.5 text-center text-[12px] tabular-nums">
            <thead><tr><th scope="col" className="w-17 text-left font-normal text-muted">{tm.area}</th>{days.map((d) => <th key={d} scope="col" className="py-1 font-semibold"><span aria-hidden>{fmtDay(d, { weekday: 'narrow' })}<span className="block font-normal text-muted">{Number(d.slice(8))}</span></span><span className="sr-only">{head(d)}</span></th>)}</tr></thead>
            <tbody>{AREA_KEYS.map((a) => <tr key={a}><th scope="row" className="pl-1 text-left leading-tight font-semibold">{tm.areas[a]}</th>{days.map((d) => { const c = x.cells[a][d]; const on = cell?.area === a && cell.date === d; return <td key={d} className="p-0">{c ? <button type="button" aria-pressed={on} onClick={() => setCell(on ? undefined : { area: a, date: d })} aria-label={tm.cell(tm.areas[a], head(d), gapLen(c.seconds))} className={`h-11 w-full rounded-md font-semibold ${on ? 'ring-2 ring-accent' : ''}`} style={{ background: shade(c.seconds) }}>{clockLen(c.seconds)}</button> : <span aria-hidden className="flex h-11 items-center justify-center text-muted">·</span>}</td>; })}</tr>)}</tbody>
          </table>
        </div>
      ) : (
        <ul className="space-y-2">{days.filter((d) => AREA_KEYS.some((a) => x.cells[a][d])).map((d) => <li key={d} className="rounded-2xl border border-line p-3"><p className="font-bold">{head(d)}</p><ul>{AREA_KEYS.filter((a) => x.cells[a][d]).map((a) => <li key={a}><button type="button" aria-pressed={cell?.area === a && cell.date === d} onClick={() => setCell({ area: a, date: d })} className="flex min-h-11 w-full items-center justify-between rounded-lg px-1"><span>{tm.areas[a]}</span><span className="font-semibold tabular-nums">{gapLen(x.cells[a][d].seconds)} ›</span></button></li>)}</ul></li>)}</ul>
      )}
      {cell && picked && <Detail key={`${cell.area}${cell.date}`} title={tm.cell(tm.areas[cell.area], head(cell.date), gapLen(picked.seconds))} rows={picked.rows} note={logged ? tm.fromDone : tm.from} />}
      <p className="text-sm text-muted">{tm.about}</p>
    </Frame>
  );
}
function Detail({ title, rows, note }: { title: string; rows: ReturnType<typeof exposure>['cells'][Area][string]['rows']; note: string }) {
  const groups = [...new Set(rows.map((r) => r.i))];
  return (
    <section aria-label={title} ref={(el) => el?.scrollIntoView({ block: 'nearest' })} className="rounded-2xl border border-accent p-3">
      <h3 className="font-bold" role="status">{title}</h3>
      {groups.map((i) => <div key={i.id} className="mt-2"><p className="font-semibold">{i.name}{i.startTime ? `, ${i.startTime}` : ''}</p><ul className="text-[15px]">{rows.filter((r) => r.i === i).map((r) => <li key={r.exerciseId} className="flex justify-between gap-3 border-t border-line py-1"><span>{r.name}</span><span className="shrink-0 tabular-nums">{gapLen(r.seconds)}</span></li>)}</ul></div>)}
      <p className="mt-2 text-sm text-muted">{note}</p>
    </section>
  );
}
