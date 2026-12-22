import { toast } from '../../state/toastStore';
import { useState } from 'react';
import { scheduleRepo } from '../../data/scheduleRepo';
import { dayOverview, isRestDay, type DayOverview as Overview } from '../../domain/calendar/day';
import { unplannedSessions } from '../../domain/calendar/schedule';
import { dateIn } from '../../domain/calendar/time';
import { t } from '../../i18n/en';
import { Sheet, SheetButton } from '../../ui/Sheet';
import { fmtDay, type CalendarData } from './calendarUI';

/** Everything on one day, without calendar filters. */
export function overviewOf(date: string, data: CalendarData): Overview {
  const extra = unplannedSessions(data.sessions, data.schedule).filter((s) => dateIn(s.startedAt, data.cal.timeZone) === date);
  return dayOverview(date, data.today, data.shown.filter((e) => e.date === date), extra, data.cal, (e) => data.plannedMin.get(e.id) ?? e.durationMin);
}

const TONE: Record<Overview['status'], string> = { rest: 'text-rest', free: 'text-muted', planned: 'text-text', partly: 'text-accent', done: 'text-done', missed: 'text-ready' };

/** Planned, done, still to do and planned time of one day. */
export function OverviewStrip({ o }: { o: Overview }) {
  if (!o.planned && !o.done) return null;
  const cell = (label: string, value: string) => (
    <div className="min-w-0 px-1 text-center">
      <dd className="text-lg font-bold leading-tight tabular-nums">{value}</dd>
      <dt className="text-xs text-muted">{label}</dt>
    </div>
  );
  return (
    <dl className="grid grid-cols-4 divide-x divide-line rounded-xl bg-surface-2 py-2 [&>div]:flex [&>div]:flex-col">
      {cell(t.calendar.overview.planned, String(o.planned))}
      {cell(t.calendar.overview.done, String(o.done))}
      {cell(t.calendar.overview.left, String(o.left))}
      {cell(t.calendar.overview.time, t.calendar.min(o.plannedMin))}
    </dl>
  );
}

export const DayStatusText = ({ o }: { o: Overview }) => (
  <span className={`text-sm font-semibold ${TONE[o.status]}`}>{o.status === 'rest' ? '☾ ' : o.status === 'done' ? '✓ ' : ''}{t.calendar.dayStatus[o.status]}</span>
);

/** Marks the day as rest, or takes the mark away. Asks what to do with workouts planned on it. */
export function RestToggle({ date, data }: { date: string; data: CalendarData }) {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<'move' | 'skip'>('move');
  const entries = data.schedule.filter((e) => e.date === date);
  const planned = entries.filter((e) => e.status === 'planned').length;
  const style = 'min-h-12 flex-1 rounded-xl bg-surface-2 px-3 font-semibold';
  if (isRestDay(date, data.cal, entries)) return <button onClick={async () => { await scheduleRepo.unmarkRest(date); toast(t.ui.done.restOff(fmtDay(date))); }} className={style}>{t.calendar.unmarkRest}</button>;
  // A day with a finished workout was a training day.
  if (entries.some((e) => e.status === 'completed')) return null;
  const mark = async (every: boolean) => { await scheduleRepo.markRest(date, { every, open: choice }); setOpen(false); toast(t.ui.done.restOn(fmtDay(date))); };
  return (
    <>
      <button onClick={() => setOpen(true)} className={style}><span aria-hidden>☾ </span>{t.calendar.markRest}</button>
      {open && (
        <Sheet title={t.calendar.markRest} onClose={() => setOpen(false)}>
          {planned > 0 && (
            <fieldset className="mb-4">
              <legend className="mb-2">{t.calendar.restOpen(planned)}</legend>
              <div className="grid grid-cols-2 gap-2">
                {(['move', 'skip'] as const).map((c) => (
                  <button key={c} type="button" onClick={() => setChoice(c)} aria-pressed={choice === c}
                    className={`min-h-12 rounded-xl px-2 font-semibold ${choice === c ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{c === 'move' ? t.calendar.restMove : t.calendar.restSkip}</button>
                ))}
              </div>
            </fieldset>
          )}
          <SheetButton onClick={() => void mark(false)}>{t.calendar.restOnly(fmtDay(date, { weekday: 'long', day: 'numeric', month: 'long' }))}</SheetButton>
          <SheetButton onClick={() => void mark(true)}>
            <span className="py-2"><span className="block">{t.calendar.restEvery(fmtDay(date, { weekday: 'long' }))}</span><span className="block text-sm font-normal text-muted">{t.calendar.restEveryHelp}</span></span>
          </SheetButton>
          <p className="mb-3 text-sm text-muted">{t.calendar.restBody}</p>
        </Sheet>
      )}
    </>
  );
}
