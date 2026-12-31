import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { diffDays, firstOfMonth, plusDays, plusMonths } from '../../domain/calendar/time';
import { isMarkedRest, isRestDay } from '../../domain/calendar/day';
import { matchesPlan, NO_PLAN_FILTER, planFilterCount, type PlanFilter } from '../../domain/planner/filter';
import { adherence, counts, LEVEL_ROWS, planStats, type PlanStats } from '../../domain/planner/stats';
import { t } from '../../i18n/en';
import { planLen } from '../../i18n/planner.en';
import { Chip } from '../../ui/Chip';
import { EmptyState } from '../../ui/EmptyState';
import { ScreenDialog } from '../../ui/ScreenDialog';
import { fmtDay } from '../calendar/calendarUI';
import { UnplannedCard } from '../calendar/parts';
import { choice, field, Labeled } from './fields';
import { EXTERNAL } from './look';
import { Card, Goals, levelName, Levels, Mix, TimeSplit } from './Overview';
import { PlanCard } from './PlanCard';
import { openItem, type Plan } from './plannerUI';

const ts = t.planner.stats;
type Scope = 'week' | 'month' | 'custom';
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '–');

/** The numbers behind the board, for the same period, with a table beside every chart. */
export function StatisticsDialog({ plan, date, scope: first, onClose }: { plan: Plan; date: string; scope: 'week' | 'month'; onClose: () => void }) {
  const { data, ctx } = plan;
  const navigate = useNavigate();
  const [scope, setScope] = useState<Scope>(first);
  const [at, setAt] = useState(date);
  const [own, setOwn] = useState(() => ({ from: plan.weekOf(date), to: plusDays(plan.weekOf(date), 6) }));
  const [filter, setFilter] = useState<PlanFilter>(NO_PLAN_FILTER);
  const [from, to] = scope === 'week' ? [plan.weekOf(at), plusDays(plan.weekOf(at), 6)] : scope === 'month' ? [firstOfMonth(at), plusDays(plusMonths(firstOfMonth(at), 1), -1)] : [own.from, own.to];
  const good = !!from && !!to && diffDays(from, to) >= 0 && diffDays(from, to) <= 366;
  const items = useMemo(() => (good ? plan.counted(from, to) : []), [plan, from, to, good]);
  const filtered = planFilterCount(filter) > 0;
  const shown = useMemo(() => (filtered ? items.filter((i) => matchesPlan(i, filter)) : items), [items, filter, filtered]);
  const full = useMemo(() => (good ? planStats(items, from, to, ctx.timeZone) : undefined), [items, from, to, ctx.timeZone, good]);
  const s = useMemo(() => (good ? planStats(shown, from, to, ctx.timeZone) : undefined), [shown, from, to, ctx.timeZone, good]);
  const due = adherence(items, from, to, ctx.now, data.today);
  const restDays = good ? Array.from({ length: diffDays(from, to) + 1 }, (_, k) => plusDays(from, k)).filter((d) => isMarkedRest(d, data.cal) || isRestDay(d, data.cal, data.schedule.filter((e) => e.date === d))).length : 0;
  const move = (dir: 1 | -1) => setAt(scope === 'month' ? plusMonths(firstOfMonth(at), dir) : plusDays(at, dir * 7));
  const set = (f: Partial<PlanFilter>) => setFilter({ ...NO_PLAN_FILTER, ...f });
  const chips = [
    ...filter.types.map((x) => t.planner.types[x]), ...filter.levels.map(levelName), ...(filter.tag ? [`#${filter.tag}`] : []), ...(filter.date ? [fmtDay(filter.date)] : []),
  ];
  const range = `${fmtDay(from, { day: 'numeric', month: 'short', year: 'numeric' })} – ${fmtDay(to, { day: 'numeric', month: 'short', year: 'numeric' })}`;

  return (
    <ScreenDialog label={t.planner.statistics} onClose={onClose}>
      <header className="pt-safe shrink-0 border-b border-line px-4 pb-2">
        <div className="flex items-center justify-between"><h2 className="text-xl font-bold">{t.planner.statistics}</h2><button type="button" onClick={onClose} aria-label={t.ui.close} className="flex size-12 items-center justify-center text-xl text-muted">✕</button></div>
        <div role="group" aria-label={ts.scope} className="grid grid-cols-3 gap-1 rounded-2xl bg-surface-2 p-1">{(['week', 'month', 'custom'] as const).map((x) => <button key={x} type="button" aria-pressed={scope === x} onClick={() => { setScope(x); setFilter(NO_PLAN_FILTER); }} className={choice(scope === x)}>{ts.scopes[x]}</button>)}</div>
        {scope === 'custom' ? (
          <div className="mt-2 grid grid-cols-2 gap-3"><Labeled name={ts.from}><input type="date" value={own.from} onChange={(e) => setOwn({ ...own, from: e.target.value })} className={field} /></Labeled><Labeled name={ts.to}><input type="date" value={own.to} onChange={(e) => setOwn({ ...own, to: e.target.value })} className={field} /></Labeled></div>
        ) : (
          <div className="mt-1 flex items-center"><button type="button" onClick={() => move(-1)} aria-label={t.calendar.prev} className="size-11 text-2xl text-muted">‹</button><span className="flex-1 text-center font-semibold" role="status">{range}</span><button type="button" onClick={() => move(1)} aria-label={t.calendar.next} className="size-11 text-2xl text-muted">›</button></div>
        )}
      </header>
      <div className="pb-safe flex-1 space-y-3 overflow-y-auto px-4 pt-3">
        {!good || !s || !full ? <p role="alert" className="py-6 text-center text-muted">{ts.badRange}</p> : (
          <>
            {filtered && (
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-accent p-3" role="status">
                {chips.map((c) => <span key={c} className="rounded-full bg-accent px-3 py-1 text-sm font-semibold text-on-accent">{c}</span>)}
                <span className="min-w-40 flex-1 text-[15px]">{ts.filtered}: <b>{ts.sessions(s.n)}, {planLen(s.sec)}</b> · {ts.full}: {ts.sessions(full.n)}, {planLen(full.sec)}</span>
                <button type="button" onClick={() => setFilter(NO_PLAN_FILTER)} className="min-h-11 font-semibold text-accent">{ts.clear}</button>
              </div>
            )}
            {!full.n && !full.sec && <EmptyState icon="calendar" title={ts.none} />}
            {full.n + full.sec > 0 && <>
              <Card title={ts.total}>
                <TimeSplit s={s} />
                <dl className="mt-2 border-t border-line pt-2 text-[15px]">
                  <Fact name={ts.app} value={`${s.app.n} · ${planLen(s.app.sec)}`} />{s.unplanned.n > 0 && <Fact name={ts.unplanned} value={`${s.unplanned.n} · ${planLen(s.unplanned.sec)}`} />}<Fact name={ts.training} value={`${s.training.n} · ${planLen(s.training.sec)}`} /><Fact name={ts.game} value={`${s.game.n} · ${planLen(s.game.sec)}`} />
                  <Fact name={ts.activeDays} value={String(s.activeDays)} /><Fact name={ts.restDays} value={String(restDays)} />
                  {s.carriedSec > 0 && <Fact name={ts.carried} value={planLen(s.carriedSec)} />}
                </dl>
                {s.approx && <p className="mt-1 text-sm text-muted">{ts.approx}</p>}
              </Card>
              <Daily s={s} onDay={(d) => set({ date: d })} />
              <Card title={ts.byLevel}><Levels s={s} onPick={(l) => set({ levels: [l] })} />
                <Table head={[ts.level, ts.number, ts.minutes, ts.share]} rows={LEVEL_ROWS.map((l) => [levelName(l), String(s.byLevel[l].n), planLen(s.byLevel[l].sec), pct(s.byLevel[l].sec, s.app.sec)])} />
                <p className="mt-2 text-sm text-muted">{ts.externalNote}</p>
              </Card>
              <Card title={ts.mix}><Mix s={s} onPick={(x) => set({ types: [x] })} /><Table head={[ts.type, ts.number, ts.minutes, ts.share]} rows={s.byType.map((x) => [t.planner.types[x.type], String(x.n), planLen(x.sec), pct(x.sec, s.app.sec)])} /></Card>
              {s.byTag.length > 0 && <Card title={ts.tags}><p className="mb-2 text-sm text-muted">{ts.tagsHelp}</p><div className="flex flex-wrap gap-2">{s.byTag.map((x) => <Chip key={x.tag} active={filter.tag === x.tag} onClick={() => (filter.tag === x.tag ? setFilter(NO_PLAN_FILTER) : set({ tag: x.tag }))}>{x.tag} · {x.n} · {planLen(x.sec)}</Chip>)}</div></Card>}
              <Card title={ts.done}>
                <dl className="text-[15px]">
                  <Fact name={ts.adherence} value={due.share === undefined ? '–' : `${pct(due.done, due.due)} (${ts.of(due.done, due.due)})`} /><Fact name={ts.donePlanned} value={planLen(s.done.plannedSec)} /><Fact name={ts.doneActual} value={s.done.n && s.done.unknown === s.done.n ? '–' : planLen(s.done.actualSec)} />
                </dl>
                <p className="mt-1 text-sm text-muted">{[due.share === undefined ? ts.noneDue : ts.adherenceHelp, s.done.unknown > 0 && ts.unknown(s.done.unknown), s.unplanned.n > 0 && ts.extra(s.unplanned.n)].filter(Boolean).join(' ')}</p>
              </Card>
            </>}
            <Card title={ts.goals}>{scope !== 'week' ? <p className="text-muted">{ts.goalsWeek}</p> : data.cal.planner?.goalMinutes || data.cal.planner?.goalWorkouts ? <><Goals s={full} prefs={data.cal.planner} /><p className="mt-2 text-sm text-muted">{data.cal.planner.goalExternal ? ts.goalExternal : ts.goalApp}</p></> : <p className="text-muted">{ts.noGoals}</p>}</Card>
            {filtered && <section aria-label={ts.matching} className="space-y-2"><h3 className="font-bold">{ts.matching}</h3>{shown.filter(counts).map((i) => <div key={i.id}><p className="mb-0.5 text-sm text-muted">{fmtDay(i.date)}</p>{i.session ? <UnplannedCard s={i.session} tz={ctx.timeZone} onOpen={() => { onClose(); navigate(`/history/${i.session!.id}`); }} /> : <PlanCard i={i} wide onOpen={() => openItem(i)} />}</div>)}</section>}
            <div className="h-4" />
          </>
        )}
      </div>
    </ScreenDialog>
  );
}

const Fact = ({ name, value }: { name: string; value: string }) => <div className="flex min-h-8 items-center justify-between gap-3"><dt className="text-muted">{name}</dt><dd className="text-right font-semibold tabular-nums">{value}</dd></div>;

function Table({ head, rows, open }: { head: string[]; rows: string[][]; open?: boolean }) {
  const table = (
    <table className="mt-1 w-full text-[15px] tabular-nums"><thead><tr className="text-left text-sm text-muted">{head.map((h, k) => <th key={h} scope="col" className={`py-1 font-semibold ${k ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r) => <tr key={r[0]} className="border-t border-line">{r.map((c, k) => (k ? <td key={k} className="py-1 text-right">{c}</td> : <th key={k} scope="row" className="py-1 text-left font-normal">{c}</th>))}</tr>)}</tbody></table>
  );
  return open ? table : <details className="mt-2"><summary className="flex min-h-11 cursor-pointer items-center text-[15px] font-semibold text-muted">{ts.table}</summary>{table}</details>;
}

/** Minutes a day as bars, and what they add up to as a line. */
function Daily({ s, onDay }: { s: PlanStats; onDay: (d: string) => void }) {
  const most = Math.max(...s.days.map((d) => d.sec), 1);
  const W = 100 / s.days.length;
  const many = s.days.length > 45;
  const line = s.days.map((d, k) => `${(k + 0.5) * W},${100 - (s.sec ? d.total / s.sec : 0) * 96}`).join(' ');
  return (
    <Card title={ts.perDay}>
      <div className="relative h-36">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 z-10 size-full" aria-hidden><polyline points={line} fill="none" stroke="var(--color-text)" strokeWidth="1.5" strokeDasharray="4 3" vectorEffect="non-scaling-stroke" /></svg>
        <div className={`flex h-full items-end ${many ? '' : 'gap-px sm:gap-1'}`}>
          {s.days.map((d) => (
            <button key={d.date} type="button" disabled={!d.sec} onClick={() => onDay(d.date)} title={`${fmtDay(d.date)}: ${planLen(d.sec)}`} aria-label={`${ts.filterBy(fmtDay(d.date))}: ${planLen(d.sec)}`} className="flex h-full min-w-0 flex-1 flex-col justify-end">
              <span className="block rounded-t" style={{ height: `${(d.external / most) * 100}%`, background: `color-mix(in srgb, ${EXTERNAL.training} 60%, var(--color-text))` }} /><span className={`block bg-accent ${d.external ? '' : 'rounded-t'}`} style={{ height: `${(d.app / most) * 100}%` }} />
            </button>
          ))}
        </div>
      </div>
      <div aria-hidden className="mt-1 flex text-[11px] text-muted">{s.days.map((d, k) => <span key={d.date} className="min-w-0 flex-1 text-center whitespace-nowrap">{s.days.length <= 7 ? fmtDay(d.date, { weekday: 'short' }) : k % Math.ceil(s.days.length / 6) === 0 ? <span className="inline-block w-0"><span className="-ml-2 inline-block">{fmtDay(d.date, many ? { month: 'short' } : { day: 'numeric' })}</span></span> : ''}</span>)}</div>
      <p className="mt-2 flex flex-wrap gap-x-4 text-sm text-muted"><span className="inline-flex items-center gap-1.5"><span aria-hidden className="size-3 rounded-sm bg-accent" />{t.planner.app}</span><span className="inline-flex items-center gap-1.5"><span aria-hidden className="size-3 rounded-sm" style={{ background: `color-mix(in srgb, ${EXTERNAL.training} 60%, var(--color-text))` }} />{t.planner.external}</span><span className="inline-flex items-center gap-1.5"><span aria-hidden className="w-4 border-t-2 border-dashed border-text" />{ts.cumulative} ({planLen(s.sec)})</span></p>
      <Table head={[ts.date, t.planner.app, t.planner.external, ts.cumulative]} rows={s.days.map((d) => [fmtDay(d.date), planLen(d.app), planLen(d.external), planLen(d.total)])} />
    </Card>
  );
}
