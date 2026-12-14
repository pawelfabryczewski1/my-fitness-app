import type { ReactNode } from 'react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { displayStatus } from '../../domain/calendar/schedule';
import type { Journey, ScheduledWorkout, ScheduleStatus, WorkoutSession } from '../../domain/types';
import { colorVar } from '../journeys/parts';
import { t } from '../../i18n/en';
import type { CalendarData } from './calendarUI';

const STATUS_CLASS: Record<ScheduleStatus | 'unplanned', string> = {
  planned: 'bg-surface-2 text-text',
  completed: 'bg-done/20 text-done',
  unplanned: 'bg-done/20 text-done',
  skipped: 'bg-surface-2 text-muted line-through',
  missed: 'bg-ready/20 text-ready',
};

export function StatusPill({ s }: { s: ScheduleStatus | 'unplanned' }) {
  return <span className={`shrink-0 rounded-md px-2 py-0.5 text-[13px] font-semibold ${STATUS_CLASS[s]}`}>{t.calendar.status[s]}</span>;
}

/** Journey colour stripe + icon. */
export function JourneyMark({ j }: { j?: Journey }) {
  if (!j) return null;
  return (
    <span className="inline-flex max-w-40 items-center gap-1 rounded-md border px-1.5 text-[13px] font-semibold" style={{ borderColor: colorVar(j.color), color: colorVar(j.color) }}>
      <span aria-hidden>{j.icon}</span><span className="truncate">{j.name}</span>
    </span>
  );
}

export function timeLabel(e: ScheduledWorkout) {
  return e.allDay ? t.calendar.anytime : e.startTime;
}

/** One scheduled workout. `drag` adds a handle so it can be moved to another day. */
export function EntryCard({ e, data, onOpen, drag }: { e: ScheduledWorkout; data: CalendarData; onOpen: () => void; drag?: boolean }) {
  const c = data.circuits.get(e.workoutId);
  const j = e.journeyId ? data.journeys.get(e.journeyId) : undefined;
  const s = displayStatus(e, data.today);
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({ id: `entry:${e.id}`, disabled: !drag || s === 'completed' });
  return (
    <div ref={setNodeRef} className={`flex items-stretch overflow-hidden rounded-2xl border border-line bg-surface ${isDragging ? 'opacity-30' : ''}`}>
      <span className="w-1.5 shrink-0" style={{ background: j ? colorVar(j.color) : 'var(--color-line)' }} aria-hidden />
      {drag && s !== 'completed' && (
        <button {...attributes} {...listeners} className="flex w-10 shrink-0 touch-none items-center justify-center text-xl text-muted" aria-label={t.calendar.dragHint}>⠿</button>
      )}
      <button onClick={onOpen} className={`min-w-0 flex-1 px-3 py-2 text-left ${drag && s !== 'completed' ? 'pl-0' : ''}`}>
        <div className="flex items-center gap-2">
          <span className={`min-w-0 flex-1 truncate text-[17px] font-semibold ${s === 'skipped' ? 'text-muted line-through' : ''}`}>{c?.name ?? t.calendar.workoutGone}</span>
          <StatusPill s={s} />
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] text-muted">
          <span className="tabular-nums">{timeLabel(e)}</span>
          <span>· {t.calendar.min(e.durationMin)}</span>
          {e.seriesId && <span aria-label={t.calendar.repeats}>↻</span>}
          <JourneyMark j={j} />
        </div>
      </button>
    </div>
  );
}

/** A finished workout that wasn't on the calendar. */
export function UnplannedCard({ s, onOpen }: { s: WorkoutSession; onOpen: () => void }) {
  return (
    <button onClick={onOpen} className="flex w-full items-center gap-2 rounded-2xl border border-dashed border-line bg-surface px-3 py-2 text-left">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[17px] font-semibold">{s.circuitSnapshot?.name ?? '—'}</span>
        <span className="block text-[15px] text-muted">{new Date(s.startedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} · {t.calendar.min(Math.max(1, Math.round(s.activeDurationMs / 60000)))}</span>
      </span>
      <StatusPill s="unplanned" />
    </button>
  );
}

/** A day that accepts dropped workouts. */
export function DayDrop({ date, className, children }: { date: string; className?: string; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: `day:${date}` });
  return <div ref={setNodeRef} className={`${className ?? ''} ${isOver ? 'ring-2 ring-accent' : ''}`}>{children}</div>;
}
