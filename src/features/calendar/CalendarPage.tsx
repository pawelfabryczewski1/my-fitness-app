import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DndContext, DragOverlay, PointerSensor, TouchSensor, pointerWithin, useDraggable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { db } from '../../data/db';
import { scheduleRepo } from '../../data/scheduleRepo';
import { displayStatus, sortEntries, unplannedSessions } from '../../domain/calendar/schedule';
import { dateIn, firstOfMonth, mondayOf, monthCells, plusDays, plusMonths } from '../../domain/calendar/time';
import type { ScheduledWorkout, WorkoutSession } from '../../domain/types';
import { Chip } from '../../ui/Chip';
import { colorVar } from '../journeys/parts';
import { t } from '../../i18n/en';
import { fmtDay, useCalendarData, useScheduleUI, type CalendarData } from './calendarUI';
import { DayDrop, EntryCard, UnplannedCard } from './parts';
import { EntrySheet } from './EntrySheet';
import { MissedBanner } from './MissedBanner';

type View = 'month' | 'week' | 'agenda';
type StatusFilter = 'all' | 'upcoming' | 'completed';
const VIEW_KEY = 'calendar-view';

function initialView(): View {
  const v = localStorage.getItem(VIEW_KEY);
  if (v === 'month' || v === 'week' || v === 'agenda') return v;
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
  const [undo, setUndo] = useState<{ prev: ScheduledWorkout; text: string } | null>(null);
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

  useEffect(() => {
    if (!undo) return;
    const h = window.setTimeout(() => setUndo(null), 6000);
    return () => window.clearTimeout(h);
  }, [undo]);

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.schedule.filter((e) => {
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

  if (!data) return <div className="p-6 text-muted">Loading…</div>;
  const today = data.today;
  const cur = cursor ?? today;
  const allTags = [...new Set([...data.circuits.values()].flatMap((c) => c.tags))].sort();
  const journeys = [...data.journeys.values()].filter((j) => j.status !== 'archived');

  const shift = (dir: -1 | 1) => setCursor(view === 'month' ? plusMonths(cur, dir) : plusDays(cur, dir * 7));
  const weekEnd = plusDays(mondayOf(cur), 6);
  const rangeLabel = view === 'month'
    ? fmtDay(firstOfMonth(cur), { month: 'short', year: 'numeric' })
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
    if (prev) setUndo({ prev, text: t.calendar.moved(data.circuits.get(prev.workoutId)?.name ?? '', fmtDay(date)) });
  };
  const draggedEntry = dragging ? data.schedule.find((e) => `entry:${e.id}` === dragging) : undefined;
  const openEntry = openId ? data.schedule.find((e) => e.id === openId) : undefined;
  const toggleJourney = (id: string) => setJourneyFilter((f) => { const n = new Set(f); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const filterCount = journeyFilter.size + (tag ? 1 : 0) + (status !== 'all' ? 1 : 0);

  return (
    <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragStart={(e) => { setUndo(null); setDragging(String(e.active.id)); }} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
    <div className="flex h-full flex-col">
      <header className="pt-safe border-b border-line px-4 pb-2">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-2xl font-bold">{t.calendar.title}</h1>
          <button onClick={() => openSchedule({ date: selectedDay ?? (cur >= today ? cur : today) })} className="min-h-12 rounded-2xl bg-accent px-5 text-lg font-bold text-on-accent">+ {t.calendar.add}</button>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1 rounded-2xl bg-surface-2 p-1" role="tablist">
          {(['month', 'week', 'agenda'] as const).map((v) => (
            <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)}
              className={`min-h-11 rounded-xl font-semibold ${view === v ? 'bg-accent text-on-accent' : 'text-text'}`}>{t.calendar.views[v]}</button>
          ))}
        </div>
        <div className="mt-2 flex items-center gap-1">
          {view !== 'agenda' && <button onClick={() => shift(-1)} className="min-h-11 min-w-11 text-2xl text-muted" aria-label={t.calendar.prev}>‹</button>}
          <span className="min-w-0 flex-1 truncate text-center text-[17px] font-semibold">{rangeLabel}</span>
          {view !== 'agenda' && <button onClick={() => shift(1)} className="min-h-11 min-w-11 text-2xl text-muted" aria-label={t.calendar.next}>›</button>}
          <button onClick={() => { setCursor(null); setSelectedDay(null); }} className="min-h-11 shrink-0 rounded-xl bg-surface-2 px-2.5 text-sm font-semibold">{t.calendar.today}</button>
          <button onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}
            className={`min-h-11 shrink-0 rounded-xl px-2.5 text-sm font-semibold ${filterCount ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{t.calendar.filters}{filterCount ? ` · ${filterCount}` : ''}</button>
        </div>
        {showFilters && (
          <div className="mt-2 space-y-2">
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
              {(['all', 'upcoming', 'completed'] as const).map((s) => (
                <Chip key={s} active={status === s} onClick={() => setStatus(s)}>{s === 'all' ? t.calendar.filterAll : s === 'upcoming' ? t.calendar.filterUpcoming : t.calendar.filterCompleted}</Chip>
              ))}
            </div>
            {journeys.length > 0 && (
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
                {journeys.map((j) => <Chip key={j.id} active={journeyFilter.has(j.id)} onClick={() => toggleJourney(j.id)}>{j.icon} {j.name}</Chip>)}
                <Chip active={journeyFilter.has('none')} onClick={() => toggleJourney('none')}>{t.journeys.noJourney}</Chip>
              </div>
            )}
            {allTags.length > 0 && (
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
                {allTags.map((tg) => <Chip key={tg} active={tag === tg} onClick={() => setTag(tag === tg ? null : tg)}>#{tg}</Chip>)}
              </div>
            )}
          </div>
        )}
      </header>

      <div className="flex-1 overflow-y-auto px-4 pt-3 pb-8">
        <MissedBanner data={data} onOpen={setOpenId} />
        {view === 'week' && <WeekView data={data} start={mondayOf(cur)} byDay={byDay} unplanned={unplannedByDay} onOpen={setOpenId} onSession={(id) => navigate(`/history/${id}`)} onAdd={(d) => openSchedule({ date: d })} />}
        {view === 'month' && <MonthView data={data} cursor={cur} byDay={byDay} unplanned={unplannedByDay} selected={selectedDay} onSelect={setSelectedDay}
          onOpen={setOpenId} onSession={(id) => navigate(`/history/${id}`)} onAdd={(d) => openSchedule({ date: d })} />}
        {view === 'agenda' && <AgendaView data={data} entries={filtered} unplanned={unplannedByDay} status={status} onOpen={setOpenId} onSession={(id) => navigate(`/history/${id}`)} />}
      </div>

      {undo && (
        <div className="pointer-events-none fixed inset-x-0 bottom-20 z-40 flex justify-center px-4" role="status">
          <div className="pointer-events-auto flex max-w-md flex-1 items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3 shadow-2xl">
            <span className="min-w-0 flex-1 text-[15px]">{undo.text}</span>
            <button onClick={async () => { await db.schedule.put(undo.prev); setUndo(null); }} className="min-h-11 rounded-xl px-3 font-bold text-accent">{t.calendar.undo}</button>
          </div>
        </div>
      )}
      {openEntry && <EntrySheet e={openEntry} data={data} onClose={() => setOpenId(null)} />}
      <DragOverlay dropAnimation={null}>
        {draggedEntry && <div className="inline-block max-w-60 truncate rounded-2xl border-2 border-accent bg-surface-2 px-4 py-3 text-lg font-bold shadow-2xl">{data.circuits.get(draggedEntry.workoutId)?.name}</div>}
      </DragOverlay>
    </div>
    </DndContext>
  );
}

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
      {done.map((s) => <UnplannedCard key={s.id} s={s} onOpen={() => onSession(s.id)} />)}
    </div>
  );
}

function WeekView(p: ViewProps & { start: string; onAdd: (d: string) => void }) {
  const days = Array.from({ length: 7 }, (_, i) => plusDays(p.start, i));
  return (
    <div className="space-y-2">
      {days.map((d) => {
        const empty = !(p.byDay.get(d)?.length || p.unplanned.get(d)?.length);
        const isToday = d === p.data.today;
        return (
          <DayDrop key={d} date={d} className={`rounded-2xl p-2 ${isToday ? 'bg-accent/10' : 'bg-surface/40'}`}>
            <div className="mb-1 flex items-center gap-2">
              <span className={`text-sm font-bold uppercase tracking-wide ${isToday ? 'text-accent' : 'text-muted'}`}>{fmtDay(d)}{isToday ? ` · ${t.calendar.today}` : ''}</span>
              <span className="flex-1" />
              <button onClick={() => p.onAdd(d)} className="flex size-10 items-center justify-center rounded-xl text-xl text-muted" aria-label={`${t.calendar.add} ${fmtDay(d)}`}>+</button>
            </div>
            {empty ? <p className="px-1 pb-1 text-[15px] text-muted">{t.calendar.restDay}</p> : <DayList {...p} day={d} drag />}
          </DayDrop>
        );
      })}
    </div>
  );
}

function MonthChip({ e, data, onTap }: { e: ScheduledWorkout; data: CalendarData; onTap: () => void }) {
  const j = e.journeyId ? data.journeys.get(e.journeyId) : undefined;
  const s = displayStatus(e, data.today);
  const { setNodeRef, attributes, listeners } = useDraggable({ id: `entry:${e.id}`, disabled: s === 'completed' });
  return (
    <span ref={setNodeRef} {...attributes} {...listeners} onClick={onTap}
      className={`block w-full touch-none truncate rounded px-0.5 text-left text-[10px] leading-4 font-semibold ${s === 'completed' ? 'bg-done/25 text-done' : s === 'missed' ? 'bg-ready/25 text-ready' : s === 'skipped' ? 'text-muted line-through' : 'bg-surface-2'}`}
      style={j ? { borderLeft: `3px solid ${colorVar(j.color)}` } : undefined}>
      {data.circuits.get(e.workoutId)?.name ?? '—'}
    </span>
  );
}

function MonthView(p: ViewProps & { cursor: string; selected: string | null; onSelect: (d: string | null) => void; onAdd: (d: string) => void }) {
  const cells = monthCells(p.cursor);
  const month = p.cursor.slice(0, 7);
  const sel = p.selected && p.selected.slice(0, 7) === month ? p.selected : null;
  return (
    <>
      <div className="grid grid-cols-7 text-center text-xs text-muted">{t.calendar.weekdaysLetter.map((d, i) => <div key={i}>{d}</div>)}</div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((d) => {
          const entries = p.byDay.get(d) ?? [];
          const extra = p.unplanned.get(d)?.length ?? 0;
          const inMonth = d.slice(0, 7) === month;
          return (
            <DayDrop key={d} date={d} className={`min-h-20 rounded-lg border ${sel === d ? 'border-accent' : 'border-line'} ${d === p.data.today ? 'bg-accent/10' : inMonth ? 'bg-surface' : 'bg-surface/30'}`}>
              <button onClick={() => p.onSelect(sel === d ? null : d)} className="block w-full px-0.5 pt-0.5 text-left" aria-label={fmtDay(d)} aria-pressed={sel === d}>
                <span className={`block text-xs ${d === p.data.today ? 'font-bold text-accent' : inMonth ? '' : 'text-muted'}`}>{Number(d.slice(8))}</span>
              </button>
              <div className="space-y-0.5 px-0.5 pb-0.5">
                {entries.slice(0, 3).map((e) => <MonthChip key={e.id} e={e} data={p.data} onTap={() => p.onSelect(d)} />)}
                {entries.length > 3 && <span className="block text-[10px] text-muted">+{entries.length - 3}</span>}
                {extra > 0 && <span className="block text-[10px] font-semibold text-done">✓ {extra}</span>}
              </div>
            </DayDrop>
          );
        })}
      </div>
      {sel && (
        <section className="mt-4">
          <div className="mb-2 flex items-center">
            <h2 className="flex-1 text-sm font-bold uppercase tracking-wide text-muted">{fmtDay(sel, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
            <button onClick={() => p.onAdd(sel)} className="min-h-11 rounded-xl bg-surface-2 px-4 font-semibold">+ {t.calendar.add}</button>
          </div>
          {(p.byDay.get(sel)?.length || p.unplanned.get(sel)?.length) ? <DayList {...p} day={sel} /> : <p className="text-muted">{t.calendar.nothingPlanned}</p>}
        </section>
      )}
      <p className="mt-3 text-center text-sm text-muted">{t.calendar.dragHint}</p>
    </>
  );
}

function AgendaView(p: Omit<ViewProps, 'byDay'> & { entries: ScheduledWorkout[]; status: StatusFilter }) {
  const today = p.data.today;
  const past = p.status === 'completed';
  const list = past ? p.entries.filter((e) => e.date <= today).reverse() : p.entries.filter((e) => e.date >= today);
  const days = [...new Set([...list.map((e) => e.date), ...(past ? [...p.unplanned.keys()] : [...p.unplanned.keys()].filter((d) => d >= today))])]
    .sort((a, b) => (past ? b.localeCompare(a) : a.localeCompare(b))).slice(0, 90);
  const byDay = new Map<string, ScheduledWorkout[]>();
  for (const e of list) byDay.set(e.date, [...(byDay.get(e.date) ?? []), e]);
  if (!days.length) return <p className="py-8 text-center text-muted">{t.calendar.agendaEmpty}</p>;
  return (
    <div className="space-y-4">
      {days.map((d) => (
        <section key={d}>
          <h2 className={`mb-1 text-sm font-bold uppercase tracking-wide ${d === today ? 'text-accent' : 'text-muted'}`}>{fmtDay(d, { weekday: 'long', day: 'numeric', month: 'short' })}{d === today ? ` · ${t.calendar.today}` : ''}</h2>
          <DayList {...p} byDay={byDay} day={d} />
        </section>
      ))}
    </div>
  );
}
