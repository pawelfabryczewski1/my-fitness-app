import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { DndContext, DragOverlay, PointerSensor, TouchSensor, pointerWithin, useSensor, useSensors, type DragEndEvent, type DragMoveEvent } from '@dnd-kit/core';
import { updatePlanner } from '../../data/plannerRepo';
import { usePc } from '../../app/pc';
import { plusDays, plusMonths, firstOfMonth, zonedToUtc } from '../../domain/calendar/time';
import { bestStart, conflictAt, freeGaps, laneOf, plusMinutes } from '../../domain/planner/availability';
import { matchesPlan, NO_PLAN_FILTER, planFilterCount, type PlanFilter } from '../../domain/planner/filter';
import { planItems, type PlanItem } from '../../domain/planner/plan';
import { counts } from '../../domain/planner/stats';
import { TRAINING_TYPES } from '../../domain/planner/types';
import { LEVELS } from '../../domain/circuit/profile';
import { t } from '../../i18n/en';
import { Chip } from '../../ui/Chip';
import { EmptyState } from '../../ui/EmptyState';
import { Icon } from '../../ui/Icon';
import { Loading } from '../../ui/Loading';
import { Sheet, SheetButton } from '../../ui/Sheet';
import { tour } from '../../ui/tour';
import { fmtDay } from '../calendar/calendarUI';
import { guidesOn } from '../guides/content';
import { AreaHelp } from '../guides/GuidesHost';
import { MissedBanner } from '../calendar/MissedBanner';
import { DayPlan, gapsOn } from './DayPlan';
import { field, label, Labeled, primary, without } from './fields';
import { TYPE_ICON } from './look';
import { MonthBoard } from './MonthBoard';
import { UnplannedCard } from '../calendar/parts';
import { Overview } from './Overview';
import { loadLevelsOn, plannerV2On } from './flag';
import { GroupCard, grouped, setCompact, useCompact } from './groups';
import { WeekSummary } from './WeekSummary';
import { PlanCard } from './PlanCard';
import { Picker } from './Picker';
import { applyOps, openItem, openPlanner, useBoard, usePlan, usePlannerUI, type Plan } from './plannerUI';
import { daysOf, WeekBoard, WeekStrip, type BoardLane } from './WeekBoard';

const tp = t.planner;
const VIEWS = ['week', 'month', 'day', 'agenda'] as const;
type View = (typeof VIEWS)[number];
const VIEW_KEY = 'calendar-view';
const isDate = (s: string | null): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

interface Drop { id: string; date: string; time?: string; end?: string; taken?: PlanItem; none?: boolean; same?: boolean }
/** Where a dragged workout would land: the same time on another day, or a good time in the half of the day it is held over. */
function dropAt(plan: Plan, id: string, over: string): Drop | undefined {
  const [what, date, lane] = over.split(':') as [string, string, BoardLane | undefined];
  const e = plan.data.schedule.find((x) => x.id === id);
  if (!e || (what !== 'day' && what !== 'lane')) return undefined;
  const { ctx } = plan;
  const base = without(ctx, id);
  const items = planItems(base, date, plusDays(date, 1));
  const seconds = plan.items(e.date, e.date).find((i) => i.id === id)?.seconds ?? e.durationMin * 60;
  let time = e.startTime;
  if (lane === 'any') time = undefined;
  else if (lane && (!time || laneOf(time) !== lane)) {
    const usual = ctx.cal.defaultTime;
    time = bestStart(date, seconds, freeGaps(date, items.filter((i) => i.date === date), ctx.cal.planner, ctx.timeZone, ctx.now), ctx.timeZone, laneOf(usual) === lane ? usual : undefined, lane)?.time;
    if (!time) return { id, date, none: true };
  }
  const taken = time ? conflictAt(zonedToUtc(date, time, ctx.timeZone), seconds, items) : undefined;
  return { id, date, time, end: time && plusMinutes(time, Math.ceil(seconds / 60)), taken, same: e.date === date && e.startTime === time };
}

/** The training planner: a week, a month or a day with workouts, training elsewhere and the free time between them. */
export function PlannerPage() {
  const plan = usePlan();
  const [params, setParams] = useSearchParams();
  const [view, setViewState] = useState<View>(() => VIEWS.find((v) => v === localStorage.getItem(VIEW_KEY)) ?? 'week');
  const [filter, setFilter] = useState<PlanFilter>(NO_PLAN_FILTER);
  const [sheet, setSheet] = useState<'more' | 'filter'>();
  const [drop, setDrop] = useState<Drop>();
  const [dragging, setDragging] = useState<string>();
  const location = useLocation();
  const wide = useBoard();
  const compact = useCompact();
  const pc = usePc();
  const { sheet: open, setDocked, close } = usePlannerUI();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }));
  const jump = useRef<HTMLInputElement>(null);
  const setView = (v: View) => { setViewState(v); localStorage.setItem(VIEW_KEY, v); };

  // The day in view is part of the address, so Back, a reload and another view return to it.
  const asked = params.get('date');
  const date = isDate(asked) ? asked : plan?.data.today ?? '';
  const setDate = (d: string) => setParams((p) => { if (d === plan?.data.today) p.delete('date'); else p.set('date', d); return p; }, { replace: true, state: location.state });

  // From a phone calendar event or a notification: /calendar?open=<id>
  const toOpen = params.get('open');
  useEffect(() => {
    if (!toOpen) return;
    openPlanner({ is: 'entry', id: toOpen });
    setParams((p) => { p.delete('open'); return p; }, { replace: true });
  }, [toOpen, setParams]);

  const canDock = pc && window.innerWidth >= 1280;
  useEffect(() => { setDocked(canDock); return () => setDocked(false); }, [canDock, setDocked]);
  const picking = canDock && open?.is === 'pick' ? open : undefined;

  const filters = planFilterCount(filter);
  const show = useMemo(() => (filters ? (i: PlanItem) => matchesPlan(i, filter) : () => true), [filter, filters]);
  if (!plan) return <Loading />;
  const { data, ctx } = plan;
  const today = data.today;
  const week = plan.weekOf(date);
  const [from, to] = view === 'month' ? [firstOfMonth(date), plusDays(plusMonths(firstOfMonth(date), 1), -1)] : view === 'day' ? [date, date] : [week, plusDays(week, 6)];
  const shift = (dir: 1 | -1) => setDate(view === 'month' ? plusMonths(firstOfMonth(date), dir) : plusDays(date, view === 'day' ? dir : dir * 7));
  const years = from.slice(0, 4) !== to.slice(0, 4);
  const range = view === 'month' ? fmtDay(from, { month: 'long', year: 'numeric' }) : view === 'day' ? fmtDay(date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
    : `${fmtDay(from, { day: 'numeric', ...(from.slice(5, 7) !== to.slice(5, 7) && { month: 'short' }), ...(years && { year: 'numeric' }) })} – ${fmtDay(to, { day: 'numeric', month: 'short', year: 'numeric' })}`;
  const items = plan.items(from, to);
  const hidden = filters ? items.filter((i) => !show(i)).length : 0;
  const addDate = date >= today ? date : today;
  const add = () => { const g = gapsOn(plan, addDate); openPlanner({ is: 'pick', date: addDate, time: bestStart(addDate, 600, g, ctx.timeZone, ctx.cal.defaultTime)?.time }); };
  const block = () => openPlanner({ is: 'block', date: addDate });

  const onMove = (e: DragMoveEvent) => { const over = e.over?.id; setDrop(over ? dropAt(plan, String(e.active.id), String(over)) : undefined); };
  const onEnd = async (e: DragEndEvent) => {
    const d = e.over ? dropAt(plan, String(e.active.id), String(e.over.id)) : undefined;
    setDragging(undefined); setDrop(undefined);
    if (!d || d.same) return;
    // No room there: the same place in the Move window, which says why and offers free times.
    if (d.taken || d.none) { openPlanner({ is: 'place', id: d.id, mode: 'move', date: d.date, time: d.time ?? ctx.cal.defaultTime }); return; }
    const name = data.schedule.find((x) => x.id === d.id)?.snap?.name ?? '';
    await applyOps(ctx, [{ action: 'move', id: d.id, localStart: d.time ? `${d.date}T${d.time}` : d.date }], tp.moved(name, `${fmtDay(d.date)}${d.time ? ` ${d.time}` : ''}`));
  };
  const held = dragging ? data.schedule.find((x) => x.id === dragging) : undefined;
  const props = { plan, show, onOpen: openItem };
  const v2 = plannerV2On();
  const four = (location.state as { four?: string } | null)?.four;
  const firstUse = !data.cal.planner?.started && !data.commitments.length;
  const iconBtn = 'flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface-2';

  return (
    <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragStart={(e) => setDragging(String(e.active.id))} onDragMove={onMove} onDragEnd={onEnd} onDragCancel={() => { setDragging(undefined); setDrop(undefined); }}>
      <div className={picking ? 'grid h-full grid-cols-[minmax(0,1fr)_22.5rem]' : 'h-full'}>
        <div className="flex h-full min-h-0 min-w-0 flex-col">
          <header className="pt-safe border-b border-line px-4 pb-2 pc:px-8 pc:pb-3">
            <div className="flex items-center gap-2">
              <h1 className="min-w-0 flex-1 truncate text-2xl font-bold max-[559px]:sr-only sideways:sr-only">{tp.title}</h1>
              {v2 && <button type="button" onClick={() => openPlanner({ is: 'four', date })} className="flex min-h-11 items-center gap-2 rounded-xl px-3 font-semibold max-[1099px]:hidden"><Icon name="grid" className="size-5" />{tp.v2.four.title}</button>}
              <button type="button" onClick={() => openPlanner({ is: 'copy', week: date })} className="flex min-h-11 items-center gap-2 rounded-xl px-3 font-semibold max-[1099px]:hidden"><Icon name="copy" className="size-5" />{tp.copyWeek}</button>
              <button type="button" onClick={() => setSheet('filter')} aria-label={`${tp.filter.title}${filters ? `, ${filters}` : ''}`} className={`${iconBtn} max-[699px]:hidden ${filters ? 'bg-accent! text-on-accent' : ''}`}><Icon name="filter" className="size-5" /></button>
              <button type="button" onClick={() => setSheet('more')} aria-label={tp.more} aria-haspopup="dialog" className={`${iconBtn} max-[699px]:hidden`}><Icon name="more" className="size-6" /></button>
              <button type="button" onClick={block} className="flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-4 font-semibold whitespace-nowrap max-[559px]:flex-auto max-[559px]:px-2.5"><Icon name="lock" className="size-5 max-[384px]:hidden" />{tp.blockTime}</button>
              <button type="button" {...tour('calendar.add')} onClick={add} aria-label={tp.addWorkout} className="min-h-12 shrink-0 rounded-2xl bg-accent px-4 text-lg font-bold whitespace-nowrap text-on-accent max-[559px]:flex-auto max-[359px]:px-2">+ {tp.addWorkout}</button>
              {/* The tabs of Train leave no room for it on a phone. */}
              {guidesOn() && <AreaHelp className="-mr-2.5 size-11! min-[580px]:hidden" />}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <div {...tour('calendar.views')} role="group" aria-label={tp.title} className="grid w-full grid-cols-4 gap-1 rounded-2xl bg-surface-2 p-1 min-[700px]:order-2 min-[700px]:ml-auto min-[700px]:w-84">
                {VIEWS.map((v) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={`min-h-11 rounded-xl font-semibold ${view === v ? 'bg-accent text-on-accent' : ''}`}>{tp.views[v]}</button>)}
              </div>
              <div className="flex min-w-0 flex-1 items-center gap-1 min-[700px]:order-1 min-[700px]:flex-none">
                <button type="button" onClick={() => shift(-1)} aria-label={t.calendar.prev} className="size-11 shrink-0 text-2xl text-muted">‹</button>
                <div className="relative min-w-0 flex-1 rounded-xl focus-within:ring-2 focus-within:ring-accent">
                  <span aria-hidden className="line-clamp-2 px-1 text-center text-[15px] leading-tight font-semibold text-balance tabular-nums min-[420px]:text-[17px] min-[700px]:min-w-52">{range}</span>
                  <input ref={jump} type="date" value={date} aria-label={tp.jump(range)} onChange={(e) => { if (isDate(e.target.value)) setDate(e.target.value); }} onClick={() => { try { jump.current?.showPicker(); } catch { /* the field itself opens it */ } }} className="absolute inset-0 size-full cursor-pointer opacity-0" />
                </div>
                <button type="button" onClick={() => shift(1)} aria-label={t.calendar.next} className="size-11 shrink-0 text-2xl text-muted">›</button>
                <button type="button" onClick={() => setDate(today)} className="min-h-11 shrink-0 rounded-xl bg-surface-2 px-3 text-[15px] font-semibold">{t.calendar.today}</button>
              </div>
              <button type="button" onClick={() => setSheet('more')} aria-label={tp.more} aria-haspopup="dialog" className={`${iconBtn} min-[700px]:hidden`}><Icon name="more" className="size-6" /></button>
            </div>
            {filters > 0 && <div className="mt-1 flex items-center gap-2 text-[15px]"><p role="status" className="flex-1 text-muted">{tp.filter.hidden(hidden)}</p><button type="button" onClick={() => setFilter(NO_PLAN_FILTER)} className="min-h-11 px-2 font-semibold text-accent">{t.ui.clearAll}</button></div>}
          </header>

          <div {...tour('calendar.days')} className="flex-1 overflow-y-auto px-4 pt-3 pb-8 pc:px-8">
            {v2 && four && <button type="button" onClick={() => openPlanner({ is: 'four', date: four })} className="mb-1 min-h-11 font-semibold text-accent">‹ {tp.v2.four.back}</button>}
            {v2 && <WeekSummary key={week} plan={plan} date={date} />}
            {firstUse && <FirstUse />}
            {(view !== 'day' || date === today) && <MissedBanner data={data} onOpen={(id) => openPlanner({ is: 'entry', id })} />}
            {view === 'week' && (wide ? <WeekBoard {...props} start={week} onDay={(d) => { setDate(d); setView('day'); }} /> : <WeekStrip {...props} start={week} date={date} onDay={setDate} />)}
            {view === 'month' && <MonthBoard {...props} date={date} board={wide} onDay={setDate} />}
            {view === 'day' && <div className="mx-auto max-w-3xl"><DayPlan key={date} {...props} date={date} /></div>}
            {view === 'agenda' && <List {...props} from={from} onAdd={add} onClear={filters ? () => setFilter(NO_PLAN_FILTER) : undefined} />}
            {view !== 'day' && <Overview items={plan.counted(from, to)} from={from} to={to} scope={view === 'month' ? 'month' : 'week'} timeZone={ctx.timeZone} prefs={data.cal.planner} onStats={() => openPlanner({ is: 'stats', date, scope: view === 'month' ? 'month' : 'week' })} />}
          </div>
        </div>
        {picking && <Picker docked key={`${picking.date}${picking.time}${picking.replace?.id}`} plan={plan} date={picking.date} time={picking.time} replace={picking.replace} max={picking.max} onClose={close} />}
      </div>

      {sheet === 'more' && (
        <Sheet title={tp.more} onClose={() => setSheet(undefined)}>
          {([...(v2 ? [['grid', tp.v2.four.title, () => openPlanner({ is: 'four', date })], ['target', tp.v2.prefs.title, () => openPlanner({ is: 'week', week })], ['power', tp.v2.load.title, () => openPlanner({ is: 'load', date })], ...(loadLevelsOn() ? [['check', tp.v2.levels.log, () => openPlanner({ is: 'log', date })], ['bars', tp.v2.levels.settings, () => openPlanner({ is: 'levels' })]] as const : []), ['fullBody', tp.v2.muscles.title, () => openPlanner({ is: 'muscles', week })]] as const : []), ['copy', tp.copyWeek, () => openPlanner({ is: 'copy', week: date })], ['repeat', tp.savedWeeks, () => openPlanner({ is: 'saved', week: date })], ['bars', tp.statistics, () => openPlanner({ is: 'stats', date, scope: view === 'month' ? 'month' : 'week' })], ['filter', `${tp.filter.title}${filters ? ` · ${filters}` : ''}`, () => setSheet('filter')], ['settings', tp.settings, () => openPlanner({ is: 'prefs' })]] as const).map(([icon, name, run]) => (
            <SheetButton key={name} onClick={() => { setSheet(undefined); run(); }}><Icon name={icon} className="mr-3 size-6 shrink-0 text-muted" />{name}</SheetButton>
          ))}
          {v2 && <div className="mt-2"><p className="mb-1 text-sm font-semibold text-muted">{tp.v2.group.density}</p><div className="grid grid-cols-2 gap-2">{([[true, tp.v2.group.compact], [false, tp.v2.group.full]] as const).map(([on, name]) => <button key={name} type="button" aria-pressed={compact === on} onClick={() => setCompact(on)} className={`min-h-12 rounded-xl font-semibold ${compact === on ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{name}</button>)}</div></div>}
          <div className="h-3" />
        </Sheet>
      )}
      {sheet === 'filter' && <Filters plan={plan} f={filter} set={(x) => setFilter({ ...filter, ...x })} clear={() => setFilter(NO_PLAN_FILTER)} onClose={() => setSheet(undefined)} />}
      <DragOverlay dropAnimation={null}>
        {held && (
          <div className="w-52 rounded-2xl border-2 border-accent bg-surface px-3 py-2 shadow-2xl">
            <p className="truncate font-bold">{held.snap?.name ?? data.circuits.get(held.workoutId)?.name}</p>
            <p role="status" className={`text-sm font-semibold ${drop?.taken || drop?.none ? 'text-ready' : 'text-accent'}`}>{!drop ? ' ' : drop.none ? tp.dragTo.none : drop.taken ? tp.dragTo.taken(drop.taken.name) : drop.time ? tp.dragTo.ok(fmtDay(drop.date), drop.time, drop.end!) : tp.dragTo.any(fmtDay(drop.date))}</p>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

function FirstUse() {
  const ts = tp.start;
  const step = 'flex min-h-16 flex-col items-start justify-center rounded-2xl border border-line bg-surface px-4 text-left';
  return (
    <section aria-label={ts.title} className="mb-3 rounded-3xl bg-accent/10 p-4">
      <h2 className="text-lg font-bold">{ts.title}</h2><p className="text-[15px] text-muted">{ts.body}</p>
      <div className="mt-3 grid gap-2 min-[560px]:grid-cols-[1fr_1fr_auto]">
        <button type="button" onClick={() => openPlanner({ is: 'block' })} className={step}><span className="font-semibold">{ts.commitments}</span><span className="text-sm text-muted">{ts.commitmentsHelp}</span></button>
        <button type="button" onClick={() => openPlanner({ is: 'prefs' })} className={step}><span className="font-semibold">{ts.windows}</span><span className="text-sm text-muted">{ts.windowsHelp}</span></button>
        <button type="button" onClick={() => void updatePlanner(() => ({ started: true }))} className="min-h-12 px-4 font-semibold text-muted">{ts.skip}</button>
      </div>
    </section>
  );
}

/** From the week in view on, day by day, only days with something on them. */
function List({ plan, from, show, onOpen, onAdd, onClear }: { plan: Plan; from: string; show: (i: PlanItem) => boolean; onOpen: (i: PlanItem) => void; onAdd: () => void; onClear?: () => void }) {
  const [weeks, setWeeks] = useState(4);
  const compact = useCompact();
  const navigate = useNavigate();
  const items = plan.counted(from, plusDays(from, weeks * 7 - 1)).filter(show);
  const days = Array.from({ length: weeks }, (_, k) => daysOf(plusDays(from, k * 7))).flat().filter((d) => items.some((i) => i.date === d));
  if (!days.length) return <EmptyState icon="calendar" title={onClear ? t.ui.empty.plannedFiltered : t.ui.empty.planned} text={onClear ? undefined : t.ui.empty.plannedText} actions={onClear ? [{ label: t.ui.empty.clearFilters, onClick: onClear }] : [{ label: t.ui.empty.planWorkout, onClick: onAdd }, { label: t.ui.empty.toJourneys, to: '/journeys' }]} />;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {days.map((d) => (
        <section key={d} aria-label={fmtDay(d)}>
          <h2 className={`mb-1 text-sm font-bold tracking-wide uppercase ${d === plan.data.today ? 'text-accent' : 'text-muted'}`}>{fmtDay(d, { weekday: 'long', day: 'numeric', month: 'short' })}{d === plan.data.today ? ` · ${t.calendar.today}` : ''}</h2>
          <div className="space-y-2">{grouped(items.filter((i) => i.date === d), plan.items(d, d), compact).map((i) => (Array.isArray(i) ? <GroupCard key={i[0].id} g={i} plan={plan} wide /> : i.session ? <UnplannedCard key={i.id} s={i.session} tz={plan.ctx.timeZone} onOpen={() => navigate(`/history/${i.session!.id}`)} /> : <PlanCard key={i.id} i={i} warn={plan.warn(i)} wide onOpen={() => onOpen(i)} />))}</div>
        </section>
      ))}
      {weeks < 52 && <button type="button" onClick={() => setWeeks(weeks + 4)} className="min-h-12 w-full rounded-xl bg-surface-2 font-semibold">{t.ui.scrollOn}</button>}
    </div>
  );
}

function Filters({ plan, f, set, clear, onClose }: { plan: Plan; f: PlanFilter; set: (x: Partial<PlanFilter>) => void; clear: () => void; onClose: () => void }) {
  const tf = tp.filter;
  const flip = <T,>(l: T[], x: T) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]);
  const planned = useMemo(() => plan.counted(plusDays(plan.data.today, -90), plusDays(plan.data.today, 180)).filter(counts), [plan]);
  const tags = useMemo(() => [...new Set(planned.flatMap((i) => i.tags))].sort((a, b) => a.localeCompare(b)), [planned]);
  const journeys = [...plan.data.journeys.values()].filter((j) => planned.some((i) => (i.entry ?? i.session)?.journeyId === j.id));
  const group = (title: string, body: React.ReactNode) => <fieldset><legend className={label}>{title}</legend><div className="flex flex-wrap gap-2">{body}</div></fieldset>;
  return (
    <Sheet title={tf.title} onClose={onClose} footer={<div className="mb-3 grid grid-cols-[auto_1fr] gap-2"><button type="button" onClick={clear} className="min-h-14 rounded-2xl bg-surface-2 px-5 font-semibold">{t.ui.clearAll}</button><button type="button" onClick={onClose} className={primary}>{tp.prefs.done}</button></div>}>
      <div className="space-y-4 pb-4">
        {group(tf.source, (['all', 'app', 'external', 'busy'] as const).map((x) => <Chip key={x} active={f.source === x} onClick={() => set({ source: x })}>{tf.sources[x]}</Chip>))}
        {group(tf.status, (['all', 'open', 'done', 'missed'] as const).map((x) => <Chip key={x} active={f.status === x} onClick={() => set({ status: x })}>{tf.statuses[x]}</Chip>))}
        {group(tf.type, TRAINING_TYPES.map((x) => <Chip key={x} active={f.types.includes(x)} onClick={() => set({ types: flip(f.types, x) })}><span className="inline-flex items-center gap-1.5"><Icon name={TYPE_ICON[x]} className="size-4.5" />{tp.types[x]}</span></Chip>))}
        {group(tf.level, LEVELS.map((x) => <Chip key={x} active={f.levels.includes(x)} onClick={() => set({ levels: flip(f.levels, x) })}>{t.difficulty[x]}</Chip>))}
        {journeys.length > 0 && group(tf.journey, [...journeys.map((j) => <Chip key={j.id} active={f.journeys.includes(j.id)} onClick={() => set({ journeys: flip(f.journeys, j.id) })}>{j.name}</Chip>), <Chip key="none" active={f.journeys.includes('none')} onClick={() => set({ journeys: flip(f.journeys, 'none') })}>{t.journeys.noJourney}</Chip>])}
        {tags.length > 0 && <Labeled name={tf.tag}><select value={f.tag ?? ''} onChange={(e) => set({ tag: e.target.value || undefined })} className={field}><option value="">{tp.pick.anyTag}</option>{tags.map((x) => <option key={x} value={x}>{x}</option>)}</select></Labeled>}
      </div>
    </Sheet>
  );
}
