import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { DndContext, DragOverlay, PointerSensor, TouchSensor, pointerWithin, useDraggable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { db } from '../../data/db';
import { scheduleRepo } from '../../data/scheduleRepo';
import { isRestDay } from '../../domain/calendar/day';
import { displayStatus, sortEntries, unplannedSessions } from '../../domain/calendar/schedule';
import { dateIn, firstOfMonth, mondayOf, monthCells, plusDays, plusMonths } from '../../domain/calendar/time';
import type { ScheduledWorkout, WorkoutSession } from '../../domain/types';
import { Icon } from '../../ui/Icon';
import { Chip } from '../../ui/Chip';
import { EmptyState } from '../../ui/EmptyState';
import { ScrollRow } from '../../ui/ScrollRow';
import { toast } from '../../state/toastStore';
import { t } from '../../i18n/en';
import { fmtDay, useCalendarData, useScheduleUI, type CalendarData } from './calendarUI';
import { DayStatusText, OverviewStrip, overviewOf, RestToggle } from './DayOverview';
import { DayDrop, EntryCard, Legend, STATUS_SIGN, UnplannedCard } from './parts';
import { EntrySheet } from './EntrySheet';
import { MissedBanner } from './MissedBanner';
import { JourneyIcon } from '../journeys/JourneyIcon';
import { journeyTint } from '../journeys/tint';
import { Loading } from '../../ui/Loading';
import { tour } from '../../ui/tour';
import { usePc } from '../../app/pc';

const VIEWS = ['month', 'week', 'day', 'agenda'] as const;
type View = (typeof VIEWS)[number];
type StatusFilter = 'all' | 'upcoming' | 'completed';
const VIEW_KEY = 'calendar-view';

function initialView(): View {
  const v = VIEWS.find((x) => x === localStorage.getItem(VIEW_KEY));
  if (v) return v;
  return window.matchMedia?.('(min-width: 768px)').matches ? 'month' : 'week';
}

export function CalendarPage() {
  const data = useCalendarData();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [view, setViewState] = useState<View>(initialView);
  const [cursor, setCursor] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [journeyFilter, setJourneyFilter] = useState<Set<string>>(new Set());
  const [tag, setTag] = useState<string | null>(null);
  const [status, setStatus] = useState<StatusFilter>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const openSchedule = useScheduleUI((s) => s.open);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }),
  );
  const setView = (v: View) => { setViewState(v); localStorage.setItem(VIEW_KEY, v); };

  // Deep link from a phone calendar event or a notification: /calendar?open=<id>
  useEffect(() => {
    const id = params.get('open');
    if (id) { setOpenId(id); params.delete('open'); setParams(params, { replace: true }); }
  }, [params, setParams]);

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.shown.filter((e) => {
      if (journeyFilter.size && !(e.journeyId ? journeyFilter.has(e.journeyId) : journeyFilter.has('none'))) return false;
      if (tag && !data.circuits.get(e.workoutId)?.tags.includes(tag)) return false;
      const s = displayStatus(e, data.today);
      if (status === 'completed' && s !== 'completed') return false;
      if (status === 'upcoming' && !(s === 'planned' && e.date >= data.today)) return false;
      return true;
    }).sort(sortEntries);
  }, [data, journeyFilter, tag, status]);

  const unplannedByDay = useMemo(() => {
    const m = new Map<string, WorkoutSession[]>();
    if (!data || status === 'upcoming' || journeyFilter.size && !journeyFilter.has('none')) return m;
    for (const s of unplannedSessions(data.sessions, data.schedule)) {
      if (tag && !s.circuitSnapshot?.tags?.includes(tag)) continue;
      const k = dateIn(s.startedAt, data.cal.timeZone);
      m.set(k, [...(m.get(k) ?? []), s]);
    }
    return m;
  }, [data, status, journeyFilter, tag]);

  const byDay = useMemo(() => {
    const m = new Map<string, ScheduledWorkout[]>();
    for (const e of filtered) m.set(e.date, [...(m.get(e.date) ?? []), e]);
    return m;
  }, [filtered]);

  if (!data) return <Loading />;
  const today = data.today;
  const cur = cursor ?? today;
  const allTags = [...new Set([...data.circuits.values()].flatMap((c) => c.tags))].sort();
  const journeys = [...data.journeys.values()].filter((j) => j.status !== 'archived');

  const shift = (dir: -1 | 1) => setCursor(view === 'month' ? plusMonths(cur, dir) : plusDays(cur, view === 'day' ? dir : dir * 7));
  const openDay = (d: string) => { setCursor(d); setView('day'); };
  const weekEnd = plusDays(mondayOf(cur), 6);
  const rangeLabel = view === 'month'
    ? fmtDay(firstOfMonth(cur), { month: 'short', year: 'numeric' })
    : view === 'day' ? fmtDay(cur, { day: 'numeric', month: 'short' })
    : view === 'week'
      ? (mondayOf(cur).slice(5, 7) === weekEnd.slice(5, 7)
        ? `${Number(mondayOf(cur).slice(8))}–${fmtDay(weekEnd, { day: 'numeric', month: 'short' })}`
        : `${fmtDay(mondayOf(cur), { day: 'numeric', month: 'short' })} – ${fmtDay(weekEnd, { day: 'numeric', month: 'short' })}`)
      : t.calendar.views.agenda;

  const onDragEnd = async (ev: DragEndEvent) => {
    setDragging(null);
    const over = ev.over?.id ? String(ev.over.id) : '';
    if (!over.startsWith('day:')) return;
    const id = String(ev.active.id).slice('entry:'.length);
    const date = over.slice('day:'.length);
    const prev = await scheduleRepo.move(id, date);
    if (prev) toast(t.calendar.moved(data.circuits.get(prev.workoutId)?.name ?? '', fmtDay(date)), { action: { label: t.ui.undo, run: () => db.schedule.put(prev) } });
  };
  const draggedEntry = dragging ? data.schedule.find((e) => `entry:${e.id}` === dragging) : undefined;
  const openEntry = openId ? data.schedule.find((e) => e.id === openId) : undefined;
  const toggleJourney = (id: string) => setJourneyFilter((f) => { const n = new Set(f); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const clearFilters = () => { setJourneyFilter(new Set()); setTag(null); setStatus('all'); };
  const filterCount = journeyFilter.size + (tag ? 1 : 0) + (status !== 'all' ? 1 : 0);

  return (
    <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragStart={(e) => { setDragging(String(e.active.id)); }} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
    <div className="flex h-full flex-col">
      <header className="pt-safe border-b border-line px-4 pb-2 pc:flex pc:flex-wrap pc:items-center pc:gap-x-5 pc:gap-y-2 pc:px-8 pc:pb-3 sideways:grid sideways:grid-cols-[minmax(0,1fr)_auto] sideways:gap-x-3">
        <div className="flex items-center justify-between gap-2 pc:contents sideways:order-2">
          <h1 className="text-2xl font-bold sideways:sr-only">{t.calendar.title}</h1>
          <button {...tour('calendar.add')} onClick={() => openSchedule({ date: (view === 'month' ? selectedDay : null) ?? (cur >= today ? cur : today) })} className="min-h-12 rounded-2xl bg-accent px-5 text-lg font-bold text-on-accent pc:order-4">+ {t.calendar.add}</button>
        </div>
        <div {...tour('calendar.views')} className="mt-2 grid grid-cols-4 gap-1 rounded-2xl bg-surface-2 p-1 pc:mt-0 pc:w-96 sideways:mt-0 sideways:p-0.5" role="tablist" aria-label={t.calendar.title}>
          {VIEWS.map((v) => (
            <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)}
              className={`min-h-11 rounded-xl font-semibold ${view === v ? 'bg-accent text-on-accent' : 'text-text'}`}>{t.calendar.views[v]}</button>
          ))}
        </div>
        <div className="mt-2 flex items-center gap-1 pc:order-3 pc:mt-0 pc:flex-1 sideways:order-3 sideways:col-span-2 sideways:mt-1">
          {view !== 'agenda' && <button onClick={() => shift(-1)} className="min-h-11 min-w-11 text-2xl text-muted" aria-label={t.calendar.prev}>‹</button>}
          <span className="min-w-0 flex-1 truncate text-center text-[15px] font-semibold min-[380px]:text-[17px]">{rangeLabel}</span>
          {view !== 'agenda' && <button onClick={() => shift(1)} className="min-h-11 min-w-11 text-2xl text-muted" aria-label={t.calendar.next}>›</button>}
          <button onClick={() => { setCursor(null); setSelectedDay(null); }} className="min-h-11 shrink-0 rounded-xl bg-surface-2 px-2.5 text-sm font-semibold">{t.calendar.today}</button>
          <button onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters} aria-label={t.calendar.filters}
            className={`flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl px-2.5 text-sm font-semibold ${filterCount ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}><span className="max-[379px]:hidden">{t.calendar.filters}</span><Icon name="filter" className="size-5 min-[380px]:hidden" />{filterCount ? ` · ${filterCount}` : ''}</button>
        </div>
        {showFilters && (
          <div className="mt-2 space-y-2 pc:order-5 pc:mt-0 pc:w-full sideways:order-4 sideways:col-span-2 sideways:min-w-0">
            <ScrollRow label={t.calendar.filters}>
              {(['all', 'upcoming', 'completed'] as const).map((s) => (
                <Chip key={s} active={status === s} onClick={() => setStatus(s)}>{s === 'all' ? t.calendar.filterAll : s === 'upcoming' ? t.calendar.filterUpcoming : t.calendar.filterCompleted}</Chip>
              ))}
            </ScrollRow>
            {journeys.length > 0 && (
              <ScrollRow label={t.journeys.title}>
                {journeys.map((j) => <Chip key={j.id} active={journeyFilter.has(j.id)} onClick={() => toggleJourney(j.id)}><JourneyIcon icon={j.icon} tint={journeyTint(j)} className="mr-1.5 size-5 align-[-0.3em]" />{j.name}</Chip>)}
                <Chip active={journeyFilter.has('none')} onClick={() => toggleJourney('none')}>{t.journeys.noJourney}</Chip>
              </ScrollRow>
            )}
            {allTags.length > 0 && (
              <ScrollRow label={t.builder.tags}>
                {allTags.map((tg) => <Chip key={tg} active={tag === tg} onClick={() => setTag(tag === tg ? null : tg)}>#{tg}</Chip>)}
              </ScrollRow>
            )}
            {filterCount > 0 && (
              <div className="flex items-center gap-2">
                <p role="status" className="flex-1 text-sm font-semibold text-muted">{t.ui.results(filtered.length + [...unplannedByDay.values()].reduce((n, l) => n + l.length, 0))}</p>
                <button onClick={clearFilters} className="min-h-11 px-2 font-semibold text-accent">{t.ui.clearAll}</button>
              </div>
            )}
          </div>
        )}
      </header>

      <div {...tour('calendar.days')} className="flex-1 overflow-y-auto px-4 pt-3 pb-8 pc:px-8">
        {(view !== 'day' || cur === today) && <MissedBanner data={data} onOpen={setOpenId} />}
        {view === 'week' && <WeekView data={data} start={mondayOf(cur)} byDay={byDay} unplanned={unplannedByDay} onOpen={setOpenId} onSession={(id) => navigate(`/history/${id}`)} onAdd={(d) => openSchedule({ date: d })} onDay={openDay} />}
        {view === 'day' && <DayView data={data} day={cur} byDay={byDay} unplanned={unplannedByDay} onOpen={setOpenId} onSession={(id) => navigate(`/history/${id}`)} onAdd={(d) => openSchedule({ date: d })} />}
        {view === 'month' && <MonthView data={data} cursor={cur} byDay={byDay} unplanned={unplannedByDay} selected={selectedDay} onSelect={setSelectedDay}
          onOpen={setOpenId} onSession={(id) => navigate(`/history/${id}`)} onAdd={(d) => openSchedule({ date: d })} />}
        {view === 'agenda' && <AgendaView data={data} entries={filtered} unplanned={unplannedByDay} status={status} onAdd={() => openSchedule({ date: today })} onClear={filterCount ? clearFilters : undefined} onOpen={setOpenId} onSession={(id) => navigate(`/history/${id}`)} />}
        {(view === 'week' || view === 'agenda') && <Link to="/balance?view=plan" className="mt-4 flex min-h-14 items-center gap-3 rounded-2xl border border-line px-4 font-semibold"><span className="flex-1">{t.balance.planWeek}</span><span aria-hidden className="text-xl text-muted">›</span></Link>}
      </div>

      {openEntry && <EntrySheet e={openEntry} data={data} onClose={() => setOpenId(null)} />}
      <DragOverlay dropAnimation={null}>
        {draggedEntry && <div className="inline-block max-w-60 truncate rounded-2xl border-2 border-accent bg-surface-2 px-4 py-3 text-lg font-bold shadow-2xl">{data.circuits.get(draggedEntry.workoutId)?.name}</div>}
      </DragOverlay>
    </div>
    </DndContext>
  );
}

const te = t.ui.empty;

interface ViewProps {
  data: CalendarData;
  byDay: Map<string, ScheduledWorkout[]>;
  unplanned: Map<string, WorkoutSession[]>;
  onOpen: (id: string) => void;
  onSession: (id: string) => void;
}

function DayList({ data, day, byDay, unplanned, onOpen, onSession, drag }: ViewProps & { day: string; drag?: boolean }) {
  const entries = byDay.get(day) ?? [];
  const done = unplanned.get(day) ?? [];
  return (
    <div className="space-y-2">
      {entries.map((e) => <EntryCard key={e.id} e={e} data={data} drag={drag} onOpen={() => onOpen(e.id)} />)}
      {done.map((s) => <UnplannedCard key={s.id} s={s} tz={data.cal.timeZone} onOpen={() => onSession(s.id)} />)}
    </div>
  );
}

/** One day: how it stands, its workouts in order of time, and whether it is a rest day. */
function DayView(p: ViewProps & { day: string; onAdd: (d: string) => void }) {
  const o = overviewOf(p.day, p.data);
  const empty = !(p.byDay.get(p.day)?.length || p.unplanned.get(p.day)?.length);
  return (
    <section className="mx-auto max-w-2xl space-y-3" aria-label={fmtDay(p.day, { weekday: 'long', day: 'numeric', month: 'long' })}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className={`text-lg font-bold ${p.day === p.data.today ? 'text-accent' : ''}`}>{p.day === p.data.today ? t.calendar.today : fmtDay(p.day, { weekday: 'long' })}</h2>
        <DayStatusText o={o} />
      </div>
      <OverviewStrip o={o} />
      {empty
        ? <p className={`rounded-2xl bg-surface p-4 ${o.status === 'rest' ? '' : 'text-muted'}`}>{o.status === 'rest' ? t.calendar.restBody : t.calendar.nothingPlanned}</p>
        : <DayList {...p} />}
      <div className="flex gap-2">
        <button onClick={() => p.onAdd(p.day)} className="min-h-12 flex-1 rounded-xl bg-surface-2 px-3 font-semibold">+ {t.calendar.todayPlan}</button>
        <RestToggle key={p.day} date={p.day} data={p.data} />
      </div>
    </section>
  );
}

function WeekView(p: ViewProps & { start: string; onAdd: (d: string) => void; onDay: (d: string) => void }) {
  const days = Array.from({ length: 7 }, (_, i) => plusDays(p.start, i));
  const all = days.map((d) => overviewOf(d, p.data));
  const sum = (of: (o: (typeof all)[number]) => number) => all.reduce((n, o) => n + of(o), 0);
  return (
    <div className="space-y-2 pc:grid pc:grid-cols-7 pc:gap-2 pc:space-y-0 pc:[&>ul]:col-span-7 pc:[&>p]:col-span-7 pc:[&_.truncate]:whitespace-normal pc:[&_button.touch-none]:w-7 pc:[&_[data-card]]:block pc:[&_[data-card]>*]:mr-1.5 pc:[&_[data-card]>*:first-child]:block pc:[&_[data-card]>*:first-child]:mb-1 pc:[&_[data-card]>*:last-child]:inline-block">
      {sum((o) => o.done + o.planned) > 0 && <p className="px-1 text-[15px] text-muted"><span className="font-semibold text-text">{t.calendar.weekSummary(sum((o) => o.done), sum((o) => o.planned), sum((o) => o.left))}</span> · {t.calendar.min(sum((o) => o.trainedMin + o.leftMin))}</p>}
      {days.map((d, i) => {
        const empty = !(p.byDay.get(d)?.length || p.unplanned.get(d)?.length);
        const isToday = d === p.data.today;
        return (
          <DayDrop key={d} date={d} className={`rounded-2xl p-2 ${isToday ? 'bg-accent/10' : 'bg-surface/40'}`}>
            <div className="mb-1 flex items-center gap-2">
              <button onClick={() => p.onDay(d)} aria-label={t.calendar.openDay(fmtDay(d))} className={`min-h-11 flex-1 text-left text-sm font-bold uppercase tracking-wide ${isToday ? 'text-accent' : 'text-muted'}`}>{fmtDay(d)}{isToday ? ` · ${t.calendar.today}` : ''} <span aria-hidden>›</span></button>
              <button onClick={() => p.onAdd(d)} className="flex size-11 items-center justify-center rounded-xl text-xl text-muted" aria-label={`${t.calendar.add} ${fmtDay(d)}`}>+</button>
            </div>
            {empty ? <p className={`px-1 pb-1 text-[15px] ${all[i].status === 'rest' ? 'font-semibold text-rest' : 'text-muted'}`}>{all[i].status === 'rest' ? `☾ ${t.calendar.restDay}` : t.calendar.nothingPlanned}</p> : <DayList {...p} day={d} drag />}
          </DayDrop>
        );
      })}
      <Legend />
    </div>
  );
}

function MonthChip({ e, data, onTap }: { e: ScheduledWorkout; data: CalendarData; onTap: () => void }) {
  const j = e.journeyId ? data.journeys.get(e.journeyId) : undefined;
  const s = displayStatus(e, data.today);
  const { setNodeRef, attributes, listeners } = useDraggable({ id: `entry:${e.id}`, disabled: s === 'completed' });
  return (
    <span ref={setNodeRef} {...attributes} {...listeners} onClick={onTap}
      className={`block w-full touch-none truncate rounded px-0.5 text-left text-[11px] leading-4 font-semibold pc:line-clamp-2 pc:rounded-md pc:px-1.5 pc:py-0.5 pc:text-sm pc:leading-5 pc:whitespace-normal ${s === 'completed' ? 'bg-done/10 text-done' : s === 'missed' ? 'bg-ready/10 text-ready' : s === 'skipped' ? 'text-muted line-through' : 'bg-surface-2'}`}
      style={j ? { borderLeft: `3px solid ${journeyTint(j)}` } : undefined}>
      <span aria-hidden>{STATUS_SIGN[s]}</span><span className="sr-only">{t.calendar.status[s]}: </span> {data.circuits.get(e.workoutId)?.name ?? '—'}
    </span>
  );
}

function MonthView(p: ViewProps & { cursor: string; selected: string | null; onSelect: (d: string | null) => void; onAdd: (d: string) => void }) {
  const cells = monthCells(p.cursor);
  const month = p.cursor.slice(0, 7);
  const pc = usePc();
  // On a PC the day is always open beside the month: the one you picked, else today, else the first.
  const beside = p.data.today.slice(0, 7) === month ? p.data.today : `${month}-01`;
  const sel = p.selected && p.selected.slice(0, 7) === month ? p.selected : pc ? beside : null;
  return (
    <div className={pc ? 'grid grid-cols-[minmax(0,1fr)_clamp(330px,26%,430px)] gap-6' : 'contents'}>
    <div className={pc ? 'min-w-0' : 'contents'}>
      <div className="grid grid-cols-7 text-center text-[13px] text-muted">{pc ? cells.slice(0, 7).map((d) => <div key={d} className="font-semibold">{fmtDay(d, { weekday: 'short' })}</div>) : t.calendar.weekdaysLetter.map((d, i) => <div key={i}>{d}</div>)}</div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((d) => {
          const entries = p.byDay.get(d) ?? [];
          const extra = p.unplanned.get(d)?.length ?? 0;
          const inMonth = d.slice(0, 7) === month;
          const rest = !entries.length && !extra && isRestDay(d, p.data.cal, p.data.schedule.filter((e) => e.date === d));
          return (
            <DayDrop key={d} date={d} className={`relative min-h-20 rounded-lg border pc:min-h-[clamp(88px,calc((100dvh-270px)/6),170px)] pc:rounded-xl ${sel === d ? 'border-accent' : 'border-line'} ${d === p.data.today ? 'bg-accent/10' : inMonth ? 'bg-surface' : 'bg-surface/30'}`}>
              <button onClick={() => p.onSelect(sel === d ? null : d)} className="absolute inset-0 flex w-full items-start px-0.5 pt-0.5 text-left" aria-label={`${fmtDay(d)}${rest ? `, ${t.calendar.restDay}` : ''}`} aria-pressed={sel === d}>
                <span className={`flex w-full justify-between text-xs pc:px-1.5 pc:pt-1 pc:text-[15px] ${d === p.data.today ? 'font-bold text-accent' : inMonth ? '' : 'text-muted'}`}>{Number(d.slice(8))}{rest && <span aria-hidden className="pr-0.5 font-bold text-rest">☾</span>}</span>
              </button>
              <div className="pointer-events-none relative mt-5 space-y-0.5 px-0.5 pb-0.5 pc:mt-8 pc:space-y-1 pc:px-1.5 pc:pb-1.5 [&>[role=button]]:pointer-events-auto">
                {entries.slice(0, 3).map((e) => <MonthChip key={e.id} e={e} data={p.data} onTap={() => p.onSelect(d)} />)}
                {entries.length > 3 && <span className="block text-[11px] text-muted">+{entries.length - 3}</span>}
                {extra > 0 && (pc ? p.unplanned.get(d)!.slice(0, 2).map((s) => <span key={s.id} className="line-clamp-2 rounded-md bg-done/10 px-1.5 py-0.5 text-sm leading-5 font-semibold text-done">✓ {s.circuitSnapshot?.name}</span>) : <span className="block text-[11px] font-semibold text-done">✓ {extra}</span>)}
                {pc && extra > 2 && <span className="block text-sm text-muted">+{extra - 2}</span>}
              </div>
            </DayDrop>
          );
        })}
      </div>
      <Legend />
      {sel && !pc && <div className="mt-4"><DayView {...p} day={sel} /></div>}
      <p className="mt-3 text-center text-sm text-muted">{t.calendar.dragHint}</p>
    </div>
    {pc && sel && <aside className="sticky top-0 self-start rounded-3xl border border-line bg-surface/40 p-4"><p className="mb-1 text-muted">{fmtDay(sel, { weekday: 'long', day: 'numeric', month: 'long' })}</p><DayView {...p} day={sel} /></aside>}
    </div>
  );
}

function AgendaView(p: Omit<ViewProps, 'byDay'> & { entries: ScheduledWorkout[]; status: StatusFilter; onAdd: () => void; onClear?: () => void }) {
  const today = p.data.today;
  const past = p.status === 'completed';
  const list = past ? p.entries.filter((e) => e.date <= today).reverse() : p.entries.filter((e) => e.date >= today);
  const days = [...new Set([...list.map((e) => e.date), ...(past ? [...p.unplanned.keys()] : [...p.unplanned.keys()].filter((d) => d >= today))])]
    .sort((a, b) => (past ? b.localeCompare(a) : a.localeCompare(b))).slice(0, 90);
  const byDay = new Map<string, ScheduledWorkout[]>();
  for (const e of list) byDay.set(e.date, [...(byDay.get(e.date) ?? []), e]);
  if (!days.length) {
    if (p.onClear) return <EmptyState icon="calendar" title={past ? te.completedNone : te.plannedFiltered} actions={[{ label: te.clearFilters, onClick: p.onClear }]} />;
    return <EmptyState icon="calendar" title={te.planned} text={te.plannedText} actions={[{ label: te.planWorkout, onClick: p.onAdd }, { label: te.toJourneys, to: '/journeys' }]} />;
  }
  return (
    <div className="space-y-4 pc:mx-auto pc:max-w-3xl">
      {days.map((d) => (
        <section key={d}>
          <h2 className={`mb-1 text-sm font-bold uppercase tracking-wide ${d === today ? 'text-accent' : 'text-muted'}`}>{fmtDay(d, { weekday: 'long', day: 'numeric', month: 'short' })}{d === today ? ` · ${t.calendar.today}` : ''}</h2>
          <DayList {...p} byDay={byDay} day={d} />
        </section>
      ))}
    </div>
  );
}
