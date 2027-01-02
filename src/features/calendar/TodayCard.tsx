import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useEquipment, useSettings } from '../../data/hooks';
import { displayStatus, sortEntries, unplannedSessions } from '../../domain/calendar/schedule';
import { dateIn } from '../../domain/calendar/time';
import { needsDoctor } from '../../domain/coach/safety';
import { quickWorkout } from '../../domain/coach/suggest';
import { settingsRepo } from '../../data/repositories';
import { equipmentAsked, equipmentFor } from '../../domain/exercise/equipment';
import { SafetyCard } from '../coach/SafetyCard';
import { formatDuration, summarizeCircuit } from '../../domain/summary/summary';
import type { ScheduledWorkout, WorkoutSession } from '../../domain/types';
import { t } from '../../i18n/en';
import { TIME_CHOICES, useWorkoutsStore } from '../../state/workoutsStore';
import { FoldSection } from '../../ui/FoldSection';
import { isCompleted } from '../../domain/history/stats';
import { DayStatusText, OverviewStrip, overviewOf } from './DayOverview';
import { useScheduleUI, type CalendarData } from './calendarUI';
import { loadLevelsOn, plannerOn } from '../planner/flag';
import { openPlanner } from '../planner/plannerUI';
import { lookOf } from '../planner/look';
import { allOccurrences } from '../../domain/planner/commitments';
import { Icon } from '../../ui/Icon';
import { JourneyMark, StatusPill, timeLabel } from './parts';
import { workoutLevel } from '../../domain/circuit/profile';
import { EquipmentRow, LevelBadge, useEquipmentMap } from '../workouts/WorkoutMeta';
import { EntrySheet } from './EntrySheet';
import { tour } from '../../ui/tour';

/** Where the player returns to: the screen the card is on. */
type Origin = 'today' | 'workouts';

/**
 * Today's training: start or move what is planned, look back at what is done, or get going with nothing planned.
 * Used on Today and, folding away, on Workouts.
 */
export function TodayCard({ data, from, foldId }: { data: CalendarData; from: Origin; foldId?: string }) {
  const openSchedule = useScheduleUI((s) => s.open);
  const [openId, setOpenId] = useState<string | null>(null);
  const today = data.shown.filter((e) => e.date === data.today && e.status !== 'skipped').sort(sortEntries);
  const doneUnplanned = unplannedSessions(data.sessions, data.schedule).filter((s) => dateIn(s.startedAt, data.cal.timeZone) === data.today);
  const next = today.find((e) => e.status === 'planned' && data.circuits.get(e.workoutId) && !data.circuits.get(e.workoutId)!.isDraft);
  const rest = today.filter((e) => e !== next);
  const open = openId ? data.schedule.find((e) => e.id === openId) : undefined;
  const nothing = today.length === 0 && doneUnplanned.length === 0;
  const nextCircuit = next && data.circuits.get(next.workoutId);
  const nextName = nextCircuit?.name;
  const level = nextCircuit && workoutLevel(nextCircuit, data.exMap);
  const eqByKey = useEquipmentMap();
  const o = overviewOf(data.today, data);
  const allDone = o.status === 'done';
  const isRest = o.status === 'rest';
  const red = needsDoctor(data.settings.coach);

  return (
    <FoldSection {...tour('today.card')} title={t.calendar.todayTitle} accent foldId={foldId} folded className="rounded-3xl border border-line bg-surface px-4 pt-2 pb-3"
      summary={red ? t.coach.doctor.short : next ? `${nextName} · ${timeLabel(next)}` : t.calendar.dayStatus[o.status]}
      action={<Link to="/calendar" className="flex min-h-11 items-center px-2 text-sm font-semibold text-muted">{t.calendar.title} ›</Link>}>
      {red && <SafetyCard className="mb-3" />}
      {!nothing && <div className="mb-3 space-y-2"><DayStatusText o={o} /><OverviewStrip o={o} /></div>}
      {nothing && !isRest && !red && <NothingPlanned data={data} from={from} />}
      {isRest && (
        <>
          <p className="font-semibold"><span aria-hidden className="text-rest">☾ </span>{t.calendar.restToday}</p>
          {!red && <details className="group mt-1">
            <summary className="flex min-h-12 cursor-pointer list-none items-center font-semibold text-muted [&::-webkit-details-marker]:hidden">{t.calendar.restAnyway}<span aria-hidden className="ml-2 transition-transform group-open:rotate-90">›</span></summary>
            <NothingPlanned data={data} from={from} />
          </details>}
        </>
      )}
      {next && (
        <div>
          <button onClick={() => setOpenId(next.id)} className="w-full text-left">
            <span className="block text-xl font-bold leading-snug">{nextName}</span>
            <span className="mt-0.5 flex flex-wrap items-center gap-2 text-[15px] text-muted">
              <span className="tabular-nums">{timeLabel(next)} · {t.calendar.min(next.durationMin)}</span>{level && <LevelBadge level={level} />}<JourneyMark j={next.journeyId ? data.journeys.get(next.journeyId) : undefined} />
            </span>
            {nextCircuit && <EquipmentRow keys={summarizeCircuit(nextCircuit, (id) => data.exMap.get(id)).equipmentKeys} eqByKey={eqByKey} />}
          </button>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to={`/circuits/${next.workoutId}/play?schedule=${next.id}${next.journeyId && data.journeys.has(next.journeyId) ? `&journey=${next.journeyId}` : ''}&from=${from}`}
              aria-label={`${t.calendar.startWorkout}: ${nextName}`} className="flex min-h-14 flex-1 items-center justify-center rounded-2xl bg-done px-3 text-lg whitespace-nowrap font-bold text-on-done">▶ {t.calendar.startWorkout}</Link>
            <button onClick={() => openSchedule({ edit: next })} className="min-h-14 rounded-2xl bg-surface-2 px-4 font-semibold max-[359px]:flex-1">{t.calendar.reschedule}</button>
          </div>
        </div>
      )}
      {(rest.length > 0 || doneUnplanned.length > 0) && (
        <ul className={next ? 'mt-3 border-t border-line pt-1' : ''}>
          {rest.map((e) => <EntryRow key={e.id} e={e} data={data} onOpen={() => setOpenId(e.id)} />)}
          {doneUnplanned.map((s) => <DoneRow key={s.id} s={s} name={s.circuitSnapshot?.name} />)}
        </ul>
      )}
      {plannerOn() && <Commitments data={data} />}
      {loadLevelsOn() && <button type="button" onClick={() => openPlanner({ is: 'log', date: data.today })} className="mt-1 min-h-11 font-semibold text-accent">+ {t.planner.v2.levels.log}</button>}
      {allDone && <p className="mt-1 font-semibold text-done">{t.calendar.todayAllDone}</p>}
      {open && <EntrySheet e={open} data={data} onClose={() => setOpenId(null)} />}
    </FoldSection>
  );
}

/** Training elsewhere, games and busy time of today. */
function Commitments({ data }: { data: CalendarData }) {
  const list = allOccurrences(data.commitments, data.today, data.today).filter((o) => o.date <= data.today);
  if (!list.length) return null;
  return (
    <ul aria-label={t.planner.today.commitments} className="mt-2 space-y-1.5">
      {list.map((o) => {
        const look = lookOf({ source: o.kind === 'busy' ? 'busy' : 'external', kind: o.kind });
        return <li key={o.id}><button type="button" onClick={() => openPlanner({ is: 'commitment', id: o.commitmentId, key: o.key })} className="flex min-h-12 w-full items-center gap-2.5 rounded-xl border px-3 text-left" style={look.card}><Icon name={look.icon} className="size-5 shrink-0" /><span className="min-w-0 flex-1 truncate font-semibold">{o.title}</span><span className="shrink-0 text-[15px] tabular-nums">{o.adhoc ? [o.startTime, o.log?.minutes ? t.calendar.min(o.log.minutes) : o.log?.au !== undefined && t.planner.v2.levels.au(o.log.au)].filter(Boolean).join(' · ') : o.allDay ? t.planner.allDay : `${o.startTime}–${o.endTime}`}</span></button></li>;
      })}
    </ul>
  );
}

/** Another entry of today: a finished one opens its session, any other one its details. */
function EntryRow({ e, data, onOpen }: { e: ScheduledWorkout; data: CalendarData; onOpen: () => void }) {
  const name = data.circuits.get(e.workoutId)?.name;
  const session = e.completedSessionId ? data.sessions.find((s) => s.id === e.completedSessionId) : undefined;
  if (session) return <DoneRow s={session} name={name ?? session.circuitSnapshot?.name} />;
  return (
    <li>
      <button onClick={onOpen} className="flex min-h-12 w-full items-center gap-2 py-1 text-left">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[17px] font-semibold">{name ?? t.calendar.workoutGone}</span>
          <span className="block text-sm text-muted">{timeLabel(e)} · {t.calendar.min(e.durationMin)}</span>
        </span>
        <StatusPill s={displayStatus(e, data.today)} />
      </button>
    </li>
  );
}

function DoneRow({ s, name }: { s: WorkoutSession; name?: string }) {
  return (
    <li>
      <Link to={`/history/${s.id}`} className="flex min-h-12 items-center gap-2 py-1">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[17px] font-semibold">{name ?? '—'}</span>
          <span className="block text-sm text-muted">{t.calendar.trainedFor(formatDuration(s.activeDurationMs / 1000))}</span>
        </span>
        <StatusPill s={isCompleted(s) ? 'completed' : 'partial'} />
        <span className="shrink-0 text-sm font-semibold text-muted">{t.calendar.seeSession} ›</span>
      </Link>
    </li>
  );
}

function NothingPlanned({ data, from }: { data: CalendarData; from: Origin }) {
  const navigate = useNavigate();
  const openSchedule = useScheduleUI((s) => s.open);
  const equipment = useEquipment();
  const settings = useSettings();
  const { minutes, setPrefs, clear, setFilters } = useWorkoutsStore();
  const asked = !equipment || !settings || equipmentAsked(equipment, settings);
  const quick = useMemo(() => equipment && settings && quickWorkout({
    today: data.today, timeZone: data.cal.timeZone, now: Date.now(), circuits: data.circuits, journeys: data.journeys,
    schedule: data.schedule, sessions: data.sessions, exMap: data.exMap, profile: data.settings.coach,
  }, minutes, equipmentFor(equipment, settings)), [data, equipment, settings, minutes]);
  const find = () => {
    clear();
    setFilters({ maxMinutes: minutes });
    navigate('/workouts', { state: { find: true } });
  };
  return (
    <div>
      <p>{t.calendar.todayFree}</p>
      <div role="group" aria-label={t.calendar.timeYouHave} className="mt-2 grid grid-cols-6 gap-1 rounded-xl max-[374px]:grid-cols-3 bg-surface-2 p-1">
        {TIME_CHOICES.map((m) => (
          <button key={m} onClick={() => setPrefs({ minutes: m })} aria-pressed={minutes === m} aria-label={t.calendar.min(m)}
            className={`min-h-11 rounded-lg font-semibold tabular-nums ${minutes === m ? 'bg-accent text-on-accent' : ''}`}>{m}</button>
        ))}
      </div>
      {quick ? (
        <Link to={`/circuits/${quick.id}/play?from=${from}`} className="mt-2 flex min-h-14 flex-col items-center justify-center rounded-2xl bg-done px-3 py-1.5 text-center text-on-done">
          <span className="text-lg font-bold leading-tight">▶ {t.calendar.quickWorkout}</span>
          <span className="line-clamp-1 text-sm font-semibold">{quick.name} · {formatDuration(summarizeCircuit(quick, (id) => data.exMap.get(id)).totalSec)}</span>
        </Link>
      ) : equipment && <p className="mt-2 rounded-2xl bg-surface-2 p-3 text-[15px] text-muted">{t.calendar.quickNone(minutes)}</p>}
      {!asked && (
        <div className="mt-2 rounded-2xl bg-surface-2 p-3 text-[15px]">
          <p>{t.calendar.askEquipment}</p>
          <div className="mt-1 flex flex-wrap gap-x-5">
            <Link to="/settings" onClick={() => localStorage.setItem('section-open:equipment', '1')} className="flex min-h-11 items-center font-semibold text-accent">{t.calendar.chooseEquipment} ›</Link>
            <button onClick={() => void settingsRepo.update({ equipmentAsked: true })} className="min-h-11 font-semibold text-accent">{t.calendar.haveAll}</button>
          </div>
        </div>
      )}
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button onClick={find} className="min-h-12 rounded-xl bg-surface-2 px-2 font-semibold">{t.calendar.findWorkout}</button>
        <button onClick={() => (plannerOn() ? openPlanner({ is: 'pick', date: data.today }) : openSchedule({ date: data.today }))} className="min-h-12 rounded-xl bg-surface-2 px-2 font-semibold">{t.calendar.todayPlan}</button>
      </div>
    </div>
  );
}
