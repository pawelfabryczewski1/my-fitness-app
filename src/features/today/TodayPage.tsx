import { BalanceCard } from '../balance/BalanceCard';
import { MapCard } from '../muscles/MapCard';
import { lazy, Suspense, useMemo, type ReactNode } from 'react';
import { usePc } from '../../app/pc';
import { Link } from 'react-router-dom';
import { isRestDay } from '../../domain/calendar/day';
import { consistency } from '../../domain/history/consistency';
import { quickStart } from '../../domain/history/stats';
import { journeyProgress, journeyState, liveWorkoutIds, nextInJourney } from '../../domain/journey/journey';
import { summarizeCircuit } from '../../domain/summary/summary';
import type { Circuit, Exercise } from '../../domain/types';
import { t } from '../../i18n/en';
import { fmtDay, useCalendarData, type CalendarData } from '../calendar/calendarUI';
import { TodayCard } from '../calendar/TodayCard';
import { SuggestionCard } from '../coach/SuggestionCard';
import { Stat } from '../history/HistoryPage';
import { ProgressBar, StateLabel } from '../journeys/parts';
import { TodayQuest } from '../challenges/TodayQuest';
import { WorkoutCard } from '../workouts/WorkoutCard';
import { useEquipmentMap, WorkoutFacts } from '../workouts/WorkoutMeta';
import { ContinueCard } from '../player/ContinueCard';
import { JourneyIcon } from '../journeys/JourneyIcon';
import { journeyTint } from '../journeys/tint';
import { Loading } from '../../ui/Loading';
import { tour } from '../../ui/tour';

const PcToday = lazy(() => import('../pc/PcToday').then((m) => ({ default: m.PcToday })));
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
        <WorkoutFacts c={c} s={s} exMap={exMap} className="text-sm!" />
      </Link>
      <Link to={to} aria-label={`${t.player.start} ${c.name}`} className="flex size-12 shrink-0 items-center justify-center rounded-full bg-done text-xl text-on-done">▶</Link>
    </div>
  );
}

export function Journeys({ data }: { data: CalendarData }) {
  const active = [...data.journeys.values()].filter((j) => j.status === 'active');
  const liveIds = liveWorkoutIds(data.circuits.values());
  return (
    <section {...tour('today.journeys')}>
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
                  <JourneyIcon icon={j.icon} tint={journeyTint(j)} className="size-6" />
                  <span className="min-w-0 flex-1 truncate text-[17px] font-bold">{j.name}</span>
                  <span className="shrink-0 text-sm text-muted">{started ? t.journeys.day(p.day, p.totalDays) : t.today.startsOn(fmtDay(j.startDate, { day: 'numeric', month: 'short' }))}</span>
                </span>
                <span className="mt-3 block"><ProgressBar p={p} tint={journeyTint(j)} /></span>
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

export function Week({ data }: { data: CalendarData }) {
  const { week, streak } = useMemo(() => consistency(data.sessions, { today: data.today, timeZone: data.cal.timeZone, isRest: (d) => isRestDay(d, data.cal) }), [data]);
  return (
    <section {...tour('today.week')}>
      <SectionTitle to="/history" link={t.history.title}>{t.today.week}</SectionTitle>
      <div className="grid grid-cols-3 gap-2">
        <Stat label={t.tabs.workouts} value={String(week.workouts)} />
        <Stat label={t.today.activeTime} value={t.history.minutes(week.minutes)} />
        <Stat label={t.history.streak} value={t.history.weeks(streak)} />
      </div>
    </section>
  );
}

export function QuickStart({ data }: { data: CalendarData }) {
  const eqByKey = useEquipmentMap();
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
        <ul className="grid grid-cols-2 gap-3">
          {list.map((c) => <li key={c.id} className="min-w-0"><WorkoutCard c={c} exMap={data.exMap} eqByKey={eqByKey} journeys={[...data.journeys.values()].filter((j) => j.status !== 'archived')} view="grid" startQuery="from=today" /></li>)}
        </ul>
      )}
    </section>
  );
}

/** Home: what to do now, how the week and journeys are going, and a fast way into a workout. */
export function TodayPage() {
  const data = useCalendarData();
  const pc = usePc();
  if (!data) return <Loading />;
  return (
    <div className="h-full overflow-y-auto px-4 pb-8 pc:px-8">
      <p className="pb-3 text-muted">{fmtDay(data.today, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      {pc ? <Suspense fallback={<Loading />}><PcToday data={data} /></Suspense> : <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start lg:gap-6">
        <div className="space-y-4">
          <ContinueCard data={data} />
          <TodayCard data={data} from="today" />
          <SuggestionCard data={data} />
          <TodayQuest data={data} />
          <Journeys data={data} />
        </div>
        <div className="space-y-4">
          <Week data={data} />
          <BalanceCard data={data} />
          <MapCard data={data} />
          <QuickStart data={data} />
        </div>
      </div>}
    </div>
  );
}
