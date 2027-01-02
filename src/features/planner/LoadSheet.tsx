// Training load of a week or a month: planned, logged and the forecast, with every session behind each number.
import { useState } from 'react';
import { isRestDay } from '../../domain/calendar/day';
import { firstOfMonth, plusDays, plusMonths } from '../../domain/calendar/time';
import { hardFrom, prefsOf } from '../../domain/planner/week';
import { bandOf } from '../../domain/planner/effort';
import { hardDays, loadFor, SERIES, type Load, type LoadDay, type LoadRow, type Series } from '../../domain/planner/load';
import type { PlanItem } from '../../domain/planner/plan';
import { t } from '../../i18n/en';
import { planLen } from '../../i18n/planner.en';
import { auNum } from '../../i18n/plannerV2.en';
import { ScreenDialog } from '../../ui/ScreenDialog';
import { fmtDay } from '../calendar/calendarUI';
import { bandName, sourceText, Steps } from './Effort';
import { canSetEffort } from './EffortSheet';
import { compareText } from './compare';
import { choice } from './fields';
import { loadLevelsOn } from './flag';
import { LoadHelp } from './LoadHelp';
import { bandMark, lookOf, SHARE } from './look';
import { openItem, openPlanner, type Plan } from './plannerUI';
import { Icon } from '../../ui/Icon';

const tl = t.planner.v2.load;
const min = (s: number) => Math.round(s / 60);
/** "Known load 1,659 AU" while something is unrated. */
export const loadText = (l: Pick<Load, 'au' | 'rated' | 'n'>) => (!l.rated ? tl.unrated : `${l.rated < l.n ? `${loadLevelsOn() ? tl.atLeast : tl.known} ` : ''}${auNum(l.au)} ${tl.au}`);
export const coverText = (l: Pick<Load, 'rated' | 'n' | 'seconds' | 'ratedSeconds'>) => tl.coverage(l.rated, l.n, min(l.ratedSeconds), min(l.seconds));

export function LoadSheet({ plan, date, onClose }: { plan: Plan; date: string; onClose: () => void }) {
  const { ctx, data } = plan;
  const [series, setSeries] = useState<Series>('planned');
  const [scope, setScope] = useState<'week' | 'month'>('week');
  const [at, setAt] = useState(date);
  const [open, setOpen] = useState<string>();
  const [help, setHelp] = useState(false);
  const week = plan.weekOf(at);
  const [from, to] = scope === 'week' ? [week, plusDays(week, 6)] : [firstOfMonth(at), plusDays(plusMonths(firstOfMonth(at), 1), -1)];
  const items = plan.counted(from, to);
  const l = loadFor(items, from, to, ctx.timeZone, series);
  // One scale for all three views, so switching never makes a bar mean something else.
  const most = Math.max(...SERIES.flatMap((s) => loadFor(items, from, to, ctx.timeZone, s).days.map((d) => d.au)), 1);
  const hard = hardFrom(prefsOf(data.cal.planner, week));
  const provisional = series !== 'logged' && items.some((i) => i.expected?.provisional && i.status === 'planned');
  const rest = (d: string) => isRestDay(d, data.cal, data.schedule.filter((e) => e.date === d));
  const move = (dir: 1 | -1) => { setOpen(undefined); setAt(scope === 'month' ? plusMonths(firstOfMonth(at), dir) : plusDays(at, dir * 7)); };
  const range = scope === 'month' ? fmtDay(from, { month: 'long', year: 'numeric' }) : `${fmtDay(from, { day: 'numeric', month: 'short' })} – ${fmtDay(to, { day: 'numeric', month: 'short', year: 'numeric' })}`;
  const matched = items.filter((i) => i.status === 'completed' && !i.session);
  return (
    <ScreenDialog label={tl.title} onClose={onClose}>
      <header className="pt-safe shrink-0 border-b border-line px-4 pb-2">
        <div className="flex items-center justify-between"><h2 className="text-xl font-bold">{tl.title}</h2><button type="button" onClick={onClose} aria-label={t.ui.close} className="flex size-12 items-center justify-center text-xl text-muted">✕</button></div>
        <div className="flex items-center"><button type="button" onClick={() => move(-1)} aria-label={t.calendar.prev} className="size-11 text-2xl text-muted">‹</button><span className="flex-1 text-center font-semibold" role="status">{range}</span><button type="button" onClick={() => move(1)} aria-label={t.calendar.next} className="size-11 text-2xl text-muted">›</button>
          <div role="group" aria-label={t.planner.stats.scope} className="grid grid-cols-2 gap-1 rounded-xl bg-surface-2 p-0.5">{(['week', 'month'] as const).map((x) => <button key={x} type="button" aria-pressed={scope === x} onClick={() => { setScope(x); setOpen(undefined); }} className={`min-h-11 rounded-lg px-3 font-semibold ${scope === x ? 'bg-accent text-on-accent' : ''}`}>{tl.scopes[x]}</button>)}</div></div>
      </header>
      <div className="pb-safe flex-1 space-y-4 overflow-y-auto px-4 pt-3">
        <div role="group" aria-label={tl.title} className="grid grid-cols-3 gap-2">{SERIES.map((s) => <button key={s} type="button" aria-pressed={series === s} onClick={() => setSeries(s)} className={choice(series === s)}>{tl.series[s]}</button>)}</div>
        <section aria-label={tl.total} className="rounded-3xl border border-line bg-surface p-4">
          <p className="text-3xl font-black tabular-nums" role="status">{loadText(l)}</p>
          <p className="text-[15px] text-muted tabular-nums">{planLen(l.seconds)} · {coverText(l)}</p>
          {l.rated > 0 && <>
            <div aria-hidden className="mt-3 flex h-2.5 gap-0.5 overflow-hidden rounded-full"><span style={{ flexGrow: l.appAu, background: SHARE.app }} /><span style={{ flexGrow: l.au - l.appAu, background: SHARE.external }} /></div>
            <p className="mt-2 flex flex-wrap gap-x-4 text-[15px] tabular-nums">{([[SHARE.app, tl.app, l.appAu], [SHARE.external, tl.external, l.au - l.appAu]] as const).map(([c, name, n]) => <span key={name} className="inline-flex items-center gap-1.5"><span aria-hidden className="size-2.5 rounded-sm" style={{ background: c }} />{name} {auNum(n)} AU</span>)}<span className="text-muted">{tl.hard(hardDays(l, hard))}</span></p>
          </>}
          <p className="mt-2 text-sm text-muted">{tl.seriesHelp[series]}{provisional && ` ${tl.provisional}`}</p>
          <button type="button" onClick={() => setHelp(true)} className="-mb-2 flex min-h-11 items-center gap-1.5 font-semibold text-accent"><Icon name="help" className="size-5" />{tl.help}</button>
        </section>

        {scope === 'week' ? (
          <section aria-label={tl.dayLoad} className="rounded-3xl border border-line bg-surface p-2">
            <p className="flex gap-2 px-2 pt-1 text-[13px] text-muted"><span className="w-16 shrink-0" /><span className="w-24 shrink-0">{tl.top}</span><span className="flex-1">{tl.dayLoad}</span><span>{tl.scale(auNum(most))}</span></p>
            <ul>{l.days.map((d) => <DayRow key={d.date} d={d} most={most} rest={rest(d.date)} open={open === d.date} onOpen={() => setOpen(open === d.date ? undefined : d.date)} onEdit={(i) => openPlanner({ is: 'effort', id: i.id, date: i.date })} onItem={openItem} />)}</ul>
          </section>
        ) : <MonthLoad l={l} most={most} rest={rest} onDay={(d) => { setScope('week'); setAt(d); setOpen(d); }} />}

        {scope === 'week' && (
          <section aria-label={tl.compare} className="rounded-3xl border border-line bg-surface p-4">
            <h3 className="mb-2 font-bold">{tl.compare}</h3>
            {!matched.length ? <p className="text-muted">{tl.compareNone}</p> : <ul className="space-y-3">{matched.map((i) => <Compare key={i.id} i={i} />)}</ul>}
          </section>
        )}
        {scope === 'week' && <PastWeeks plan={plan} week={week} series={series} onWeek={(d) => { setAt(d); setOpen(undefined); }} />}
        <p className="pb-4 text-sm text-muted">{tl.about}</p>
      </div>
      {help && <LoadHelp hard={hard} onClose={() => setHelp(false)} />}
    </ScreenDialog>
  );
}

function DayRow({ d, most, rest, open, onOpen, onEdit, onItem }: { d: LoadDay; most: number; rest: boolean; open: boolean; onOpen: () => void; onEdit: (i: PlanItem) => void; onItem: (i: PlanItem) => void }) {
  const unknown = d.rows.length > 0 && d.top === undefined;
  const words = !d.rows.length ? (rest ? tl.rest : tl.empty) : [d.top !== undefined ? `${tl.top} ${d.top}/10 ${bandName(d.top)}` : tl.missing, loadText(d), coverText(d)].join(', ');
  return (
    <li className="border-t border-line first:border-0">
      <button type="button" disabled={!d.rows.length} aria-expanded={d.rows.length ? open : undefined} onClick={onOpen} aria-label={`${fmtDay(d.date, { weekday: 'long', day: 'numeric', month: 'long' })}: ${words}`} className="flex min-h-13 w-full items-center gap-2 px-2 text-left tabular-nums">
        <span className="w-16 shrink-0 font-semibold">{fmtDay(d.date, { weekday: 'short', day: 'numeric' })}</span>
        {!d.rows.length ? <span className={`text-[15px] ${rest ? 'font-semibold text-rest' : 'text-muted'}`}>{rest ? `☾ ${tl.rest}` : tl.empty}</span> : <>
          <span className="flex w-24 shrink-0 items-center gap-1.5 text-[15px]">{unknown ? <span className="text-muted">– {tl.missing}</span> : <><Steps n={d.top!} />{d.top}</>}</span>
          <span aria-hidden className="h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-2"><span className="flex h-full" style={{ width: `${(d.au / most) * 100}%` }}><span style={{ flexGrow: d.appAu, background: SHARE.app }} /><span style={{ flexGrow: d.au - d.appAu, background: SHARE.external }} /></span></span>
          <span className="w-16 shrink-0 text-right text-[15px] font-semibold">{d.rated ? `${d.rated < d.n ? '≥ ' : ''}${auNum(d.au)}` : '–'}</span>
        </>}
      </button>
      {open && <ul className="space-y-2 px-2 pb-3">{d.rows.map((r) => <SessionRow key={r.i.id} r={r} onEdit={onEdit} onItem={onItem} />)}</ul>}
    </li>
  );
}

function SessionRow({ r, onEdit, onItem }: { r: LoadRow; onEdit: (i: PlanItem) => void; onItem: (i: PlanItem) => void }) {
  const { i } = r;
  const look = lookOf(i);
  return (
    <li className="rounded-2xl bg-surface-2 p-3 text-[15px]">
      <p className="flex items-center gap-2 font-semibold"><Icon name={look.icon} className="size-4.5 shrink-0" /><span className="min-w-0 flex-1 break-words">{i.name}</span><span className="tabular-nums">{r.au === undefined ? '–' : `${auNum(r.au)} AU`}</span></p>
      <p className="tabular-nums">{r.effort === undefined ? t.planner.v2.effort[r.logged ? 'rate' : 'set'] : `${r.effort}/10 · ${bandName(r.effort)}`} × {r.seconds === undefined ? '–' : planLen(r.seconds)}</p>
      <p className="text-sm text-muted">{r.logged ? tl.seriesHelp.logged : sourceText(i.expected, i.source === 'external')}</p>
      <div className="flex gap-4">{!r.logged && canSetEffort(i) && <button type="button" onClick={() => onEdit(i)} className="min-h-11 font-semibold text-accent">{i.source === 'external' ? tl.try : t.planner.v2.effort.change}</button>}{!i.session && <button type="button" onClick={() => onItem(i)} className="min-h-11 font-semibold text-accent">{t.planner.v2.group.edit}</button>}</div>
    </li>
  );
}

export function Compare({ i }: { i: PlanItem }) {
  const c = compareText(i);
  const most = Math.max(c.planned ?? 0, c.logged ?? 0, 1);
  return (
    <li>
      <p className="font-semibold">{fmtDay(i.date, { weekday: 'short' })}: {i.name}</p>
      <p className="text-[15px] text-muted tabular-nums">{c.line} · <b className="text-text">{c.diff}</b></p>
      <div aria-hidden className="mt-1 space-y-1">{([[c.planned, 0.4], [c.logged, 1]] as const).map(([n, o], k) => <span key={k} className="block h-2 rounded-full bg-surface-2"><span className="block h-full rounded-full" style={{ width: `${((n ?? 0) / most) * 100}%`, background: i.source === 'app' ? SHARE.app : SHARE.external, opacity: o }} /></span>)}</div>
    </li>
  );
}

function MonthLoad({ l, most, rest, onDay }: { l: Load; most: number; rest: (d: string) => boolean; onDay: (d: string) => void }) {
  return (
    <section aria-label={tl.month} className="rounded-3xl border border-line bg-surface p-4">
      <h3 className="flex justify-between gap-2 font-bold">{tl.month}<span className="text-sm font-normal text-muted">{tl.scale(auNum(most))}</span></h3>
      <div className="mt-3 flex h-40 items-stretch gap-px min-[420px]:gap-0.5">
        {l.days.map((d) => (
          <button key={d.date} type="button" onClick={() => onDay(d.date)} aria-label={`${fmtDay(d.date, { weekday: 'long', day: 'numeric', month: 'long' })}: ${!d.rows.length ? (rest(d.date) ? tl.rest : tl.empty) : `${loadText(d)}${d.top === undefined ? '' : `, ${tl.top} ${d.top}/10`}`}`} className="flex min-w-0 flex-1 flex-col justify-end rounded-sm">
            {d.rows.length > 0 && !d.rated && <span aria-hidden className="text-center text-xs text-muted">–</span>}
            <span aria-hidden className="w-full rounded-t-sm" style={{ height: `${(d.au / most) * 84}%`, background: d.top === undefined ? 'transparent' : bandMark(bandOf(d.top)) }} />
            <span aria-hidden className={`mt-1 h-4 text-center text-[10px] leading-4 ${rest(d.date) ? 'text-rest' : 'text-muted'}`}>{rest(d.date) ? '☾' : Number(d.date.slice(8)) % 5 === 0 || d.date.endsWith('-01') ? Number(d.date.slice(8)) : ''}</span>
          </button>
        ))}
      </div>
      <p className="mt-2 flex flex-wrap gap-x-3 text-sm text-muted">{([1, 5, 7, 9] as const).map((n) => <span key={n} className="inline-flex items-center gap-1"><span aria-hidden className="size-2.5 rounded-sm" style={{ background: bandMark(bandOf(n)) }} />{bandName(n === 1 ? 3 : n)}</span>)}<span>({tl.top.toLowerCase()})</span></p>
    </section>
  );
}

/** The weeks before it in the same view and units. */
export function PastWeeks({ plan, week, series, onWeek }: { plan: Plan; week: string; series: Series; onWeek: (d: string) => void }) {
  const rows = [3, 2, 1, 0].map((n) => { const w = plusDays(week, -7 * n); return { w, l: loadFor(plan.counted(w, plusDays(w, 6)), w, plusDays(w, 6), plan.ctx.timeZone, series) }; });
  const most = Math.max(...rows.map((r) => r.l.au), 1);
  if (rows.slice(0, 3).every((r) => !r.l.n)) return null;
  return (
    <section aria-label={tl.weeks} className="rounded-3xl border border-line bg-surface p-4">
      <h3 className="mb-1 font-bold">{tl.weeks}</h3>
      <ul>{rows.map(({ w, l }) => (
        <li key={w}><button type="button" onClick={() => onWeek(w)} className="w-full py-1.5 text-left text-[15px] tabular-nums">
          <span className="flex justify-between gap-2"><span className={w === week ? 'font-bold' : ''}>{fmtDay(w, { day: 'numeric', month: 'short' })} – {fmtDay(plusDays(w, 6), { day: 'numeric', month: 'short' })}</span><span className="font-semibold">{loadText(l)}</span></span>
          <span aria-hidden className="mt-1 block h-2 rounded-full bg-surface-2"><span className="block h-full rounded-full bg-accent" style={{ width: `${(l.au / most) * 100}%` }} /></span>
          <span className="text-sm text-muted">{coverText(l)}</span>
        </button></li>
      ))}</ul>
    </section>
  );
}
