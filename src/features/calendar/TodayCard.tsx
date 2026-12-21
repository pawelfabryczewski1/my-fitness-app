import { useState } from 'react';
import { Link } from 'react-router-dom';
import { displayStatus, sortEntries, unplannedSessions } from '../../domain/calendar/schedule';
import { dateIn } from '../../domain/calendar/time';
import { t } from '../../i18n/en';
import { useCalendarData, useScheduleUI } from './calendarUI';
import { JourneyMark, StatusPill, timeLabel } from './parts';
import { EntrySheet } from './EntrySheet';

/** Today screen: today's workouts with a big Start that opens the player straight away. */
export function TodayCard() {
  const data = useCalendarData();
  const openSchedule = useScheduleUI((s) => s.open);
  const [openId, setOpenId] = useState<string | null>(null);
  if (!data) return null;
  const today = data.schedule.filter((e) => e.date === data.today && e.status !== 'skipped').sort(sortEntries);
  const doneUnplanned = unplannedSessions(data.sessions, data.schedule).filter((s) => dateIn(s.startedAt, data.cal.timeZone) === data.today);
  const next = today.find((e) => e.status === 'planned' && data.circuits.get(e.workoutId) && !data.circuits.get(e.workoutId)!.isDraft);
  const open = openId ? data.schedule.find((e) => e.id === openId) : undefined;

  return (
    <section className="rounded-3xl border border-line bg-surface p-4" aria-labelledby="today-title">
      <div className="flex items-center">
        <h2 id="today-title" className="flex-1 text-sm font-bold uppercase tracking-wide text-accent">{t.calendar.todayTitle}</h2>
        <Link to="/calendar" className="min-h-11 px-2 py-2.5 text-sm font-semibold text-muted">{t.calendar.title} ›</Link>
      </div>
      {today.length === 0 && doneUnplanned.length === 0 && (
        <div className="mt-1 flex items-center gap-3">
          <p className="flex-1 text-muted">{t.calendar.todayNone}</p>
          <button onClick={() => openSchedule({ date: data.today })} className="min-h-11 rounded-xl bg-surface-2 px-4 font-semibold">{t.calendar.todayPlan}</button>
        </div>
      )}
      <ul className="mt-1 space-y-2">
        {today.map((e) => {
          const c = data.circuits.get(e.workoutId);
          const j = e.journeyId ? data.journeys.get(e.journeyId) : undefined;
          return (
            <li key={e.id}>
              <button onClick={() => setOpenId(e.id)} className="w-full text-left">
                <div className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-xl font-bold">{c?.name ?? t.calendar.workoutGone}</span>
                  <StatusPill s={displayStatus(e, data.today)} />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[15px] text-muted">
                  <span>{timeLabel(e)} · {t.calendar.min(e.durationMin)}</span><JourneyMark j={j} />
                </div>
              </button>
            </li>
          );
        })}
        {doneUnplanned.map((s) => (
          <li key={s.id} className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-lg font-semibold">{s.circuitSnapshot?.name}</span><StatusPill s="unplanned" />
          </li>
        ))}
      </ul>
      {next && (
        <Link to={`/circuits/${next.workoutId}/play?schedule=${next.id}${next.journeyId && data.journeys.has(next.journeyId) ? `&journey=${next.journeyId}` : ''}&from=today`}
          className="mt-3 flex min-h-16 w-full items-center justify-center rounded-2xl bg-done text-2xl font-black text-on-done" aria-label={`${t.calendar.start} ${data.circuits.get(next.workoutId)?.name}`}>
          ▶ {t.calendar.start}
        </Link>
      )}
      {!next && today.length > 0 && today.every((e) => e.status === 'completed') && <p className="mt-2 font-semibold text-done">{t.calendar.todayAllDone}</p>}
      {open && <EntrySheet e={open} data={data} onClose={() => setOpenId(null)} />}
    </section>
  );
}
