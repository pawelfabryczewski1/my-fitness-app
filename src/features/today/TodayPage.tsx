import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { quickStart, totals, weekStart, weekStreak } from '../../domain/history/stats';
import { journeyProgress, journeyState, nextInJourney } from '../../domain/journey/journey';
import { formatDuration, summarizeCircuit } from '../../domain/summary/summary';
import type { Circuit, Exercise } from '../../domain/types';
import { t } from '../../i18n/en';
import { fmtDay, useCalendarData, type CalendarData } from '../calendar/calendarUI';
import { TodayCard } from '../calendar/TodayCard';
import { SuggestionCard } from '../coach/SuggestionCard';
import { Stat } from '../history/HistoryPage';
import { ProgressBar, StateLabel } from '../journeys/parts';
import { canResume, readSaved } from '../player/savedWorkout';

const MAX_JOURNEYS = 3;

function SectionTitle({ children, to, link }: { children: ReactNode; to?: string; link?: string }) {
  return (
    <div className="flex min-h-11 items-center">
      <h2 className="flex-1 text-sm font-bold uppercase tracking-wide text-muted">{children}</h2>
      {to && <Link to={to} className="flex min-h-11 items-center px-2 text-sm font-semibold text-muted">{link} ›</Link>}
    </div>
  );
}

function StartRow({ c, exMap, to, label }: { c: Circuit; exMap: Map<string, Exercise>; to: string; label?: string }) {
  const s = summarizeCircuit(c, (id) => exMap.get(id));
  return (
    <div className="flex items-center gap-3">
      <Link to={`/circuits/${c.id}`} className="min-w-0 flex-1 py-1">
        {label && <span className="block text-[13px] font-semibold text-muted">{label}</span>}
        <span className="block truncate text-[17px] font-bold">{c.name}</span>
        <span className="block text-sm text-muted">{s.approximate ? t.builder.approx : ''}{formatDuration(s.totalSec)} · {t.workouts.exercises(s.exerciseCount)}</span>
      </Link>
      <Link to={to} aria-label={`${t.player.start} ${c.name}`} className="flex size-12 shrink-0 items-center justify-center rounded-full bg-done text-xl text-on-done">▶</Link>
    </div>
  );
}

function ContinueCard({ data }: { data: CalendarData }) {
  const saved = readSaved();
  const c = saved ? data.circuits.get(saved.circuitId) : undefined;
  if (!c || !canResume(saved, c, Date.now())) return null;
  return (
    <section className="rounded-3xl border-2 border-accent bg-surface p-4">
      <h2 className="text-sm font-bold uppercase tracking-wide text-accent">{t.today.continueTitle}</h2>
      <p className="mt-1 truncate text-xl font-bold">{c.name}</p>
      <p className="text-[15px] text-muted">{t.today.continueHint}</p>
      <Link to={`/circuits/${c.id}/play${saved.query ? `?${saved.query}` : ''}`} className="mt-3 flex min-h-14 items-center justify-center rounded-2xl bg-accent text-lg font-bold text-on-accent">▶ {t.today.continue}</Link>
    </section>
  );
}

function Journeys({ data }: { data: CalendarData }) {
  const active = [...data.journeys.values()].filter((j) => j.status === 'active');
  const liveIds = new Set([...data.circuits.values()].filter((c) => !c.isDraft).map((c) => c.id));
  return (
    <section>
      <SectionTitle to="/journeys" link={t.today.allJourneys}>{t.today.journeys}</SectionTitle>
      {active.length === 0 && (
        <div className="rounded-2xl bg-surface p-4">
          <p className="text-muted">{t.today.noJourney}</p>
          <Link to="/journeys" className="mt-3 flex min-h-12 items-center justify-center rounded-xl bg-surface-2 font-semibold">{t.today.chooseJourney}</Link>
        </div>
      )}
      <ul className="space-y-3">
        {active.slice(0, MAX_JOURNEYS).map((j) => {
          const p = journeyProgress(j, data.sessions, Date.now(), liveIds);
          const started = p.day > 0;
          // Today's card already offers it when this journey has a workout on today's calendar.
          const plannedToday = data.schedule.some((e) => e.journeyId === j.id && e.date === data.today && e.status === 'planned');
          const next = started && !plannedToday ? data.circuits.get(nextInJourney(j, data.sessions, liveIds) ?? '') : undefined;
          return (
            <li key={j.id} className="rounded-2xl bg-surface p-4">
              <Link to={`/journeys/${j.id}`} className="block">
                <span className="flex items-center gap-2">
                  <span className="text-xl" aria-hidden>{j.icon}</span>
                  <span className="min-w-0 flex-1 truncate text-[17px] font-bold">{j.name}</span>
                  <span className="shrink-0 text-sm text-muted">{started ? t.journeys.day(p.day, p.totalDays) : t.today.startsOn(fmtDay(j.startDate, { day: 'numeric', month: 'short' }))}</span>
                </span>
                <span className="mt-3 block"><ProgressBar p={p} color={j.color} /></span>
                <span className="mt-2 flex flex-wrap gap-x-3 text-sm"><StateLabel s={journeyState(j, p)} /><span className="text-muted">{t.journeys.progress(p.done, p.planned)}</span></span>
              </Link>
              {next && <div className="mt-2 border-t border-line pt-2"><StartRow c={next} exMap={data.exMap} label={t.today.next} to={`/circuits/${next.id}/play?journey=${j.id}&from=today`} /></div>}
              {started && !plannedToday && !next && p.weekly > 0 && <p className="mt-2 text-sm font-semibold text-done">✓ {t.today.weekDone}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Week({ data }: { data: CalendarData }) {
  const now = Date.now();
  const week = totals(data.sessions, weekStart(now));
  return (
    <section>
      <SectionTitle to="/history" link={t.history.title}>{t.today.week}</SectionTitle>
      <div className="grid grid-cols-3 gap-2">
        <Stat label={t.tabs.workouts} value={String(week.workouts)} />
        <Stat label={t.today.activeTime} value={t.history.minutes(week.activeMin)} />
        <Stat label={t.history.streak} value={t.history.weeks(weekStreak(data.sessions, now))} />
      </div>
    </section>
  );
}

function QuickStart({ data }: { data: CalendarData }) {
  const list = useMemo(() => quickStart([...data.circuits.values()], data.sessions), [data]);
  return (
    <section>
      <SectionTitle to="/workouts" link={t.today.allWorkouts}>{t.today.quick}</SectionTitle>
      {list.length === 0 ? (
        <div className="rounded-2xl bg-surface p-4">
          <p className="text-muted">{t.today.noQuick}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link to="/workouts" className="flex min-h-12 items-center justify-center rounded-xl bg-surface-2 px-2 text-center font-semibold">{t.today.chooseWorkout}</Link>
            <Link to="/coach" className="flex min-h-12 items-center justify-center rounded-xl bg-surface-2 px-2 text-center font-semibold">{t.today.askCoach}</Link>
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-line rounded-2xl bg-surface px-4">
          {list.map((c) => <li key={c.id} className="py-2"><StartRow c={c} exMap={data.exMap} to={`/circuits/${c.id}/play?from=today`} /></li>)}
        </ul>
      )}
    </section>
  );
}

/** Home: what to do now, how the week and journeys are going, and a fast way into a workout. */
export function TodayPage() {
  const data = useCalendarData();
  if (!data) return <div className="p-6 text-muted">Loading…</div>;
  return (
    <div className="h-full overflow-y-auto px-4 pb-8">
      <p className="pb-3 text-muted">{fmtDay(data.today, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start lg:gap-6">
        <div className="space-y-4">
          <ContinueCard data={data} />
          <TodayCard />
          <SuggestionCard data={data} onToday />
          <Journeys data={data} />
        </div>
        <div className="space-y-4">
          <Week data={data} />
          <QuickStart data={data} />
        </div>
      </div>
    </div>
  );
}
